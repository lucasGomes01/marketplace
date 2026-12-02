import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildPlan } from '../../lib/loader.mjs'

/** Catálogo mínimo; cada teste muda só o que interessa. */
function catalog(overrides = {}) {
  return {
    password: 'Senha-de-demo-1',
    attributes: {},
    stores: [{ slug: 'bit-a-bit', email: 'bitabit@demo.test', name: 'Bit a Bit Informática' }],
    buyers: [],
    products: [],
    orders: [],
    ...overrides,
  }
}

function product(overrides = {}) {
  return {
    store: 'bit-a-bit',
    department: 'informatica',
    category: 'notebooks',
    name: 'Notebook Exemplo',
    price: 3000,
    stock: 5,
    ...overrides,
  }
}

test('cada Loja vira uma conta vendedora com o nome da Loja e os produtos dela no formato do POST /api/products', () => {
  const plan = buildPlan(catalog({ products: [product({ name: 'Notebook Exemplo', department: 'informatica' })] }))

  assert.equal(plan.sellers.length, 1)
  const [seller] = plan.sellers
  assert.equal(seller.email, 'bitabit@demo.test')
  assert.equal(seller.name, 'Bit a Bit Informática')
  assert.equal(seller.password, 'Senha-de-demo-1')
  assert.equal(seller.products.length, 1)
  assert.equal(seller.products[0].name, 'Notebook Exemplo')
  assert.equal(seller.products[0].category, 'informatica')
  assert.equal(seller.products[0].price, 3000)
  assert.equal(seller.products[0].stock, 5)
})

test('o Departamento precisa ser um dos 14 códigos de categoria atuais', () => {
  const plan = buildPlan(catalog({ products: [product({ department: 'pet', category: 'racoes' })] }))
  assert.equal(plan.sellers[0].products[0].category, 'pet')

  assert.throws(
    () => buildPlan(catalog({ products: [product({ name: 'Sem lugar', department: 'jardinagem' })] })),
    /Sem lugar.*jardinagem/,
  )
})

test('os dados do anúncio vão para os campos do POST /api/products', () => {
  const plan = buildPlan(catalog({
    products: [product({
      description: 'Notebook leve para o dia a dia.',
      brand: 'Lenovo',
      sku: 'BAB-NB-001',
      condition: 'Refurbished',
      price: 2899.9,
      originalPrice: 3499,
      weightGrams: 1650,
      dimensionsCm: { length: 36, width: 24, height: 2 },
      warrantyMonths: 12,
      freeShipping: true,
    })],
  }))

  const [payload] = plan.sellers[0].products
  assert.deepEqual(payload, {
    name: 'Notebook Exemplo',
    description: 'Notebook leve para o dia a dia.',
    price: 2899.9,
    currency: 'BRL',
    stock: 5,
    category: 'informatica',
    brand: 'Lenovo',
    sku: 'BAB-NB-001',
    condition: 'Refurbished',
    imageUrls: [],
    originalPrice: 3499,
    weightGrams: 1650,
    lengthCm: 36,
    widthCm: 24,
    heightCm: 2,
    warrantyMonths: 12,
    freeShipping: true,
    attributes: [],
  })
})

test('especificações tipadas por código de Atributo viram pares nome/valor, com unidade, e as "Outras" vêm depois', () => {
  const attributes = {
    'memoria-ram': { name: 'Memória RAM', type: 'Number', unit: 'GB' },
    'tela-polegadas': { name: 'Tamanho da tela', type: 'Number', unit: 'polegadas' },
    'cor': { name: 'Cor', type: 'Option' },
    'conectividade': { name: 'Conectividade', type: 'Options' },
    'bluetooth': { name: 'Bluetooth', type: 'Boolean' },
    'touch': { name: 'Tela sensível ao toque', type: 'Boolean' },
    'modelo': { name: 'Modelo', type: 'Text' },
  }
  const plan = buildPlan(catalog({
    attributes,
    products: [product({
      specs: {
        'memoria-ram': 8,
        'tela-polegadas': 15.6,
        'cor': 'Cinza',
        'conectividade': ['Wi-Fi 6', 'USB-C'],
        'bluetooth': true,
        'touch': false,
        'modelo': 'IdeaPad 3',
      },
      otherSpecs: [{ name: 'Conteúdo da embalagem', value: 'Notebook e carregador' }],
    })],
  }))

  assert.deepEqual(plan.sellers[0].products[0].attributes, [
    { name: 'Memória RAM', value: '8 GB' },
    { name: 'Tamanho da tela', value: '15,6 polegadas' },
    { name: 'Cor', value: 'Cinza' },
    { name: 'Conectividade', value: 'Wi-Fi 6, USB-C' },
    { name: 'Bluetooth', value: 'Sim' },
    { name: 'Tela sensível ao toque', value: 'Não' },
    { name: 'Modelo', value: 'IdeaPad 3' },
    { name: 'Conteúdo da embalagem', value: 'Notebook e carregador' },
  ])
})

test('especificação com código de Atributo desconhecido é erro', () => {
  assert.throws(
    () => buildPlan(catalog({ products: [product({ name: 'Ficha torta', specs: { 'memoria': 8 } })] })),
    /Ficha torta.*memoria/,
  )
})

test('fotos viram URLs relativas da pasta pública do web', () => {
  const plan = buildPlan(catalog({ products: [product({ photos: ['notebook-1.webp', 'notebook-2.webp'] })] }))

  assert.deepEqual(plan.sellers[0].products[0].imageUrls, ['/demo/fotos/notebook-1.webp', '/demo/fotos/notebook-2.webp'])
})

test('o plano leva, por sku, os arquivos das Fotos que a semente envia antes de publicar', () => {
  const plan = buildPlan(catalog({ products: [product({ sku: 'BAB-NB-001', photos: ['notebook-1.webp', 'notebook-2.webp'] })] }))

  assert.deepEqual(plan.photos, { 'BAB-NB-001': ['notebook-1.webp', 'notebook-2.webp'] })
})

test('produto de uma Loja que não existe no arquivo é erro', () => {
  assert.throws(
    () => buildPlan(catalog({ products: [product({ name: 'Órfão', store: 'loja-fantasma' })] })),
    /Órfão.*loja-fantasma/,
  )
})

/** Árvore mínima no formato da semente da T-029: Departamento › Categoria, cada um com seus Atributos. */
function withTree(products) {
  return catalog({
    attributes: {
      'cor': { name: 'Cor', type: 'Option', options: ['Preto', 'Grafite'] },
      'memoria-ram': { name: 'Memória RAM', type: 'Number', unit: 'GB' },
      'conectividade': { name: 'Conectividade', type: 'Options', options: ['Wi-Fi 6', 'USB-C'] },
      'sem-fio': { name: 'Sem fio', type: 'Boolean' },
      'processador': { name: 'Processador', type: 'Text' },
      'dpi': { name: 'Resolução do sensor', type: 'Number', unit: 'DPI' },
    },
    departments: [{
      slug: 'informatica',
      name: 'Informática',
      attributes: [{ code: 'cor', filterable: true }],
      categories: [
        {
          slug: 'notebooks',
          name: 'Notebooks',
          attributes: [{ code: 'memoria-ram', required: true }, { code: 'conectividade' }, { code: 'sem-fio' }, { code: 'processador' }],
        },
        { slug: 'mouses', name: 'Mouses', attributes: [{ code: 'dpi' }] },
      ],
    }],
    products,
  })
}

test('com a árvore de Categorias, a Categoria do produto precisa ser do seu Departamento', () => {
  const plan = buildPlan(withTree([product({ category: 'mouses', specs: { 'dpi': 8000 } })]))
  assert.equal(plan.sellers[0].products[0].category, 'informatica')

  assert.throws(
    () => buildPlan(withTree([product({ name: 'Perdido', category: 'racoes' })])),
    /Perdido.*racoes.*informatica/,
  )
})

test('a especificação usa um Atributo da Categoria ou herdado do Departamento; de outra Categoria é erro', () => {
  const plan = buildPlan(withTree([product({ category: 'mouses', specs: { 'dpi': 8000, 'cor': 'Grafite' } })]))
  assert.deepEqual(plan.sellers[0].products[0].attributes, [
    { name: 'Resolução do sensor', value: '8000 DPI' },
    { name: 'Cor', value: 'Grafite' },
  ])

  assert.throws(
    () => buildPlan(withTree([product({ name: 'Mouse com RAM', category: 'mouses', specs: { 'memoria-ram': 8 } })])),
    /Mouse com RAM.*memoria-ram.*mouses/,
  )
})

test('o valor da especificação precisa ser do tipo do Atributo e, nas listas, uma opção existente', () => {
  const valid = { 'memoria-ram': 8, 'conectividade': ['Wi-Fi 6'], 'sem-fio': true, 'processador': 'Ryzen 5', 'cor': 'Preto' }
  assert.doesNotThrow(() => buildPlan(withTree([product({ specs: valid })])))

  const broken = [
    ['memoria-ram', '8 GB'],
    ['sem-fio', 'Sim'],
    ['processador', 5],
    ['cor', 'Rosa'],
    ['cor', ['Preto']],
    ['conectividade', ['Wi-Fi 6', 'Ethernet']],
    ['conectividade', 'Wi-Fi 6'],
  ]
  for (const [code, value] of broken) {
    assert.throws(
      () => buildPlan(withTree([product({ name: 'Ficha inválida', specs: { ...valid, [code]: value } })])),
      new RegExp(`Ficha inválida.*${code}`),
      `${code} = ${JSON.stringify(value)} deveria ser recusado`,
    )
  }
})

test('Atributo obrigatório da Categoria ausente é erro', () => {
  assert.throws(
    () => buildPlan(withTree([product({ name: 'Sem RAM', specs: { 'processador': 'Ryzen 5' } })])),
    /Sem RAM.*memoria-ram/,
  )
})

/** Duas Lojas, um comprador e produtos com sku, para os testes de pedidos. */
function storesCatalog(overrides = {}) {
  return catalog({
    stores: [
      { slug: 'bit-a-bit', email: 'bitabit@demo.test', name: 'Bit a Bit Informática' },
      { slug: 'casa-bela', email: 'casabela@demo.test', name: 'Casa Bela Utilidades' },
    ],
    buyers: [{ email: 'ana@demo.test', name: 'Ana Souza' }, { email: 'bruno@demo.test', name: 'Bruno Lima' }],
    products: [
      product({ name: 'Mouse', sku: 'BAB-MS', stock: 10 }),
      product({ name: 'Panela', sku: 'CBU-PN', store: 'casa-bela', department: 'casa', stock: 10 }),
      product({ name: 'Cafeteira', sku: 'CBU-CF', store: 'casa-bela', department: 'eletrodomesticos', stock: 1 }),
    ],
    ...overrides,
  })
}

test('cada comprador vira uma conta com a senha de demo', () => {
  const plan = buildPlan(storesCatalog())

  assert.deepEqual(plan.buyers, [
    { email: 'ana@demo.test', name: 'Ana Souza', password: 'Senha-de-demo-1' },
    { email: 'bruno@demo.test', name: 'Bruno Lima', password: 'Senha-de-demo-1' },
  ])
})

test('cada pedido sai com os itens por sku resolvidos para produto e Loja, e o estado final de cada envio', () => {
  const plan = buildPlan(storesCatalog({
    orders: [{
      id: 'ana-1',
      buyer: 'ana@demo.test',
      items: [{ sku: 'BAB-MS', quantity: 2 }, { sku: 'CBU-PN', quantity: 1 }],
      shipments: { 'bit-a-bit': 'Delivered', 'casa-bela': 'Packed' },
    }],
  }))

  assert.deepEqual(plan.orders, [{
    id: 'ana-1',
    buyer: 'ana@demo.test',
    status: 'Confirmed',
    items: [
      { sku: 'BAB-MS', productName: 'Mouse', seller: 'bitabit@demo.test', quantity: 2 },
      { sku: 'CBU-PN', productName: 'Panela', seller: 'casabela@demo.test', quantity: 1 },
    ],
    shipments: [
      { seller: 'bitabit@demo.test', status: 'Delivered' },
      { seller: 'casabela@demo.test', status: 'Packed' },
    ],
  }])
})

/** A compra a última Cafeteira; B tinha a mesma no carrinho e é recusado. */
const lastUnitOrders = [
  { id: 'ana-1', buyer: 'ana@demo.test', items: [{ sku: 'CBU-CF', quantity: 1 }], shipments: { 'casa-bela': 'AwaitingPicking' } },
  { id: 'bruno-1', buyer: 'bruno@demo.test', items: [{ sku: 'CBU-CF', quantity: 1 }], rejectedBy: 'ana-1' },
]

test('pedido com "rejectedBy" sai Rejected, sem envios, apontando o pedido que leva a última unidade', () => {
  const plan = buildPlan(storesCatalog({ orders: lastUnitOrders }))

  assert.deepEqual(plan.orders[1], {
    id: 'bruno-1',
    buyer: 'bruno@demo.test',
    status: 'Rejected',
    rejectedBy: 'ana-1',
    items: [{ sku: 'CBU-CF', productName: 'Cafeteira', seller: 'casabela@demo.test', quantity: 1 }],
    shipments: [],
  })
})

test('o recusado só é determinístico se o pedido que ele perde existe, é de outro comprador e esgota o produto', () => {
  const withRejected = (rejected, winner = lastUnitOrders[0]) =>
    () => buildPlan(storesCatalog({ orders: [winner, { ...lastUnitOrders[1], ...rejected }] }))

  assert.throws(withRejected({ rejectedBy: 'fantasma' }), /bruno-1.*fantasma/)
  assert.throws(withRejected({ buyer: 'ana@demo.test' }), /bruno-1.*outro comprador/)
  assert.throws(withRejected({ items: [{ sku: 'BAB-MS', quantity: 1 }] }), /bruno-1.*BAB-MS/)
  assert.throws(
    withRejected({}, { ...lastUnitOrders[0], items: [{ sku: 'CBU-PN', quantity: 1 }], shipments: { 'casa-bela': 'Packed' } }),
    /bruno-1.*CBU-CF/,
  )
})

test('pedido com sku, comprador ou estado de envio que não existem é erro', () => {
  const order = (overrides) => () => buildPlan(storesCatalog({
    orders: [{ id: 'ana-1', buyer: 'ana@demo.test', items: [{ sku: 'BAB-MS', quantity: 1 }], shipments: { 'bit-a-bit': 'Packed' }, ...overrides }],
  }))

  assert.throws(order({ items: [{ sku: 'NAO-EXISTE', quantity: 1 }] }), /ana-1.*NAO-EXISTE/)
  assert.throws(order({ buyer: 'ninguem@demo.test' }), /ana-1.*ninguem@demo\.test/)
  assert.throws(order({ shipments: { 'bit-a-bit': 'Voando' } }), /ana-1.*Voando/)
  assert.throws(order({ shipments: {} }), /ana-1.*bit-a-bit/, 'toda Loja do pedido precisa do estado final do envio')
  assert.throws(order({ shipments: { 'bit-a-bit': 'Packed', 'casa-bela': 'Packed' } }), /ana-1.*casa-bela/)
})
