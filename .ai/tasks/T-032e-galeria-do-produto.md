# T-032e — Galeria na página do produto

- **Serviço:** Web
- **Depende de:** T-032a
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032. O comprador vê todas as Fotos do produto numa galeria: a Foto grande (`large`) e miniaturas (`thumb`)
para trocar, começando pela Capa. Tudo sai do `images` que a T-032a já devolve, sem mudança na API.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] A página do produto mostra a Capa em `large`, com texto alternativo a partir do nome do produto.
- [x] Com 2 ou mais Fotos, aparecem miniaturas `thumb`, que são botões com nome acessível ("Foto 2 de 4"). Clicar
      troca a Foto grande, e a miniatura ativa fica marcada (`aria-current`).
- [x] As miniaturas também respondem ao teclado (setas esquerda/direita).
- [x] Com uma só Foto, não há miniaturas. Sem Foto, fica o mesmo espaço reservado de hoje (ou o `imageUrls`, enquanto
      a T-032f não o remover).
- [x] As imagens têm `width`/`height` vindos de `images`, para a página não pular ao carregar.

## Testes esperados
- Web (Vitest + MSW): galeria com 1, 3 e 0 Fotos; troca por clique e por teclado; `aria-current`; texto alternativo.

## Fora de escopo
- Zoom com lupa ou tela cheia (fase I, se render bons prints).

## Notas / decisões tomadas durante a tarefa
- `components/ProductGallery.tsx` substitui a `Gallery` local da `ProductPage` (mesmas classes CSS). Sem `images`, o
  `imageUrls` entra no mesmo formato (com miniaturas, sem `width`/`height`) até a T-032f.
- Setas dão a volta nas pontas e levam o foco junto; o `alt` da Foto grande é o nome do produto.
- `ProductImage` ganhou `width`/`height` opcionais (o CSS continua mandando no tamanho; os atributos só dão a proporção).
- Testes em `pages/ProductGallery.test.tsx` (página inteira, MSW).
- Pode andar em paralelo com a T-032b, T-032c e T-032d.
