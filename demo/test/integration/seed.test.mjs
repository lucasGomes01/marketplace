// Semente de ponta a ponta contra o compose (`docker compose --profile apps up -d`). Confere só pela API do gateway.
// Os testes rodam em ordem e dependem um do outro: reset parcial → completa → repete sem mudar nada.
import { describe, test, before } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const gateway = process.env.GATEWAY_URL ?? 'http://localhost:5000'
/** O web que serve as fotos da pasta pública (`vite dev` ou `vite preview`). */
const web = process.env.WEB_URL ?? 'http://localhost:5173'
const demoDir = fileURLToPath(new URL('../../', import.meta.url))
const catalog = JSON.parse(await readFile(join(demoDir, 'catalogo.json'), 'utf8'))
const minutes = 60_000

function seedDemo(args = [], env = {}) {
  const result = spawnSync('bash', ['seed-demo.sh', ...args], {
    cwd: demoDir,
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: 8 * minutes,
  })
  return { code: result.status, output: `${result.stdout}${result.stderr}` }
}

async function api(path, options = {}) {
  try {
    return await request(path, options)
  } catch (error) {
    // O reset derruba o gateway: a conexão keep-alive aberta antes dele chega morta. Uma nova tentativa abre outra.
    if (!(error instanceof TypeError)) {
      throw error
    }
    console.log(`nova tentativa de ${path}: ${error.cause?.code ?? error.cause?.message}`)
    return request(path, options)
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${gateway}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

/** Todos os produtos da vitrine (com login, para não pegar o cache de 5 s do gateway). */
async function allProducts(token) {
  const items = []
  for (let page = 1; ; page++) {
    const { body } = await api(`/api/products?pageSize=50&page=${page}`, { token })
    items.push(...body.items)
    if (items.length >= body.totalCount || body.items.length === 0) {
      return items
    }
  }
}

async function login(email, password) {
  return api('/api/auth/login', { method: 'POST', body: { email, password } })
}

/** Token de uma conta de demo (senha do arquivo). */
async function tokenOf(email) {
  const auth = await login(email, catalog.password)
  assert.equal(auth.status, 200, email)
  return auth.body.accessToken
}

/** Ids dos pedidos de todos os compradores de demo. */
async function allOrderIds() {
  const ids = []
  for (const buyer of catalog.buyers) {
    const { body } = await api('/api/orders', { token: await tokenOf(buyer.email) })
    ids.push(...body.map((o) => o.id))
  }
  return ids.sort()
}

describe('seed-demo', () => {
  let token // de uma conta de demo, só para ler a vitrine sem cache

  test('gateway fora do ar: termina com erro pedindo o compose com --profile apps', () => {
    const { code, output } = seedDemo([], { GATEWAY_URL: 'http://localhost:1' })

    assert.notEqual(code, 0)
    assert.match(output, /--profile apps/)
  })

  describe('com o compose no ar', () => {
    const run = Date.now()
    const loadEmail = `carga-${run}@load.test`

    before(async () => {
      // Dados "de carga", que o reset precisa apagar.
      assert.equal((await api('/api/users', { method: 'POST', body: { email: loadEmail, name: 'Carga', password: 'Senha-forte-123' } })).status, 201)
      const { body: auth } = await login(loadEmail, 'Senha-forte-123')
      const { body: seller } = await api('/api/users/me/seller', { method: 'POST', token: auth.accessToken })
      const created = await api('/api/products', {
        method: 'POST', token: seller.accessToken, body: { name: `Carga navegação ${run}`, price: 99.9, stock: 10 },
      })
      assert.equal(created.status, 201)
    })

    test('--reset apaga os dados de carga e a semente (aqui interrompida no meio) começa do zero', async () => {
      // Só a primeira Loja e 2 dos produtos dela: simula uma execução que parou no meio.
      const [firstStore] = catalog.stores
      const partial = {
        ...catalog,
        stores: [firstStore],
        products: catalog.products.filter((p) => p.store === firstStore.slug).slice(0, 2),
        buyers: [],
        orders: [],
      }
      const file = join(await mkdtemp(join(tmpdir(), 'seed-demo-')), 'catalogo.json')
      await writeFile(file, JSON.stringify(partial))

      const { code, output } = seedDemo(['--reset'], { DEMO_CATALOG: file })

      assert.equal(code, 0, output)
      assert.equal((await login(loadEmail, 'Senha-forte-123')).status, 401, 'a conta de carga sobreviveu ao reset')
      const auth = await login(firstStore.email, catalog.password)
      assert.equal(auth.status, 200)
      token = auth.body.accessToken
      const products = await allProducts(token)
      assert.deepEqual(products.map((p) => p.name).sort(), partial.products.map((p) => p.name).sort())
    })

    test('uma semente que parou no meio dos pedidos deixa pedidos feitos e envios a meio caminho', async () => {
      // Só 2 pedidos, com os envios ainda atrás do estado final do arquivo; o resto dos pedidos fica para a próxima.
      const early = {
        'ana-1': { 'bit-a-bit': 'Picked', 'casa-bela': 'AwaitingPicking' },
        'bruno-1': { 'casa-bela': 'Packed', 'bit-a-bit': 'AwaitingPicking' },
      }
      const orders = catalog.orders
        .filter((o) => o.id in early)
        .map((o) => ({ ...o, shipments: early[o.id] }))
      const skus = new Set(orders.flatMap((o) => o.items.map((i) => i.sku)))
      const partial = { ...catalog, products: catalog.products.filter((p) => skus.has(p.sku)), orders }
      const file = join(await mkdtemp(join(tmpdir(), 'seed-demo-')), 'catalogo.json')
      await writeFile(file, JSON.stringify(partial))

      const { code, output } = seedDemo([], { DEMO_CATALOG: file })

      assert.equal(code, 0, output)
      const { body: anas } = await api('/api/orders', { token: await tokenOf('ana@demo.test') })
      assert.equal(anas.length, 1)
      assert.deepEqual(anas[0].shipments.map((s) => s.status).sort(), ['AwaitingPicking', 'Picked'])
    })

    test('sem --reset, completa o que faltou: todas as Lojas com nome de conta e todos os produtos com ficha', async () => {
      const { code, output } = seedDemo()

      assert.equal(code, 0, output)
      assert.match(output, /Resumo/)
      assert.doesNotMatch(output, /^\s*! /m, 'algum pedido do arquivo não pôde ser refeito')
      const products = await allProducts(token)
      assert.equal(products.length, catalog.products.length)
      assert.ok(!products.some((p) => p.name.startsWith('Carga')))
      assert.equal(new Set(products.map((p) => p.sellerId)).size, catalog.stores.length)
      for (const store of catalog.stores) {
        const auth = await login(store.email, catalog.password)
        assert.equal(auth.status, 200, store.email)
        const { body: me } = await api('/api/users/me', { token: auth.body.accessToken })
        assert.equal(me.name, store.name)
        assert.ok(me.roles.includes('Seller'), `${store.email} não é vendedor`)
        const mine = products.filter((p) => p.sellerId === me.id)
        assert.equal(mine.length, catalog.products.filter((p) => p.store === store.slug).length)
      }
      for (const product of products) {
        assert.ok(product.brand && product.description && product.condition && product.price > 0, product.name)
        assert.ok(product.attributes.length > 0, `${product.name} sem ficha`)
      }
      const notebook = products.find((p) => p.sku === 'BAB-NB-IDEAPAD3')
      assert.ok(notebook.attributes.some((a) => a.name === 'Memória RAM' && a.value === '8 GB'))
    })

    test('toda foto dos produtos abre pelo web: 200 com image/webp', async () => {
      const products = await allProducts(token)
      const bySku = new Map(catalog.products.map((p) => [p.sku, p]))
      let checked = 0
      for (const product of products) {
        assert.equal(product.imageUrls.length, bySku.get(product.sku).photos.length, `${product.sku}: fotos no Catalog`)
        // Também enviadas pelo upload real (ADR-009): o produto só foi publicado com elas.
        assert.equal(product.status, 'Published', product.sku)
        assert.equal(product.images.length, bySku.get(product.sku).photos.length, `${product.sku}: Fotos enviadas`)
        for (const url of product.imageUrls) {
          let response
          try {
            response = await fetch(new URL(url, web))
          } catch (error) {
            assert.fail(`web fora do ar em ${web} (${error.cause?.code}): suba com "cd src/web && npm run dev" ou aponte WEB_URL`)
          }
          assert.equal(response.status, 200, url)
          assert.equal(response.headers.get('content-type'), 'image/webp', url)
          await response.arrayBuffer()
          checked++
        }
      }
      assert.ok(checked >= catalog.products.length, `só ${checked} fotos`)
    })

    test('a vitrine tem cara de loja: 5–6 Lojas, ~80 produtos em 8–10 Departamentos e os selos aparecendo', async () => {
      const products = await allProducts(token)

      const sellers = new Set(products.map((p) => p.sellerId))
      assert.ok(sellers.size >= 5 && sellers.size <= 6, `${sellers.size} Lojas`)
      assert.ok(products.length >= 75 && products.length <= 90, `${products.length} produtos`)
      const departments = new Set(products.map((p) => p.category))
      assert.ok(departments.size >= 8 && departments.size <= 10, `${departments.size} Departamentos`)
      for (const code of ['eletronicos', 'celulares', 'informatica', 'casa', 'eletrodomesticos', 'ferramentas', 'moda', 'esportes']) {
        const { body } = await api(`/api/products?category=${code}&pageSize=1`, { token })
        assert.ok(body.totalCount > 0, `Departamento do menu "${code}" vazio na vitrine`)
      }
      assert.ok(products.some((p) => p.freeShipping), 'nenhum frete grátis')
      assert.ok(products.some((p) => p.originalPrice > p.price), 'nenhum preço "de"')
      assert.ok(products.some((p) => p.stock === 0), 'nenhum esgotado')
    })

    test('cada comprador vê os pedidos dele, com o recusado por falta de estoque e o motivo do Catalog', async () => {
      for (const buyer of catalog.buyers) {
        const mine = catalog.orders.filter((o) => o.buyer === buyer.email)
        const { body: orders } = await api('/api/orders', { token: await tokenOf(buyer.email) })

        assert.deepEqual(
          orders.map((o) => o.status).sort(),
          mine.map((o) => (o.rejectedBy ? 'Rejected' : 'Confirmed')).sort(),
          buyer.email,
        )
        assert.deepEqual(
          orders.filter((o) => o.status === 'Confirmed').map((o) => o.shipments.length).sort(),
          mine.filter((o) => !o.rejectedBy).map((o) => Object.keys(o.shipments).length).sort(),
          `${buyer.email}: um envio por Loja do pedido`,
        )
        for (const rejected of orders.filter((o) => o.status === 'Rejected')) {
          assert.match(rejected.rejectionReason, /Estoque insuficiente/)
        }
      }
    })

    test('cada Loja vê em "Pedidos a despachar" os envios parados no estado do arquivo', async () => {
      const seen = new Set()
      for (const store of catalog.stores) {
        const expected = catalog.orders.flatMap((o) => (o.shipments?.[store.slug] ? [o.shipments[store.slug]] : []))
        const { body: shipments } = await api('/api/shipments', { token: await tokenOf(store.email) })

        assert.deepEqual(shipments.map((s) => s.status).sort(), expected.sort(), store.email)
        shipments.forEach((s) => seen.add(s.status))
      }
      assert.deepEqual([...seen].sort(), ['AwaitingPicking', 'Delivered', 'Packed', 'Picked', 'Shipped'])
    })

    test('rodar de novo não duplica contas, produtos nem pedidos', async () => {
      const before = (await allProducts(token)).map((p) => p.id).sort()
      const ordersBefore = await allOrderIds()

      const { code, output } = seedDemo()

      assert.equal(code, 0, output)
      const after = (await allProducts(token)).map((p) => p.id).sort()
      assert.deepEqual(after, before)
      assert.deepEqual(await allOrderIds(), ordersBefore)
    })
  })
})
