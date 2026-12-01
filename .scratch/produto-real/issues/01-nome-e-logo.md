# 01 — Nome e logo

Type: grilling
Status: resolved
Blocked by: —

## Pergunta
Qual nome (achado, praça, mascate ou outro) e qual direção de logo? Ver `../logos.html`.

## A decidir
- Nome final; conferir domínio `.com.br` e busca de marca no INPI (gratuita).
- Manter as cores da I-16 (azul-petróleo `#0B5C6B` + âmbar `#F5A524`)?
- Quem desenha a versão final do símbolo (à mão em SVG, como diz a I-16).

## Answer
Resolvido em 2026-11-28 (grilling com o dono).

- **Nome: Achado.** "Achado" no meio de frase ("Venda no Achado"), "achado" em minúsculas no logo.
- **Só portfólio, nunca vai ser publicado de verdade**: domínio e INPI não bloqueiam nem precisam ser conferidos.
  (Registro: `achado.com.br`, `praca.com.br` e `mascate.com.br` já têm dono; não muda nada.)
- **Cores da I-16 mantidas**: azul-petróleo `#0B5C6B` (marca), âmbar `#F5A524` (só símbolo e selos de oferta),
  neutros `#F6F7F8` / branco / `#1B1F24`. Contraste conferido ao virar tokens na fase B; âmbar nunca é texto sobre branco.
- **Símbolo: etiqueta de preço com lupa no furo**, como no rascunho, corrigido para tamanhos pequenos: a inclinação
  de 35° e a lupa não funcionam a 16 px, então existe uma **versão reduzida** (só a etiqueta com o furo vazado)
  para favicon e ícone de app.
- **Quem desenha**: o agente, à mão em SVG, na fase B — quatro versões: fundo claro, fundo escuro, uma cor só e
  ícone reduzido. O dono aprova vendo o resultado renderizado.
- **Alcance do nome: só a marca.** "Achado" aparece onde o usuário vê (site, títulos de página, e-mails, prints do
  README; sem imagem de compartilhamento, ver fase B abaixo). "Marketplace" continua o nome de engenharia: repositório, namespaces .NET,
  containers `marketplace-*`, painel do Grafana, serviços. O README apresenta "Achado, um marketplace feito com…".

## Fase B (grilling de 2026-12-01)
Detalhamento da fase B do mapa com o dono; virou **T-031** (T-031a fundação + T-031b marca).

- **Sem imagem de compartilhamento** (1200×630, `og:*`): o projeto não é publicado, então nenhum link chega ao
  WhatsApp/LinkedIn. Capa do README, se precisar, vem na fase I com os prints.
- Palavra "achado" do logo: Inter SemiBold convertida em contornos por script de uso único (`opentype.js` via `npx`);
  o símbolo continua desenhado à mão. Aprovação numa página de prévia (4 versões em 16/32/180 px) antes de aplicar.
- Kit: favicon SVG + `.ico`, ícone de iPhone 180 px e `manifest` (192/512), PNGs gerados por script com o Playwright.
