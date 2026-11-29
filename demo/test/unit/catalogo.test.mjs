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

test('nenhum nome de produto se repete (a semente procura o produto pelo nome)', () => {
  const names = catalog.products.map((product) => product.name)
  assert.equal(new Set(names).size, names.length)
})
