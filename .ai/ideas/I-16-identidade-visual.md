# I-16 — Identidade visual "achado" e redesign da loja

Status: `idea` (ver `.ai/tasks/BACKLOG.md`). Visão do produto, ainda sem decisões técnicas.
Grande demais para uma spec só: planejar as fases com `/wayfinder` e refinar cada fase com
`/grill-with-docs` → `/to-spec` → `/to-tickets`.

## Identidade

* Logo: um símbolo de etiqueta de preço com uma lupa no furo, mais o nome "achado" em minúsculas, seminegrito, com as letras um pouco mais juntas. Feito à mão em SVG, em três versões: sobre fundo claro, sobre fundo escuro e de uma cor só.
* Cores:
   * Azul-petróleo `#0B5C6B` como cor da marca: botões, links e cabeçalho.
   * Âmbar `#F5A524` só para o símbolo, os selos de oferta e o "% OFF".
   * Base neutra: fundo `#F6F7F8`, cartões brancos e texto em grafite `#1B1F24`.
   * Verde (frete grátis, sucesso) e vermelho (erro) com uso funcional, sem enfeite.
* Tipografia: Inter Variable guardada no próprio projeto, sem depender de Google Fonts. Preços com números de largura fixa, para que "R$ 1.299,90" fique alinhado de um cartão para o outro. Título grande e firme, texto em 15–16 px.
* Kit de marca: favicon, ícone para iPhone, imagem de 1200×630 que aparece quando o link é compartilhado no WhatsApp ou LinkedIn, e `manifest` para o site poder ser "instalado".

## Sistema visual (as regras que deixam tudo coerente)

* Espaçamentos sempre múltiplos de 4 px e cantos de 6–8 px.
* Sombras quase invisíveis: a separação vem de borda fina e de fundo.
* Ícones de um conjunto só, todos com o mesmo traço (lucide). Hoje são 17 ícones feitos à mão, e faltam vários.
* Um único estilo de botão primário, de botão secundário e de campo de formulário. Foco visível pelo teclado em tudo.
* Tema escuro de verdade, com um botão para trocar. Hoje ele só segue a configuração do sistema.

## Tela por tela

* Cabeçalho: faixa em azul-petróleo com o logo, uma busca larga com sugestões enquanto você digita (produtos e categorias), "Entrar / Minha conta", favoritos e carrinho com contador. Embaixo, uma faixa branca com "Departamentos ▾" (menu grande com as subcategorias) e atalhos. No celular, um menu que desliza da lateral, com a busca fixa no topo.
* Página inicial:
   * Carrossel de 3 campanhas: foto real com texto e botão escritos na página, não dentro da imagem.
   * Faixa de confiança: "Frete grátis acima de R$ 99 · Compra garantida · Devolução em 7 dias".
   * Departamentos em blocos com foto do produto em fundo claro, sem letra gigante.
   * Carrosséis "Ofertas do dia" (com contagem regressiva discreta), "Mais vendidos" e "Vistos recentemente".
   * Uma faixa "Venda no Achado" para trazer vendedores.
* Cartão de produto:
   * Foto quadrada em fundo branco, com a segunda foto aparecendo quando o mouse passa por cima.
   * Nome em até 2 linhas, estrelas com o número de avaliações, preço "de" riscado e preço grande.
   * "10x de R$ 129,99 sem juros", "Frete grátis" em verde como texto, e um coração de favorito no canto.
* Página do produto:
   * Galeria com miniaturas e zoom ao passar o mouse.
   * Bloco de compra que acompanha a rolagem: preço, parcelas, estoque, quantidade e "Comprar agora" / "Adicionar ao carrinho".
   * Cartão do vendedor com o nome da loja e a reputação.
   * Ficha técnica em tabela agrupada (Tela, Bateria, Memória…), vinda das especificações dinâmicas.
   * Avaliações com gráfico de distribuição das estrelas, e "Você também pode gostar".
* Busca e categoria: filtros na lateral gerados pelas especificações (Marca, Armazenamento, Cor…, cada um com a contagem de produtos), etiquetas dos filtros ativos com um "x" para remover, e a ordenação no topo. No celular, os filtros abrem numa folha que sobe de baixo.
* Anúncio (vendedor):
   * Assistente em etapas com barra de progresso. Começa por "O que você vai vender?" e sugere a categoria a partir do título.
   * Fotos com arrastar e soltar, reordenação e barra de envio.
   * Formulário da ficha montado conforme a categoria.
   * Pré-visualização do cartão sempre visível ao lado.
* Carrinho e checkout: itens agrupados por vendedor, resumo fixo ao lado, CEP com endereço preenchido pelo ViaCEP, e etapas Endereço → Pagamento → Revisão.
* Detalhes de acabamento:
   * Esqueletos de carregamento em todas as telas (hoje só a vitrine tem).
   * Avisos rápidos como "Adicionado ao carrinho" e estados vazios com ilustração simples em traço.
   * 404 com busca.
   * Animações curtas de 150–200 ms, que respeitam quem pediu menos movimento no sistema.

## Pontos em aberto (para o `/wayfinder`)

Partes da visão dependem de backend que ainda não existe — cada uma é uma decisão a tomar antes da spec da fase:

* Avaliações e reputação do vendedor (relaciona com I-04).
* Favoritos e "Vistos recentemente" (no navegador ou no servidor?).
* Sugestões da busca enquanto digita, e contagem de produtos por filtro.
* Mais de uma foto por produto (relaciona com I-13).
* Parcelamento e frete grátis (de onde vêm as regras).
* Ofertas do dia, campanhas do carrossel e "Mais vendidos" (quem cadastra / como é calculado).
