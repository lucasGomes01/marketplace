// Executor: aplica o plano do carregador pela API, conferindo antes de criar (idempotente).
import { ApiError, tokenClaims } from './api.mjs'
import { CONFIRMED, REJECTED, SHIPMENT_STATUSES } from './loader.mjs'

/** Papel do token de quem já é vendedor. */
const SELLER_ROLE = 'Seller'

const noPhoto = (file) => {
  throw new Error(`Sem leitor de fotos para "${file}".`)
}

/** Tipo do arquivo pela extensão (o Content-Type vai na assinatura do PUT). */
function contentTypeOf(file) {
  const extension = file.slice(file.lastIndexOf('.') + 1).toLowerCase()
  return { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[extension] ?? 'application/octet-stream'
}

/**
 * Aplica o plano e devolve o resumo { accounts, products, orders } com quantos foram criados e quantos já existiam
 * (e, nos pedidos, quantos do plano não deu para refazer).
 * `log` recebe uma linha de progresso por passo; `readPhoto(arquivo)` devolve os bytes de uma Foto do plano.
 */
export async function applyPlan(api, plan, log = () => {}, readPhoto = noPhoto) {
  const summary = {
    accounts: { created: 0, existing: 0 },
    products: { created: 0, existing: 0 },
    orders: { created: 0, existing: 0, missing: 0 },
  }
  const sellers = new Map() // email → { token, id }
  const productIds = new Map() // sku → id

  /** Conta da Loja ou do comprador: cria ou entra, conta no resumo e loga. Devolve o token. */
  const account = async (kind, person, detail = async () => '') => {
    const { token, created } = await ensureAccount(api, person)
    summary.accounts[created ? 'created' : 'existing']++
    const extra = await detail(token)
    log(`${kind} ${person.name} (${person.email}): ${created ? 'conta criada' : 'conta já existia'}${extra}`)
    return token
  }

  for (const seller of plan.sellers) {
    const sellerToken = await ensureSeller(api, await account('Loja', seller))

    const sellerId = tokenClaims(sellerToken).sub
    sellers.set(seller.email, { token: sellerToken, id: sellerId })
    for (const product of seller.products) {
      const found = await api.searchProducts(sellerToken, product.name)
      const existing = found.find((p) => p.name === product.name && p.sellerId === sellerId)
      if (existing) {
        productIds.set(product.sku, existing.id)
        summary.products.existing++
        log(`  = ${product.name}`)
        continue
      }
      // Como o Seller: cria o Rascunho, envia as Fotos pelo upload real e publica.
      const { id } = await api.createProduct(sellerToken, product)
      const files = plan.photos?.[product.sku] ?? []
      for (const file of files) {
        await api.uploadPhoto(sellerToken, id, await readPhoto(file), contentTypeOf(file), product.name)
      }
      await api.publishProduct(sellerToken, id, product.name)
      productIds.set(product.sku, id)
      summary.products.created++
      log(`  + ${product.name} (${files.length} foto${files.length === 1 ? '' : 's'})`)
    }
  }

  // Compradores e os pedidos que já fizeram (numa execução anterior, talvez interrompida).
  const buyers = new Map() // email → token
  const placedBefore = new Map() // email → pedidos já feitos que ainda não casaram com um pedido do plano
  for (const buyer of plan.buyers ?? []) {
    const token = await account('Comprador', buyer, async (buyerToken) => {
      const orders = await api.listOrders(buyerToken)
      placedBefore.set(buyer.email, orders)
      return orders.length > 0 ? `, já tem ${orders.length} pedido(s)` : ''
    })
    buyers.set(buyer.email, token)
  }

  // Cada pedido do plano casa com um já feito do mesmo comprador, no mesmo estado e com os mesmos itens.
  const all = plan.orders ?? []
  const existing = new Map() // id do pedido no plano → pedido já feito
  for (const order of all) {
    const key = itemsKey(order.items.map((item) => ({ productId: productIds.get(item.sku), quantity: item.quantity })))
    const candidates = placedBefore.get(order.buyer) ?? []
    const index = candidates.findIndex((placed) => placed.status === order.status && itemsKey(placed.items) === key)
    if (index >= 0) {
      existing.set(order.id, candidates.splice(index, 1)[0])
    }
  }

  const fillCart = async (order) => {
    const token = buyers.get(order.buyer)
    for (const item of (await api.getCart(token)).items) {
      await api.removeFromCart(token, item.productId) // sobra de uma execução interrompida
    }
    for (const item of order.items) {
      await api.addToCart(token, productIds.get(item.sku), item.quantity)
    }
  }
  const finish = async (order) => {
    const token = buyers.get(order.buyer)
    const placed = await api.waitForOrder(token, await api.checkout(token))
    if (placed.status !== order.status) {
      throw new OrderMismatch(`esperava ${order.status}, saiu ${placed.status}` +
        (placed.rejectionReason ? ` (${placed.rejectionReason})` : ''))
    }
    summary.orders.created++
    return placed
  }
  const missing = (order, reason) => {
    summary.orders.missing++
    log(`  ! ${order.id} (${order.buyer}): ${reason}; só sai com --reset`)
  }
  /** Tenta criar o pedido; se não der para refazer, avisa e devolve null. */
  const attempt = async (order, create) => {
    try {
      return await create()
    } catch (error) {
      if (!couldNotRecreate(error)) {
        throw error
      }
      missing(order, `não deu para refazer (${error.message})`)
      return null
    }
  }

  for (const order of all.filter((o) => o.status === CONFIRMED)) {
    const token = buyers.get(order.buyer)
    const losers = all.filter((o) => o.rejectedBy === order.id)
    const found = existing.get(order.id)
    if (found) {
      summary.orders.existing++
      await advanceShipments(api, found, order, token, sellers)
      log(`  = ${order.id} (${order.buyer}): ${describeShipments(order)}`)
      for (const loser of losers) {
        if (existing.has(loser.id)) {
          summary.orders.existing++
          log(`  = ${loser.id} (${loser.buyer}): ${REJECTED}`)
        } else {
          missing(loser, `o pedido ${order.id} já foi feito antes, então o recusado não tem como sair igual`)
        }
      }
      continue
    }

    // Recusado determinístico: o perdedor já tem o produto no carrinho antes do vencedor levar a última unidade.
    const pending = losers.filter((loser) => !existing.has(loser.id))
    summary.orders.existing += losers.length - pending.length
    const placed = await attempt(order, async () => {
      for (const loser of pending) {
        await fillCart(loser)
      }
      await fillCart(order)
      return finish(order)
    })
    if (!placed) {
      pending.forEach((loser) => missing(loser, `depende do pedido ${order.id}, que não saiu`))
      continue
    }
    await advanceShipments(api, placed, order, token, sellers)
    log(`  + ${order.id} (${order.buyer}): ${describeShipments(order)}`)

    for (const loser of pending) {
      const rejected = await attempt(loser, () => finish(loser))
      if (rejected) {
        log(`  + ${loser.id} (${loser.buyer}): ${REJECTED} — ${rejected.rejectionReason}`)
      }
    }
  }
  return summary
}

/** O pedido saiu diferente do plano. */
class OrderMismatch extends Error {}

/** Pedido que não dá para refazer (o estoque já foi, o carrinho recusa, saiu outro estado): avisa e segue. */
function couldNotRecreate(error) {
  return error instanceof OrderMismatch || (error instanceof ApiError && error.status >= 400 && error.status < 500)
}

/** Identidade de um pedido para casar plano × pedido já feito: o conjunto de (produto, quantidade). */
function itemsKey(items) {
  return items.map(({ productId, quantity }) => `${productId}×${quantity}`).sort().join(' ')
}

function describeShipments(order) {
  return order.shipments.map((s) => `${s.seller} ${s.status}`).join(', ')
}

/**
 * Leva cada envio do estado em que está até o do plano: o vendedor avança etapa a etapa; `Delivered` é o "Recebi"
 * do comprador. Envio que já está no estado do plano (ou depois dele) fica como está.
 */
async function advanceShipments(api, placed, order, buyerToken, sellers) {
  const shipped = SHIPMENT_STATUSES.indexOf('Shipped')
  for (const { seller, status } of order.shipments) {
    const { token, id } = sellers.get(seller)
    const now = placed.shipments?.find((shipment) => shipment.sellerId === id)?.status ?? SHIPMENT_STATUSES[0]
    const current = SHIPMENT_STATUSES.indexOf(now)
    const target = SHIPMENT_STATUSES.indexOf(status)
    for (let step = current + 1; step <= Math.min(target, shipped); step++) {
      await api.advanceShipment(token, placed.id, SHIPMENT_STATUSES[step])
    }
    if (status === 'Delivered' && current < target) {
      await api.confirmDelivery(buyerToken, placed.id, id)
    }
  }
}

/** Cadastro; se o email já existe (409), entra com a senha de demo. */
async function ensureAccount(api, account) {
  let created = true
  try {
    await api.register({ email: account.email, name: account.name, password: account.password })
  } catch (error) {
    if (error.status !== 409) {
      throw error
    }
    created = false
  }
  return { token: await api.login(account.email, account.password), created }
}

/** Ativa o vendedor só se o token ainda não tem o papel Seller. */
async function ensureSeller(api, token) {
  const roles = [tokenClaims(token).role ?? []].flat()
  return roles.includes(SELLER_ROLE) ? token : api.becomeSeller(token)
}
