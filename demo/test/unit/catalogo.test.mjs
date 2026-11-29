// Integridade do arquivo de dados real (demo/catalogo.json).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { buildPlan } from '../../lib/loader.mjs'

const catalog = JSON.parse(await readFile(new URL('../../catalogo.json', import.meta.url), 'utf8'))

test('o catálogo de demo vira um plano válido, com toda Loja vendendo algo', () => {
  const plan = buildPlan(catalog)

  assert.ok(plan.sellers.length >= 2)
  for (const seller of plan.sellers) {
    assert.ok(seller.products.length > 0, `${seller.name} sem produtos`)
  }
})

test('as contas de demo usam domínio .test', () => {
  for (const account of [...catalog.stores, ...catalog.buyers]) {
    assert.match(account.email, /@demo\.test$/)
  }
})

test('todo sku é único e todo produto tem marca, descrição, condição, preço e ficha', () => {
  const skus = catalog.products.map((product) => product.sku)
  assert.equal(new Set(skus).size, skus.length)

  for (const product of catalog.products) {
    assert.ok(product.sku, `${product.name} sem sku`)
    assert.ok(product.brand, `${product.name} sem marca`)
    assert.ok(product.description, `${product.name} sem descrição`)
    assert.ok(product.condition, `${product.name} sem condição`)
    assert.ok(product.price > 0, `${product.name} sem preço`)
    assert.ok(Object.keys(product.specs ?? {}).length > 0, `${product.name} sem ficha`)
  }
})

test('3–4 compradores, cada um com pedidos, cobrindo cada etapa do envio, um pedido de 2+ Lojas e um recusado', () => {
  const plan = buildPlan(catalog)

  assert.ok(plan.buyers.length >= 3 && plan.buyers.length <= 4, `${plan.buyers.length} compradores`)
  for (const buyer of plan.buyers) {
    assert.ok(plan.orders.some((order) => order.buyer === buyer.email), `${buyer.email} sem pedidos`)
  }
  const states = new Set(plan.orders.flatMap((order) => order.shipments.map((shipment) => shipment.status)))
  assert.deepEqual([...states].sort(), ['AwaitingPicking', 'Delivered', 'Packed', 'Picked', 'Shipped'])
  assert.ok(plan.orders.some((order) => order.shipments.length >= 2), 'nenhum pedido com 2+ Lojas')
  assert.ok(plan.orders.some((order) => order.status === 'Rejected'), 'nenhum pedido recusado')
})

test('nenhum nome de produto se repete (a semente procura o produto pelo nome)', () => {
  const names = catalog.products.map((product) => product.name)
  assert.equal(new Set(names).size, names.length)
})

// T-030c: o catálogo completo.

/** Atalhos da barra de navegação do web (`src/web/src/components/Layout.tsx`): nenhum pode dar vitrine vazia. */
const MENU_DEPARTMENTS = ['eletronicos', 'celulares', 'informatica', 'casa', 'eletrodomesticos', 'ferramentas', 'moda', 'esportes']

const productsIn = (slug) => catalog.products.filter((product) => product.department === slug)

test('tem cara de loja: 5–6 Lojas, ~80 produtos em 8–10 Departamentos, todo Departamento do menu com produtos', () => {
  assert.ok(catalog.stores.length >= 5 && catalog.stores.length <= 6, `${catalog.stores.length} Lojas`)
  assert.ok(catalog.products.length >= 75 && catalog.products.length <= 90, `${catalog.products.length} produtos`)
  const departments = new Set(catalog.products.map((product) => product.department))
  assert.ok(departments.size >= 8 && departments.size <= 10, `${departments.size} Departamentos`)
  for (const slug of MENU_DEPARTMENTS) {
    assert.ok(productsIn(slug).length >= 3, `Departamento do menu "${slug}" com menos de 3 produtos`)
  }
})

test('a árvore Departamento › Categoria (formato da semente da T-029) só tem o que a vitrine usa', () => {
  assert.ok(Array.isArray(catalog.departments), 'falta departments[]')
  const categories = catalog.departments.flatMap((department) => department.categories)
  assert.ok(categories.length >= 8 && categories.length <= 16, `${categories.length} Categorias`)
  const slugs = [...catalog.departments, ...categories].map((node) => node.slug)
  assert.equal(new Set(slugs).size, slugs.length, 'slug repetido na árvore')

  for (const department of catalog.departments) {
    assert.ok(department.name, `${department.slug} sem nome`)
    assert.ok(productsIn(department.slug).length > 0, `Departamento "${department.slug}" sem produtos`)
    for (const category of department.categories) {
      assert.ok(category.name, `${category.slug} sem nome`)
      assert.ok(
        catalog.products.some((product) => product.category === category.slug),
        `Categoria "${category.slug}" sem produtos`,
      )
      const codes = [...(department.attributes ?? []), ...category.attributes].map((link) => link.code)
      assert.equal(new Set(codes).size, codes.length, `${category.slug}: Atributo repetido entre Categoria e Departamento`)
      assert.ok(codes.length >= 5 && codes.length <= 10, `${category.slug}: ${codes.length} Atributos (com os herdados)`)
      assert.ok(category.attributes.some((link) => link.required), `${category.slug}: nenhum Atributo obrigatório`)
    }
  }
})

test('todo Atributo tem nome, grupo e tipo; listas têm opções; nenhum Atributo fica fora da árvore', () => {
  const linked = new Set(
    catalog.departments.flatMap((department) => [
      ...(department.attributes ?? []),
      ...department.categories.flatMap((category) => category.attributes),
    ]).map((link) => link.code),
  )
  for (const [code, attribute] of Object.entries(catalog.attributes)) {
    assert.ok(attribute.name && attribute.name.length <= 40, `${code}: nome`)
    assert.ok(attribute.group, `${code}: sem grupo`)
    assert.ok(['Text', 'Number', 'Boolean', 'Option', 'Options'].includes(attribute.type), `${code}: tipo ${attribute.type}`)
    if (attribute.type === 'Option' || attribute.type === 'Options') {
      assert.ok(attribute.options?.length >= 2, `${code}: lista sem opções`)
      assert.equal(new Set(attribute.options).size, attribute.options.length, `${code}: opção repetida`)
    } else {
      assert.equal(attribute.options, undefined, `${code}: só listas têm opções`)
    }
    assert.ok(linked.has(code), `Atributo "${code}" não está em nenhuma Categoria nem Departamento`)
  }
  for (const code of linked) {
    assert.ok(catalog.attributes[code], `a árvore cita o Atributo "${code}", que não existe`)
  }
})

test('os selos da vitrine aparecem: frete grátis, preço "de" maior que o preço e um produto esgotado', () => {
  const free = catalog.products.filter((product) => product.freeShipping)
  const discounted = catalog.products.filter((product) => product.originalPrice !== undefined)
  assert.ok(free.length >= 10 && free.length < catalog.products.length, `${free.length} com frete grátis`)
  assert.ok(discounted.length >= 10 && discounted.length < catalog.products.length, `${discounted.length} com preço "de"`)
  for (const product of discounted) {
    assert.ok(product.originalPrice > product.price, `${product.name}: preço "de" não é maior que o preço`)
  }
  assert.ok(catalog.products.some((product) => product.stock === 0), 'nenhum produto esgotado')
})

test('todo produto cabe nas regras do Catalog de hoje (tamanhos, inteiros, centavos, ficha)', () => {
  const plan = buildPlan(catalog) // valida Categoria, Atributos e opções contra a árvore
  const payloads = plan.sellers.flatMap((seller) => seller.products)
  for (const payload of payloads) {
    assert.ok(payload.name.length <= 120, `${payload.name}: nome longo`)
    assert.ok(payload.description.length <= 2000, `${payload.name}: descrição longa`)
    assert.ok(payload.brand.length <= 60 && payload.sku.length <= 40, `${payload.name}: marca/sku longos`)
    assert.ok(['New', 'Used', 'Refurbished'].includes(payload.condition), `${payload.name}: condição`)
    assert.ok(Number.isInteger(payload.stock) && payload.stock >= 0, `${payload.name}: estoque`)
    for (const price of [payload.price, payload.originalPrice].filter((value) => value !== undefined)) {
      assert.equal(Math.round(price * 100) / 100, price, `${payload.name}: preço com mais de 2 casas`)
    }
    for (const field of ['weightGrams', 'lengthCm', 'widthCm', 'heightCm', 'warrantyMonths']) {
      assert.ok(Number.isInteger(payload[field]), `${payload.name}: ${field} precisa ser inteiro`)
    }
    assert.ok(payload.warrantyMonths <= 120)
    assert.ok(payload.attributes.length >= 3 && payload.attributes.length <= 20, `${payload.name}: ficha com ${payload.attributes.length} linhas`)
    for (const { name, value } of payload.attributes) {
      assert.ok(name.length <= 40 && value.length <= 120, `${payload.name}: "${name}" grande demais`)
    }
  }
})
