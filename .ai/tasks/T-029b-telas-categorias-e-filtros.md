# T-029b — Telas: categorias, filtros com contagem e ficha técnica

- **Serviço:** Web
- **Depende de:** T-029
- **Status:** todo
- **Triage:** needs-triage

## Objetivo
Levar para a vitrine a árvore de categorias, os filtros com contagem e a ficha técnica agrupada, e fazer o formulário
atual de anúncio pedir os atributos da Categoria escolhida.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] O menu de departamentos vem de `GET /categories` (não mais da lista fixa do front) e leva a Departamento e Categoria.
- [ ] Numa Categoria, os filtros mostram as facetas com contagem; marcar opções atualiza a URL (`attr.<code>=a,b`)
      e a lista; voltar no navegador restaura os filtros. Num Departamento, só Marca, preço e condição.
- [ ] A página do produto mostra o caminho Departamento › Categoria e a ficha agrupada, com "Outras especificações" no fim.
- [ ] No anúncio, escolher a Categoria monta os campos pelo esquema (`Option` → seleção, `Options` → várias,
      `Boolean` → caixa, `Number` com unidade); trocar a Categoria limpa os valores que a nova não tem; erros de
      validação do 400 aparecem no campo certo.

## Testes esperados
- Unit (Vitest + Testing Library + MSW): filtros ↔ URL, formulário dinâmico, troca de Categoria.
- E2E: o caminho feliz existente continua passando.

## Fora de escopo
- Anúncio em etapas e Meus anúncios (fase E); redesign visual (fase I).

## Notas / decisões tomadas durante a tarefa
- ...
