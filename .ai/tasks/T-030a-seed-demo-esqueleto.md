# T-030a — `seed-demo` de ponta a ponta com 2 Lojas (bala traçadora)

- **Serviço:** Infra
- **Depende de:** T-028
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-030 (spec completa em `T-030-dados-de-demo.md`). O comando `demo/seed-demo.sh [--reset]` funciona do
começo ao fim com um catálogo pequeno: zera os 4 bancos, espera a stack voltar e cria pela API 2 Lojas com ~6
produtos reais (sem fotos). Depois dela, a vitrine já não tem "Carga …" e as próximas fatias só aumentam o `demo/catalogo.json`.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Dado o compose no ar com dados de carga, quando rodo `demo/seed-demo.sh --reset`, então UsersDb, CatalogDb,
      CartDb e OrdersDb são derrubados (conexões abertas incluídas), os apps e o gateway reiniciam, o comando espera
      `/health/<serviço>` pelo gateway e a vitrine não tem nenhum produto "Carga …" nem conta `@load.test`.
- [ ] Quando a semente termina, existem 2 vendedores de demo cujo nome de conta é o nome da Loja, cada um com seus
      produtos (~6 no total) com marca, descrição, condição, preço e ficha.
- [ ] O carregador (puro, sem rede) transforma `demo/catalogo.json` — já com Departamento › Categoria e
      especificações tipadas por código de Atributo — no payload que o `POST /api/products` aceita hoje: Departamento →
      um dos 14 códigos atuais, especificação → par nome/valor com unidade ("8 GB"), "Outras especificações" preservadas.
- [ ] A semente fala só com o gateway; o único acesso direto ao SQL é o `DROP DATABASE` do reset.
- [ ] Rodar de novo sem `--reset` não duplica contas nem produtos, e completa uma execução que parou no meio
      (409 no cadastro → login; vendedor só ativado se o token não tem Seller; produto procurado por nome + `sellerId`).
- [ ] Gateway fora do ar → o comando termina com erro dizendo para subir o compose com `--profile apps`.
- [ ] O comando mostra o progresso (contas, produtos) e um resumo no fim.
- [ ] `demo/README.md` documenta o comando, as contas de demo (domínio `.test`) e a senha; `load/README.md` ganha a
      linha "depois de uma carga, `demo/seed-demo.sh --reset` volta a vitrine ao estado de demo".
- [ ] O `e2e/tests/checkout.spec.ts` continua passando depois do seed.

## Testes esperados
- Unit (`node:test`, sem dependência nova): carregador `catalogo.json` → plano/payloads de hoje.
- Integração (script próprio, precisa do compose no ar): `--reset` + seed, conferindo só por GETs no gateway
  (contagens, nenhum "Carga …"); rodar de novo e conferir que nada mudou.
- E2E: o checkout existente depois do seed.

## Fora de escopo
- Compradores e pedidos (T-030b), catálogo completo (T-030c), fotos (T-030d).

## Notas / decisões tomadas durante a tarefa
- Formato do `catalogo.json` e módulos (carregador, cliente da API, executor): ver "Decisões de implementação" da T-030.
  O formato já tem `buyers[]` e `orders[]` (vazios aqui) e o slug da Loja (guardado para a fase F).
- Prior art: `e2e/wait-for-stack.mjs`, `load/lib.js`, `load/run.sh`.
