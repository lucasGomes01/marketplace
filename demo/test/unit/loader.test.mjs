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

test('produto de uma Loja que não existe no arquivo é erro', () => {
  assert.throws(
    () => buildPlan(catalog({ products: [product({ name: 'Órfão', store: 'loja-fantasma' })] })),
    /Órfão.*loja-fantasma/,
  )
})
