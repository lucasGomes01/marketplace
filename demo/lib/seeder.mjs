// Executor: aplica o plano do carregador pela API, conferindo antes de criar (idempotente).
import { tokenClaims } from './api.mjs'
import { SHIPMENT_STATUSES } from './loader.mjs'

/**
 * Aplica o plano e devolve o resumo { accounts: {created, existing}, products: {created, existing} }.
 * `log` recebe uma linha de progresso por passo.
 */
export async function applyPlan(api, plan, log = () => {}) {
  const summary = {
    accounts: { created: 0, existing: 0 },
    products: { created: 0, existing: 0 },
    orders: { created: 0, existing: 0 },
  }
  const sellers = new Map() // email → { token, id }
  const productIds = new Map() // sku → id

  for (const seller of plan.sellers) {
    const { token, created } = await ensureAccount(api, seller)
    summary.accounts[created ? 'created' : 'existing']++
    const sellerToken = await ensureSeller(api, token)
    log(`Loja ${seller.name} (${seller.email}): ${created ? 'conta criada' : 'conta já existia'}`)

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
      productIds.set(product.sku, (await api.createProduct(sellerToken, product)).id)
      summary.products.created++
      log(`  + ${product.name}`)
    }
  }

  // Compradores: quem já tem pedidos é pulado inteiro (os pedidos dele já foram feitos numa execução anterior).
  const buyers = new Map() // email → token
  const done = new Set()
  for (const buyer of plan.buyers ?? []) {
    const { token, created } = await ensureAccount(api, buyer)
    summary.accounts[created ? 'created' : 'existing']++
    buyers.set(buyer.email, token)
    const orders = await api.listOrders(token)
    if (orders.length > 0) {
      done.add(buyer.email)
    }
    log(`Comprador ${buyer.name} (${buyer.email}): ${created ? 'conta criada' : 'conta já existia'}` +
      (orders.length > 0 ? `, já tem ${orders.length} pedido(s)` : ''))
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
      throw new Error(`Pedido "${order.id}": esperava ${order.status}, saiu ${placed.status}` +
        (placed.rejectionReason ? ` (${placed.rejectionReason})` : ''))
    }
    summary.orders.created++
    return placed
  }

  const all = plan.orders ?? []
  for (const order of all.filter((o) => o.status === 'Confirmed')) {
    const losers = all.filter((o) => o.rejectedBy === order.id)
    if (done.has(order.buyer)) {
      summary.orders.existing++
      for (const loser of losers.filter((l) => !done.has(l.buyer))) {
        log(`  ! ${loser.id}: o pedido ${order.id} já foi feito antes; o recusado só sai com --reset`)
      }
      continue
    }

    // Recusado determinístico: o perdedor já tem o produto no carrinho antes do vencedor levar a última unidade.
    const pending = losers.filter((l) => !done.has(l.buyer))
    for (const loser of pending) {
      await fillCart(loser)
    }
    await fillCart(order)
    const placed = await finish(order)
    await advanceShipments(api, placed, order, buyers.get(order.buyer), sellers)
    log(`  + ${order.id} (${order.buyer}): ${order.shipments.map((s) => `${s.seller} ${s.status}`).join(', ')}`)

    for (const loser of pending) {
      const rejected = await finish(loser)
      log(`  + ${loser.id} (${loser.buyer}): Rejected — ${rejected.rejectionReason}`)
    }
  }
  summary.orders.existing += all.filter((o) => o.status === 'Rejected' && done.has(o.buyer)).length
  return summary
}

/** Leva cada envio até o estado do plano: o vendedor avança etapa a etapa; `Delivered` é o "Recebi" do comprador. */
async function advanceShipments(api, placed, order, buyerToken, sellers) {
  for (const { seller, status } of order.shipments) {
    const { token, id } = sellers.get(seller)
    const target = SHIPMENT_STATUSES.indexOf(status)
    for (let step = 1; step <= Math.min(target, SHIPMENT_STATUSES.indexOf('Shipped')); step++) {
      await api.advanceShipment(token, placed.id, SHIPMENT_STATUSES[step])
    }
    if (status === 'Delivered') {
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
  return roles.includes('Seller') ? token : api.becomeSeller(token)
}
