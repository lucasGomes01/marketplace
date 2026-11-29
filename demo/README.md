# Dados de demonstração (`seed-demo`)

Deixa a vitrine do compose com cara de loja para os prints: Lojas com nome e produtos reais, sem os "Carga …"
dos testes de carga nem as contas do E2E. Os dados vêm de [`catalogo.json`](catalogo.json), versionado.

Pré-requisito: `docker compose --profile apps up -d --build` no ar e Node 22+ (nada para instalar).

```bash
demo/seed-demo.sh --reset   # zera UsersDb, CatalogDb, CartDb e OrdersDb, reinicia os apps e o gateway e semeia
demo/seed-demo.sh           # sem reset: completa o que faltar, sem duplicar (pode repetir à vontade)
```

- O `--reset` é o **único** acesso direto ao SQL (`DROP DATABASE` pelo container `sqlserver`). A semente fala só com o
  gateway, como o front: os eventos, o outbox e as regras rodam de verdade.
- Depois de um teste de carga ou do E2E, `demo/seed-demo.sh --reset` volta a vitrine ao estado de demo.
- Variáveis: `GATEWAY_URL` (padrão `http://localhost:5000`), `DEMO_CATALOG` (outro arquivo de dados),
  `COMPOSE_PROJECT_NAME` (padrão `marketplace`).
- Gateway fora do ar → o comando termina com erro pedindo para subir o compose com `--profile apps`.

## Contas de demo

Contas de teste (domínio `.test`), **nunca reais**. Senha de todas: **`Demo-Achado-2026`**.

| Conta | Papel | O que mostra |
|---|---|---|
| `bitabit@demo.test` | Vendedor — Loja **Bit a Bit Informática** | Notebook, mouse e teclado (recondicionado) em Informática |
| `casabela@demo.test` | Vendedor — Loja **Casa Bela Utilidades** | Air fryer e liquidificador (usado) em Eletrodomésticos, panelas em Casa |

Até a fase F (Loja com slug), o nome da conta do vendedor é o nome da Loja. Compradores e pedidos chegam na T-030b.

## `catalogo.json`

Já no formato das fases C/D: `stores[]` (email, nome, slug), `buyers[]`, `products[]` (Loja por slug, `department` e
`category` por slug, `specs` tipadas por código de Atributo, `otherSpecs` livres, `photos[]`) e `orders[]`.
O carregador (`lib/loader.mjs`) converte para o que o `POST /api/products` aceita hoje: Departamento → um dos
14 códigos de categoria, especificação → par nome/valor com unidade (`"Memória RAM": "8 GB"`), "Outras especificações"
no fim da ficha. Quando C/D chegarem, só o carregador muda.

## Testes

```bash
cd demo
npm test                    # carregador + integridade do catalogo.json (sem rede)
npm run test:integration    # ponta a ponta contra o compose: --reset, completa, repete (apaga os bancos!)
```
