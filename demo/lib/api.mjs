// Cliente da API: só as chamadas do gateway que o front já usa. Nenhum acesso direto a serviço ou banco.

export class ApiError extends Error {
  constructor(what, status, body) {
    super(`${what}: HTTP ${status} ${body}`)
    this.status = status
  }
}

export function createApi(gateway) {
  async function call(what, path, { method = 'GET', body, token } = {}) {
    const response = await fetch(`${gateway}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    if (!response.ok) {
      throw new ApiError(what, response.status, text)
    }
    return text ? JSON.parse(text) : null
  }

  return {
    /** Espera `/health/<serviço>` responder pelo gateway. Devolve false se estourar o prazo. */
    async waitForHealth(services, timeoutMs) {
      const deadline = Date.now() + timeoutMs
      for (const service of services) {
        for (;;) {
          try {
            if ((await fetch(`${gateway}/health/${service}`)).ok) {
              break
            }
          } catch {
            // Ainda subindo (ou o compose não está no ar).
          }
          if (Date.now() > deadline) {
            return false
          }
          await new Promise((resolve) => setTimeout(resolve, 2000))
        }
      }
      return true
    },

    register: (account) =>
      call(`cadastro ${account.email}`, '/api/users', { method: 'POST', body: account }),

    /** Devolve o token de acesso. */
    login: async (email, password) =>
      (await call(`login ${email}`, '/api/auth/login', { method: 'POST', body: { email, password } })).accessToken,

    /** Devolve o token novo, já com o papel Seller. */
    becomeSeller: async (token) =>
      (await call('ativar vendedor', '/api/users/me/seller', { method: 'POST', token })).accessToken,

    createProduct: (token, product) =>
      call(`produto ${product.name}`, '/api/products', { method: 'POST', body: product, token }),

    getCart: (token) => call('carrinho', '/api/cart', { token }),

    addToCart: (token, productId, quantity) =>
      call(`carrinho + ${productId}`, '/api/cart/items', { method: 'POST', body: { productId, quantity }, token }),

    removeFromCart: (token, productId) =>
      call(`carrinho - ${productId}`, `/api/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE', token }),

    /** 202: o pedido nasce de forma assíncrona no Orders. Devolve o id dele. */
    checkout: async (token) => (await call('checkout', '/api/cart/checkout', { method: 'POST', token })).orderId,

    /** Pedidos da pessoa logada. */
    listOrders: (token) => call('meus pedidos', '/api/orders', { token }),

    /**
     * Espera o pedido nascer e sair de `Pending` (como o `waitForOrder` do load/lib.js) e devolve o pedido.
     * 404 é esperado no começo: o checkout é assíncrono.
     */
    async waitForOrder(token, orderId, timeoutMs = 60_000) {
      const deadline = Date.now() + timeoutMs
      for (;;) {
        try {
          const order = await call(`pedido ${orderId}`, `/api/orders/${encodeURIComponent(orderId)}`, { token })
          if (order.status !== 'Pending') {
            return order
          }
        } catch (error) {
          if (error.status !== 404) {
            throw error
          }
        }
        if (Date.now() > deadline) {
          throw new Error(`O pedido ${orderId} não saiu de Pending em ${timeoutMs / 1000} s.`)
        }
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
    },

    /** O vendedor avança o envio dele no pedido para a próxima etapa. */
    advanceShipment: (token, orderId, status) =>
      call(`envio ${orderId} → ${status}`, `/api/shipments/${encodeURIComponent(orderId)}/status`,
        { method: 'PUT', body: { status }, token }),

    /** "Recebi": o comprador confirma a entrega do envio de um vendedor. */
    confirmDelivery: (token, orderId, sellerId) =>
      call(`recebi ${orderId}`,
        `/api/orders/${encodeURIComponent(orderId)}/shipments/${encodeURIComponent(sellerId)}/delivery`,
        { method: 'POST', token }),

    /**
     * Busca na vitrine (todas as páginas). Com token, a leitura não passa pelo cache de 5 s do gateway,
     * que senão devolveria a busca de antes do produto existir.
     */
    async searchProducts(token, q) {
      const items = []
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({ q, page: String(page), pageSize: '50' })
        const result = await call(`busca "${q}"`, `/api/products?${query}`, { token })
        items.push(...result.items)
        if (result.items.length === 0 || items.length >= result.totalCount) {
          return items
        }
      }
    },
  }
}

/** Lê o corpo do JWT (sem validar: quem valida é o serviço). */
export function tokenClaims(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'))
}
