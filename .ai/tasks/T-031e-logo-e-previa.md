# T-031e — Logo do Achado: símbolo, palavra em contornos e página de prévia

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`; decisões em `.scratch/produto-real/issues/01`). O logo
do Achado fica pronto em quatro versões e numa página de prévia para o dono aprovar. **A tarefa termina com a
aprovação do dono.** Nada é aplicado ao site aqui: isso é a T-031f.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Símbolo desenhado à mão em SVG: etiqueta de preço com uma lupa no furo, partindo dos rascunhos em
      `.scratch/produto-real/logos.html`.
- [x] A palavra "achado", em minúsculas, Inter SemiBold e com as letras um pouco mais juntas, é **convertida em
      contornos** por um script de uso único (`opentype.js` via `npx`, fora do `package.json`). O script fica documentado.
- [x] Quatro versões: fundo claro, fundo escuro, uma cor só e ícone reduzido (só a etiqueta com o furo vazado,
      sem inclinação nem lupa, legível a 16 px).
- [x] Cores: petróleo e âmbar da marca; nenhum SVG depende de fonte instalada.
- [x] Uma página de prévia mostra as quatro versões em 16, 32 e 180 px, sobre fundo claro e escuro.
- [x] O dono aprovou a prévia. Os ajustes pedidos estão registrados nas notas.

## Testes esperados
- Vitest: nenhum SVG do logo contém `<text>` nem referência a fonte (só contornos).
- Aprovação humana da prévia (não é automatizável).

## Fora de escopo
- Logo no cabeçalho, favicon, ícones do celular, manifest e troca do nome (T-031f).

## Notas / decisões tomadas durante a tarefa
- A inclinação de 35° e a lupa do rascunho não funcionam a 16 px; por isso existe a versão reduzida.
- 2026-12-01 (implementação): arquivos em `src/web/src/brand/`: `achado-claro.svg`, `achado-escuro.svg`,
  `achado-uma-cor.svg` (símbolo + palavra, 181 × 48) e `achado-icone.svg` (16 × 16). Prévia:
  `src/web/src/brand/previa.html` (abre direto do disco, sem servidor). Teste: `src/web/src/brand/logo.test.ts`.
- Os três SVGs com palavra saem de `src/web/scripts/generate-logo.mjs` (documentado no cabeçalho). Rodar de `src/web`:
  `npx -y -p opentype.js@1.3.4 -p @fontsource/inter@5.2.8 node scripts/generate-logo.mjs`. A fonte é o `.woff` peso 600
  do `@fontsource/inter`; nada entra no `package.json`. Tracking −0,035 em, como no rascunho.
- O símbolo (etiqueta, furo, aro e cabo da lupa; grade 48, inclinação de 35°) está escrito à mão no próprio script,
  porque as três versões com palavra o repetem; o ícone reduzido é um SVG à mão na grade de 16 px (bordas retas em
  pixel inteiro).
- Cores: etiqueta âmbar; aro da lupa em petróleo nas duas versões coloridas; palavra petróleo (claro) ou branca
  (escuro). A versão de uma cor usa `currentColor` (padrão petróleo pelo atributo `color` da raiz), com a etiqueta
  recortada em volta da lupa por máscara para o aro e o cabo não se fundirem nela. Na prévia, ela aparece em branco
  no fundo escuro por um filtro CSS só da página.
- Para o dono avaliar: o ícone reduzido âmbar sobre branco tem pouco contraste (~1,9:1), embora a forma se leia a
  16 px; os ícones de app da T-031f podem pôr a etiqueta sobre um fundo. As versões com palavra a 16 px de altura
  ficam com a palavra pequena demais — nesse tamanho o uso previsto é o ícone reduzido.
- Aguardando a aprovação do dono (último critério); nenhum ajuste pedido ainda.
- 2026-12-01: o dono aprovou a prévia sem ajustes (incluindo o ícone âmbar de baixo contraste sobre branco e o uso do ícone reduzido a 16 px).
