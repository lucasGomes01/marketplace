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
| `bitabit@demo.test` | Vendedor — Loja **Bit a Bit Informática** | 13 em Informática: notebooks (um esgotado), mouses e teclados (um recondicionado). "Despachar": um envio em cada etapa — Aguardando separação (Ana), Separado (Bruno), Embalado (Carla), Entregue (Ana) |
| `casabela@demo.test` | Vendedor — Loja **Casa Bela Utilidades** | 15: air fryers, liquidificadores (um usado) e cafeteiras (a PrimaLatte termina esgotada) em Eletrodomésticos; panelas em Casa. "Despachar": Separado (Carla), Embalado (Bruno), Enviado (Ana), Entregue (Carla) |
| `sintonia@demo.test` | Vendedor — Loja **Sintonia Eletrônicos** | 19: fones e smart TVs em Eletrônicos; smartphones em Celulares (um recondicionado, um usado) |
| `oficinadoze@demo.test` | Vendedor — Loja **Oficina do Zé Ferramentas** | 9 em Ferramentas: furadeiras/parafusadeiras (uma esgotada) e jogos de ferramentas |
| `passocerto@demo.test` | Vendedor — Loja **Passo Certo Moda e Esporte** | 14: camisetas e polos em Moda; tênis de corrida em Esportes |
| `bemestar@demo.test` | Vendedor — Loja **Bem-Estar Perfumaria** | 9 perfumes nacionais e importados em Beleza |
| `ana@demo.test` | Comprador — **Ana Souza** | 2 pedidos confirmados: um com 2 Lojas em etapas diferentes (notebook entregue, air fryer enviado) e um mouse aguardando separação |
| `bruno@demo.test` | Comprador — **Bruno Lima** | O pedido **recusado** por falta de estoque (cafeteira, com o motivo) e um pedido com 2 Lojas (panelas embaladas, teclados separados) |
| `carla@demo.test` | Comprador — **Carla Mendes** | A cafeteira que levou a última unidade (separada) e um pedido com 2 Lojas (liquidificador entregue, mouse embalado) |

São 79 produtos em 9 Departamentos (todo atalho do menu tem produtos), cerca de metade com frete grátis e metade com
preço "de". Até a fase F (Loja com slug), o nome da conta do vendedor é o nome da Loja.

Pedidos: `orders[]` traz o comprador, os itens por sku e o estado final de cada envio por Loja. O recusado é
determinístico: tem `rejectedBy` apontando o pedido que leva a última unidade; o seed põe o produto no carrinho do
recusado, faz o outro pedido, espera `Confirmed` e só então finaliza o recusado. Sem `--reset`, cada pedido do arquivo
casa com um pedido já feito do comprador (mesmo estado e mesmos itens): só os que faltam são criados, e os envios já
feitos avançam do estado em que estão até o do arquivo. Pedido que não dá para refazer (ex.: o recusado, quando o
pedido que leva a última unidade já foi feito) sai com `!` no log e no resumo; aí só com `--reset`.

## `catalogo.json`

Já no formato das fases C/D: `attributes` (código → nome, tipo, unidade, grupo e opções das listas), `departments[]`
(Departamento › Categoria, cada um com os Atributos que usa, obrigatórios e filtráveis — o formato da semente
`catalog-seed/categories.json` da T-029), `stores[]` (email, nome, slug), `buyers[]`, `products[]` (Loja por slug, `department` e
`category` por slug, `specs` tipadas por código de Atributo, `otherSpecs` livres, `photos[]`) e `orders[]`.
O carregador (`lib/loader.mjs`) converte para o que o `POST /api/products` aceita hoje: Departamento → um dos
14 códigos de categoria, especificação → par nome/valor com unidade (`"Memória RAM": "8 GB"`), "Outras especificações"
no fim da ficha. Antes disso, recusa o que a T-029 vai recusar: Categoria fora do Departamento, Atributo de fora da
Categoria, valor do tipo errado, opção que não existe e obrigatório ausente. Quando C/D chegarem, só o carregador muda.

## Fotos e créditos

As fotos ficam em [`src/web/public/demo/fotos/`](../src/web/public/demo/fotos) (WebP, até 1200 px no lado maior,
~12 MB no total) e vão para o `imageUrls` como caminho do próprio site (`/demo/fotos/<arquivo>.webp`): abrem no
`vite dev` e no `vite preview`. O Catalog aceita esse caminho além de URLs http(s).

Desde a T-032b o produto nasce **Rascunho** e só vai à vitrine **Publicado**, com ao menos uma Foto. Por isso a
semente faz o caminho do Seller: cria o Rascunho, envia cada foto de `photos[]` pelo upload real (pede a URL
assinada, PUT direto no storage em `localhost:8333`, confirma) e publica. As Fotos aparecem em `images` (Capa no
cartão, Variações pelo `/img/**`); o `imageUrls` antigo continua até a T-032f, que tira a pasta pública e traz as
fotos para o `demo/`. Um produto que ficou Rascunho por uma semente interrompida no meio não aparece na busca: a
próxima execução cria outro (só o `--reset` limpa; "Seus rascunhos" chega na T-032d).

Todas vêm do [Unsplash](https://unsplash.com/license) ou do [Pexels](https://www.pexels.com/license/), com a licença de
cada site (uso livre, crédito não obrigatório, mas registrado). [`creditos.json`](creditos.json) traz, por arquivo,
o autor, a fonte, o link da foto e a licença. Foto nova: entra em `photos[]` do produto, na pasta e em `creditos.json`;
o teste de integridade cobra os três.

Todo produto precisa de ao menos uma foto em `photos[]`: sem Foto o Catalog não publica e a semente para com erro.

## Testes

```bash
cd demo
npm test                    # carregador + integridade do catalogo.json, das fotos e dos créditos (sem rede)
npm run test:integration    # ponta a ponta contra o compose: --reset, completa, repete (apaga os bancos!)
```

A integração também abre toda foto dos produtos pelo web: deixe `cd src/web && npm run dev` no ar (ou aponte
`WEB_URL`, padrão `http://localhost:5173`).

No Windows, rode a integração pelo Git Bash: no PowerShell, `bash` pode ser o do WSL, que não tem `node`.
