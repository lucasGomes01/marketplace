// Semente de demo pela API do gateway. Chamado pelo seed-demo.sh (que faz o --reset antes); ver README.md.
// Variáveis: GATEWAY_URL (padrão http://localhost:5000), DEMO_CATALOG (padrão ./catalogo.json),
// WAIT_SECONDS (quanto esperar o /health dos serviços; o seed-demo.sh aumenta depois do reset).
import { readFile } from 'node:fs/promises'
import { buildPlan } from './lib/loader.mjs'
import { createApi } from './lib/api.mjs'
import { applyPlan } from './lib/seeder.mjs'

const gateway = process.env.GATEWAY_URL ?? 'http://localhost:5000'
const catalogPath = process.env.DEMO_CATALOG ?? new URL('./catalogo.json', import.meta.url)
const waitSeconds = Number(process.env.WAIT_SECONDS ?? 10)

const plan = buildPlan(JSON.parse(await readFile(catalogPath, 'utf8')))
const api = createApi(gateway)

console.log(`Esperando os serviços em ${gateway} ...`)
if (!(await api.waitForHealth(['users', 'catalog', 'cart', 'orders'], waitSeconds * 1000))) {
  console.error(`O gateway (${gateway}) não respondeu. Suba o compose com os apps:\n` +
    '  docker compose --profile apps up -d --build')
  process.exit(1)
}

const started = Date.now()
// As fotos de demo ainda moram na pasta pública do web (a T-032f as traz para o demo/).
const photosDir = new URL('../src/web/public/demo/fotos/', import.meta.url)
const readPhoto = (file) => readFile(new URL(file, photosDir))
const summary = await applyPlan(api, plan, (line) => console.log(line), readPhoto)
const seconds = ((Date.now() - started) / 1000).toFixed(1)
console.log(`\nResumo (${seconds} s):`)
console.log(`  Contas:       ${summary.accounts.created} criadas, ${summary.accounts.existing} já existiam`)
console.log(`  Produtos:     ${summary.products.created} criados, ${summary.products.existing} já existiam`)
console.log(`  Pedidos:      ${summary.orders.created} criados, ${summary.orders.existing} já existiam` +
  (summary.orders.missing ? `, ${summary.orders.missing} não deu para refazer (ver "!" acima; rode com --reset)` : ''))
