# T-031e — Logo do Achado: símbolo, palavra em contornos e página de prévia

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`; decisões em `.scratch/produto-real/issues/01`). O logo
do Achado fica pronto em quatro versões e numa página de prévia para o dono aprovar. **A tarefa termina com a
aprovação do dono.** Nada é aplicado ao site aqui: isso é a T-031f.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Símbolo desenhado à mão em SVG: etiqueta de preço com uma lupa no furo, partindo dos rascunhos em
      `.scratch/produto-real/logos.html`.
- [ ] A palavra "achado", em minúsculas, Inter SemiBold e com as letras um pouco mais juntas, é **convertida em
      contornos** por um script de uso único (`opentype.js` via `npx`, fora do `package.json`). O script fica documentado.
- [ ] Quatro versões: fundo claro, fundo escuro, uma cor só e ícone reduzido (só a etiqueta com o furo vazado,
      sem inclinação nem lupa, legível a 16 px).
- [ ] Cores: petróleo e âmbar da marca; nenhum SVG depende de fonte instalada.
- [ ] Uma página de prévia mostra as quatro versões em 16, 32 e 180 px, sobre fundo claro e escuro.
- [ ] O dono aprovou a prévia. Os ajustes pedidos estão registrados nas notas.

## Testes esperados
- Vitest: nenhum SVG do logo contém `<text>` nem referência a fonte (só contornos).
- Aprovação humana da prévia (não é automatizável).

## Fora de escopo
- Logo no cabeçalho, favicon, ícones do celular, manifest e troca do nome (T-031f).

## Notas / decisões tomadas durante a tarefa
- A inclinação de 35° e a lupa do rascunho não funcionam a 16 px; por isso existe a versão reduzida.
