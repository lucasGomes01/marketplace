// Gera as três versões com palavra do logo do Achado (T-031e):
//   src/brand/achado-claro.svg, achado-escuro.svg e achado-uma-cor.svg.
// O ícone reduzido (src/brand/achado-icone.svg) é desenhado à mão e não passa por aqui.
//
// Script de uso único: só roda de novo se o símbolo ou a palavra mudarem. As dependências vêm do `npx`
// e NÃO entram no package.json do site. Rode de dentro de src/web:
//
//   npx -y -p opentype.js@1.3.4 -p @fontsource/inter@5.2.8 node scripts/gerar-logo.mjs
//
// O que ele faz:
// 1. Abre a Inter SemiBold (peso 600, arquivo .woff do pacote @fontsource/inter) com o opentype.js.
// 2. Converte "achado" em contornos (um <path>), com kerning da fonte e as letras um pouco mais juntas
//    (TRACKING abaixo, como no rascunho de .scratch/produto-real/logos.html).
// 3. Monta símbolo + palavra num único SVG por versão. O símbolo (etiqueta com a lupa no furo) é desenhado
//    à mão em SIMBOLO_* abaixo, numa grade de 48 × 48, e entra igual nas três versões; só as cores mudam.
// Nenhum SVG gerado usa <text> nem fonte instalada (o teste src/brand/logo.test.ts confere).

import { existsSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// O `npx -p` instala os pacotes numa pasta temporária e põe o `node_modules/.bin` dela no PATH;
// é por ele que o script acha o opentype.js e a fonte sem que estejam no package.json.
function pastaDoNpx() {
  for (const entrada of process.env.PATH.split(delimiter)) {
    const nodeModules = dirname(entrada)
    if (entrada.endsWith('.bin') && existsSync(join(nodeModules, 'opentype.js'))) return nodeModules
  }
  throw new Error('opentype.js não encontrado. Rode com: npx -y -p opentype.js@1.3.4 -p @fontsource/inter@5.2.8 node scripts/gerar-logo.mjs')
}

const nodeModules = pastaDoNpx()
const opentype = createRequire(join(nodeModules, 'x.js'))('opentype.js')
const fonte = opentype.loadSync(join(nodeModules, '@fontsource/inter/files/inter-latin-600-normal.woff'))

const PALAVRA = 'achado'
const TAMANHO = 37 // unidades da grade do símbolo (48); no rascunho: palavra 34 px ao lado de símbolo 44 px
const TRACKING = -0.035 // em; "letras um pouco mais juntas"
const ESPACO = 9 // entre o símbolo e a palavra
const MARGEM = 1

const PETROLEO = '#0B5C6B'
const AMBAR = '#F5A524'
const BRANCO = '#FFFFFF'

// --- Símbolo desenhado à mão (grade 48 × 48, etiqueta deitada e depois inclinada 35°) ---
// Etiqueta: ponta à esquerda, cantos direitos arredondados, ponta levemente arredondada.
const ETIQUETA = 'M14 13H40a3 3 0 0 1 3 3V32a3 3 0 0 1-3 3H14L6.2 25.3Q5.2 24 6.2 22.7Z'
// Furo da etiqueta = vidro da lupa (centro 19,24).
const FURO = 'M16 24a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z'
// Aro e cabo da lupa (traço de 3).
const ARO = '<circle cx="19" cy="24" r="4.5"/>'
const CABO = '<path d="M22.4 27.4L25.6 30.6"/>'
const INCLINACAO = 'rotate(-35 24 24)'

function simboloColorido(corAro) {
  return [
    `<g transform="${INCLINACAO}">`,
    `<path fill="${AMBAR}" fill-rule="evenodd" d="${ETIQUETA}${FURO}"/>`,
    `<g fill="none" stroke="${corAro}" stroke-width="3" stroke-linecap="round">${ARO}${CABO}</g>`,
    '</g>',
  ].join('')
}

// Uma cor só: a etiqueta é recortada em volta da lupa (folga de 1,25) para o aro e o cabo não se fundirem nela.
function simboloUmaCor() {
  return [
    '<defs><mask id="achado-recorte-lupa" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">',
    '<rect width="48" height="48" fill="#fff"/>',
    `<g transform="${INCLINACAO}" fill="#000" stroke="#000" stroke-width="5.5" stroke-linecap="round">${ARO}${CABO}</g>`,
    '</mask></defs>',
    // A máscara fica num <g> sem transform: no próprio <path> ela herdaria a inclinação e giraria duas vezes.
    `<g mask="url(#achado-recorte-lupa)"><path transform="${INCLINACAO}" fill="currentColor" d="${ETIQUETA}"/></g>`,
    `<g transform="${INCLINACAO}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">${ARO}${CABO}</g>`,
  ].join('')
}

// --- Palavra em contornos ---
function palavraEmContornos() {
  const escala = TAMANHO / fonte.unitsPerEm
  const glifos = fonte.stringToGlyphs(PALAVRA)
  const caminho = new opentype.Path()
  let x = 0
  glifos.forEach((glifo, i) => {
    caminho.extend(glifo.getPath(x, 0, TAMANHO))
    x += glifo.advanceWidth * escala
    if (i < glifos.length - 1) x += fonte.getKerningValue(glifo, glifos[i + 1]) * escala + TRACKING * TAMANHO
  })
  return caminho
}

const palavra = palavraEmContornos()
const caixa = palavra.getBoundingBox() // y negativo = acima da linha de base
// Centraliza a palavra (da linha de base ao topo das hastes de "h" e "d") no meio do símbolo.
const dy = 24 - (caixa.y1 + 0) / 2
const dx = 48 + ESPACO - caixa.x1
const largura = Math.ceil(dx + caixa.x2 + MARGEM)
const dPalavra = palavraDeslocada(palavra, dx, dy)

function palavraDeslocada(caminho, deslX, deslY) {
  const copia = new opentype.Path()
  for (const c of caminho.commands) {
    const n = { ...c }
    for (const k of ['x', 'x1', 'x2']) if (k in n) n[k] += deslX
    for (const k of ['y', 'y1', 'y2']) if (k in n) n[k] += deslY
    copia.commands.push(n)
  }
  return copia.toPathData(2)
}

function svg({ titulo, extraRaiz = '', simbolo, corPalavra }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} 48" width="${largura}" height="48"${extraRaiz} role="img" aria-label="Achado">`,
    `<title>${titulo}</title>`,
    simbolo,
    `<path fill="${corPalavra}" d="${dPalavra}"/>`,
    '</svg>',
    '',
  ].join('\n')
}

const destino = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'brand')
const versoes = {
  'achado-claro.svg': svg({ titulo: 'Achado', simbolo: simboloColorido(PETROLEO), corPalavra: PETROLEO }),
  'achado-escuro.svg': svg({ titulo: 'Achado', simbolo: simboloColorido(PETROLEO), corPalavra: BRANCO }),
  // currentColor: inline, herda a cor do texto; como <img>, sai em petróleo (atributo color da raiz).
  'achado-uma-cor.svg': svg({ titulo: 'Achado', extraRaiz: ` color="${PETROLEO}"`, simbolo: simboloUmaCor(), corPalavra: 'currentColor' }),
}
for (const [arquivo, conteudo] of Object.entries(versoes)) {
  writeFileSync(join(destino, arquivo), conteudo)
  console.log(`gerado src/brand/${arquivo} (${largura} × 48)`)
}
