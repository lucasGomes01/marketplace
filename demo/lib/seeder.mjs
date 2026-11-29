// Executor: aplica o plano do carregador pela API, conferindo antes de criar (idempotente).
import { tokenClaims } from './api.mjs'

/**
 * Aplica o plano e devolve o resumo { accounts: {created, existing}, products: {created, existing} }.
 * `log` recebe uma linha de progresso por passo.
 */
export async function applyPlan(api, plan, log = () => {}) {
  const summary = { accounts: { created: 0, existing: 0 }, products: { created: 0, existing: 0 } }

  for (const seller of plan.sellers) {
    const { token, created } = await ensureAccount(api, seller)
    summary.accounts[created ? 'created' : 'existing']++
    const sellerToken = await ensureSeller(api, token)
    log(`Loja ${seller.name} (${seller.email}): ${created ? 'conta criada' : 'conta já existia'}`)

    const sellerId = tokenClaims(sellerToken).sub
    for (const product of seller.products) {
      const found = await api.searchProducts(sellerToken, product.name)
      if (found.some((p) => p.name === product.name && p.sellerId === sellerId)) {
        summary.products.existing++
        log(`  = ${product.name}`)
        continue
      }
      await api.createProduct(sellerToken, product)
      summary.products.created++
      log(`  + ${product.name}`)
    }
  }
  return summary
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
