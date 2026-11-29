# T-030c — Catálogo completo de demo

- **Serviço:** Infra
- **Depende de:** T-030a
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-030. O `demo/catalogo.json` cresce para um catálogo que parece loja de verdade: 5–6 Lojas, ~80 produtos
reais em 8–10 Departamentos, com fichas consistentes e os selos da vitrine aparecendo. Pode andar em paralelo à T-030b.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Depois do seed, existem 5–6 Lojas e ~80 produtos em 8–10 Departamentos, e todo Departamento do menu tem produtos.
- [ ] As ~10 Categorias e seus 5–10 Atributos (tipo, unidade, opções) ficam fechados aqui, no formato da semente
      `catalog-seed/categories.json` da T-029; toda especificação de produto usa um Atributo da sua Categoria (ou do
      Departamento) e uma opção existente.
- [ ] Alguns produtos com frete grátis, alguns com preço "de" maior que o preço, ao menos um com estoque 0.
- [ ] Teste de integridade sobre o arquivo real: sku único, toda Loja citada existe, todo Departamento com produtos,
      especificações válidas contra os Atributos.
- [ ] A idempotência da T-030a continua valendo com o catálogo inteiro.

## Testes esperados
- Unit: integridade do `catalogo.json` (acima).
- Integração: contagens de Lojas/produtos/Departamentos pelo gateway.

## Fora de escopo
- Fotos (T-030d). Categorias de verdade na API (T-029): aqui só o arquivo de dados; o carregador ainda converte para os 14 códigos.

## Notas / decisões tomadas durante a tarefa
- Combinar a lista de Categorias com quem fizer a T-029 (lembrete do `issues/03`); se a T-029 já tiver a semente, usar a dela.
