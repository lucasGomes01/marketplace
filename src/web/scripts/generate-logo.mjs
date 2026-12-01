// Gera as três versões com palavra do logo do Achado (T-031e):
//   src/brand/achado-claro.svg, achado-escuro.svg e achado-uma-cor.svg,
// e src/brand/logoSize.ts, com a largura e a altura (o viewBox) delas, que o componente Logo usa no <img>.
// O ícone reduzido (src/brand/achado-icone.svg) é desenhado à mão e não passa por aqui.
//
// Script de uso único: só roda de novo se o símbolo ou a palavra mudarem. As dependências vêm do `npx`
// e NÃO entram no package.json do site. Rode de dentro de src/web:
//
//   npx -y -p opentype.js@1.3.4 -p @fontsource/inter@5.2.8 node scripts/generate-logo.mjs
//
// O que ele faz:
// 1. Abre a Inter SemiBold (peso 600, arquivo .woff do pacote @fontsource/inter) com o opentype.js.
// 2. Converte "achado" em contornos (um <path>), com kerning da fonte e as letras um pouco mais juntas
//    (TRACKING abaixo, como no rascunho de .scratch/produto-real/logos.html).
// 3. Monta símbolo + palavra num único SVG por versão. O símbolo (etiqueta com a lupa no furo) é desenhado
//    à mão em SYMBOL_* abaixo, numa grade de 48 × 48, e entra igual nas três versões; só as cores mudam.
// Nenhum SVG gerado usa <text> nem fonte instalada (o teste src/brand/logo.test.ts confere, e também que o
// logoSize.ts bate com o viewBox dos SVGs).

import { existsSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// O `npx -p` instala os pacotes numa pasta temporária e põe o `node_modules/.bin` dela no PATH;
// é por ele que o script acha o opentype.js e a fonte sem que estejam no package.json.
function npxNodeModules() {
  for (const entry of process.env.PATH.split(delimiter)) {
    const nodeModules = dirname(entry)
    if (entry.endsWith('.bin') && existsSync(join(nodeModules, 'opentype.js'))) return nodeModules
  }
  throw new Error('opentype.js não encontrado. Rode com: npx -y -p opentype.js@1.3.4 -p @fontsource/inter@5.2.8 node scripts/generate-logo.mjs')
}

const nodeModules = npxNodeModules()
const opentype = createRequire(join(nodeModules, 'x.js'))('opentype.js')
const font = opentype.loadSync(join(nodeModules, '@fontsource/inter/files/inter-latin-600-normal.woff'))

const WORD = 'achado'
const FONT_SIZE = 37 // unidades da grade do símbolo (48); no rascunho: palavra 34 px ao lado de símbolo 44 px
const TRACKING = -0.035 // em; "letras um pouco mais juntas"
const GAP = 9 // entre o símbolo e a palavra
const MARGIN = 1
const HEIGHT = 48

const PETROL = '#0B5C6B'
const AMBER = '#F5A524'
const WHITE = '#FFFFFF'

// --- Símbolo desenhado à mão (grade 48 × 48, etiqueta deitada e depois inclinada 35°) ---
// Etiqueta: ponta à esquerda, cantos direitos arredondados, ponta levemente arredondada.
const SYMBOL_TAG = 'M14 13H40a3 3 0 0 1 3 3V32a3 3 0 0 1-3 3H14L6.2 25.3Q5.2 24 6.2 22.7Z'
// Furo da etiqueta = vidro da lupa (centro 19,24).
const SYMBOL_HOLE = 'M16 24a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z'
// Aro e cabo da lupa (traço de 3).
const SYMBOL_RIM = '<circle cx="19" cy="24" r="4.5"/>'
const SYMBOL_HANDLE = '<path d="M22.4 27.4L25.6 30.6"/>'
const SYMBOL_TILT = 'rotate(-35 24 24)'

function coloredSymbol(rimColor) {
  return [
    `<g transform="${SYMBOL_TILT}">`,
    `<path fill="${AMBER}" fill-rule="evenodd" d="${SYMBOL_TAG}${SYMBOL_HOLE}"/>`,
    `<g fill="none" stroke="${rimColor}" stroke-width="3" stroke-linecap="round">${SYMBOL_RIM}${SYMBOL_HANDLE}</g>`,
    '</g>',
  ].join('')
}

// Uma cor só: a etiqueta é recortada em volta da lupa (folga de 1,25) para o aro e o cabo não se fundirem nela.
function singleColorSymbol() {
  return [
    '<defs><mask id="achado-recorte-lupa" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">',
    '<rect width="48" height="48" fill="#fff"/>',
    `<g transform="${SYMBOL_TILT}" fill="#000" stroke="#000" stroke-width="5.5" stroke-linecap="round">${SYMBOL_RIM}${SYMBOL_HANDLE}</g>`,
    '</mask></defs>',
    // A máscara fica num <g> sem transform: no próprio <path> ela herdaria a inclinação e giraria duas vezes.
    `<g mask="url(#achado-recorte-lupa)"><path transform="${SYMBOL_TILT}" fill="currentColor" d="${SYMBOL_TAG}"/></g>`,
    `<g transform="${SYMBOL_TILT}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">${SYMBOL_RIM}${SYMBOL_HANDLE}</g>`,
  ].join('')
}

// --- Palavra em contornos ---
function wordOutline() {
  const scale = FONT_SIZE / font.unitsPerEm
  const glyphs = font.stringToGlyphs(WORD)
  const path = new opentype.Path()
  let x = 0
  glyphs.forEach((glyph, i) => {
    path.extend(glyph.getPath(x, 0, FONT_SIZE))
    x += glyph.advanceWidth * scale
    if (i < glyphs.length - 1) x += font.getKerningValue(glyph, glyphs[i + 1]) * scale + TRACKING * FONT_SIZE
  })
  return path
}

function translatedPathData(path, dx, dy) {
  const copy = new opentype.Path()
  for (const command of path.commands) {
    const moved = { ...command }
    for (const k of ['x', 'x1', 'x2']) if (k in moved) moved[k] += dx
    for (const k of ['y', 'y1', 'y2']) if (k in moved) moved[k] += dy
    copy.commands.push(moved)
  }
  return copy.toPathData(2)
}

const word = wordOutline()
const box = word.getBoundingBox() // y negativo = acima da linha de base
// Centraliza a palavra (da linha de base ao topo das hastes de "h" e "d") no meio do símbolo.
const wordDy = HEIGHT / 2 - box.y1 / 2
const wordDx = 48 + GAP - box.x1
const width = Math.ceil(wordDx + box.x2 + MARGIN)
const wordPathData = translatedPathData(word, wordDx, wordDy)

function svg({ title, extraRootAttributes = '', symbol, wordColor }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${HEIGHT}" width="${width}" height="${HEIGHT}"${extraRootAttributes} role="img" aria-label="Achado">`,
    `<title>${title}</title>`,
    symbol,
    `<path fill="${wordColor}" d="${wordPathData}"/>`,
    '</svg>',
    '',
  ].join('\n')
}

const brandDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'brand')
const outputs = {
  'achado-claro.svg': svg({ title: 'Achado', symbol: coloredSymbol(PETROL), wordColor: PETROL }),
  'achado-escuro.svg': svg({ title: 'Achado', symbol: coloredSymbol(PETROL), wordColor: WHITE }),
  // currentColor: inline, herda a cor do texto; como <img>, sai em petróleo (atributo color da raiz).
  'achado-uma-cor.svg': svg({
    title: 'Achado',
    extraRootAttributes: ` color="${PETROL}"`,
    symbol: singleColorSymbol(),
    wordColor: 'currentColor',
  }),
  'logoSize.ts': [
    '// Gerado por scripts/generate-logo.mjs: tamanho (viewBox) das versões com palavra do logo. Não edite à mão.',
    `export const LOGO_WIDTH = ${width}`,
    `export const LOGO_HEIGHT = ${HEIGHT}`,
    '',
  ].join('\n'),
}
for (const [file, content] of Object.entries(outputs)) {
  writeFileSync(join(brandDir, file), content)
  console.log(`gerado src/brand/${file} (${width} × ${HEIGHT})`)
}
