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
        const up = await poll(deadline, 2000, async () => {
          try {
            return (await fetch(`${gateway}/health/${service}`)).ok || undefined
          } catch {
            return undefined // Ainda subindo (ou o compose não está no ar).
          }
        })
        if (!up) {
          return false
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

    /** Cria o produto como Rascunho (só o dono vê até publicar). */
    createProduct: (token, product) =>
      call(`produto ${product.name}`, '/api/products', { method: 'POST', body: product, token }),

    /**
     * Envia uma Foto pelo mesmo fluxo do navegador (ADR-009): pede a URL assinada, faz o PUT direto no storage (não
     * passa pelo gateway; o Content-Type fica preso na assinatura) e confirma.
     */
    async uploadPhoto(token, productId, bytes, contentType, what = productId) {
      const path = `/api/products/${encodeURIComponent(productId)}/photos`
      const upload = await call(`foto de ${what}`, `${path}/uploads`,
        { method: 'POST', body: { contentType, size: bytes.length }, token })
      const stored = await fetch(upload.uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: bytes })
      if (!stored.ok) {
        throw new ApiError(`PUT da foto de ${what} no storage`, stored.status, await stored.text())
      }
      return call(`confirmar foto de ${what}`, path, { method: 'POST', body: { uploadId: upload.uploadId }, token })
    },

    /** Põe o Rascunho à venda (precisa de ao menos uma Foto). */
    publishProduct: (token, productId, what = productId) =>
      call(`publicar ${what}`, `/api/products/${encodeURIComponent(productId)}/publish`, { method: 'POST', token }),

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
      const order = await poll(Date.now() + timeoutMs, 500, async () => {
        try {
          const found = await call(`pedido ${orderId}`, `/api/orders/${encodeURIComponent(orderId)}`, { token })
          return found.status !== 'Pending' ? found : undefined
        } catch (error) {
          if (error.status !== 404) {
            throw error
          }
          return undefined
        }
      })
      if (!order) {
        throw new Error(`O pedido ${orderId} não saiu de Pending em ${timeoutMs / 1000} s.`)
      }
      return order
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

/**
 * Chama `attempt` a cada `intervalMs` até ela devolver algo (≠ undefined) ou passar do `deadline`.
 * Devolve o que ela devolveu, ou undefined se o prazo estourou.
 */
async function poll(deadline, intervalMs, attempt) {
  for (;;) {
    const result = await attempt()
    if (result !== undefined) {
      return result
    }
    if (Date.now() > deadline) {
      return undefined
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
}

/** Lê o corpo do JWT (sem validar: quem valida é o serviço). */
export function tokenClaims(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'))
}
