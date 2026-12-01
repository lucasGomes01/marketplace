# T-031c — Ícones lucide no lugar dos ícones feitos à mão

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). Todo ícone do site vem de um conjunto só, com o mesmo
traço, e quem usa leitor de tela ouve o nome dos botões só de ícone e não ouve os ícones decorativos.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Todos os usos do componente de ícones feito à mão passam para `lucide-react`, e esse componente é removido.
- [x] Todos os ícones têm o mesmo traço e o tamanho vem do lugar onde aparecem.
- [x] Ícones decorativos ficam escondidos do leitor de tela; todo botão ou link só de ícone tem nome acessível.
- [x] Os testes de página existentes continuam verdes (eles buscam por papel e nome).
- [x] Se a T-031a já estiver feita, o botão de tema passa a usar os ícones sol/lua do lucide.

## Testes esperados
- Vitest, app inteiro: os botões só de ícone do cabeçalho (conta, carrinho) são encontrados pelo nome acessível.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Ícones novos para telas que ainda não existem (fase I).

## Notas / decisões tomadas durante a tarefa
- Dependência nova: `lucide-react`. É um conjunto só de ícones, importa só os usados e substitui os 17 ícones feitos à mão.
- `lucide-react` 1.85 (nomes com sufixo `Icon`, ex. `SearchIcon`, para não colidir com `Image` do DOM). Traço padrão
  do lucide (2) em todos, sem provider; o tamanho é passado em cada uso. `Filter` virou `FunnelIcon` no lucide 1.x.
- O lucide já põe `aria-hidden="true"` quando o ícone não tem `aria-label`/`title`, então todos ficam decorativos.
- O link da conta no cabeçalho ganhou `aria-label="Minha conta (<nome>)"`: no celular o nome some por CSS e o link
  ficava só com o ícone.
- Testes: `src/components/Icons.test.tsx` (app inteiro): nomes dos ícones do cabeçalho e dos botões só de ícone do
  formulário de anúncio; nenhum `svg` visível ao leitor de tela na vitrine, no produto e no formulário.
- Último critério (botão de tema da T-031a) pendente: a T-031a ainda não está na branch de integração.
- 2026-12-01: com o merge da T-031a na branch de integração, o botão de tema usa `SunIcon`/`MoonIcon` do lucide; último critério atendido.
