# T-031c — Ícones lucide no lugar dos ícones feitos à mão

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). Todo ícone do site vem de um conjunto só, com o mesmo
traço, e quem usa leitor de tela ouve o nome dos botões só de ícone e não ouve os ícones decorativos.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Todos os usos do componente de ícones feito à mão passam para `lucide-react`, e esse componente é removido.
- [ ] Todos os ícones têm o mesmo traço e o tamanho vem do lugar onde aparecem.
- [ ] Ícones decorativos ficam escondidos do leitor de tela; todo botão ou link só de ícone tem nome acessível.
- [ ] Os testes de página existentes continuam verdes (eles buscam por papel e nome).
- [ ] Se a T-031a já estiver feita, o botão de tema passa a usar os ícones sol/lua do lucide.

## Testes esperados
- Vitest, app inteiro: os botões só de ícone do cabeçalho (conta, carrinho) são encontrados pelo nome acessível.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Ícones novos para telas que ainda não existem (fase I).

## Notas / decisões tomadas durante a tarefa
- Dependência nova: `lucide-react`. É um conjunto só de ícones, importa só os usados e substitui os 17 ícones feitos à mão.
