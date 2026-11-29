# T-030d — Fotos licenciadas e créditos

- **Serviço:** Infra + Web
- **Depende de:** T-030c
- **Status:** done
- **Triage:** ready-for-human

## Objetivo
Parte da T-030. Todo produto de demo tem 1–3 fotos reais, leves e com crédito, que abrem na vitrine. `ready-for-human`
porque baixar as fotos do Unsplash/Pexels é passo do humano (ou com aprovação dele, arquivo a arquivo); o agente
comprime, registra os créditos e liga as fotos aos produtos.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Cada produto tem 1–3 fotos WebP de ≈1200 px servidas pela pasta pública do web e gravadas em `imageUrls` como
      URL relativa (abre no `vite dev` e no `vite preview` do E2E).
- [x] Toda foto tem crédito em `demo/creditos.json` (autor, fonte, link, licença Unsplash/Pexels).
- [x] O total das fotos fica em ~10–15 MB.
- [x] Teste de integridade: toda foto citada existe e tem crédito, nenhuma foto sem uso, total dentro do orçamento.
- [x] Depois do seed, toda `imageUrl` dos produtos responde 200 com `image/webp` pelo web.

## Testes esperados
- Unit: integridade fotos × `catalogo.json` × `creditos.json`.
- Integração: toda `imageUrl` abre.

## Fora de escopo
- Upload pré-assinado e imgproxy (fase C): lá as fotos saem da pasta pública.

## Notas / decisões tomadas durante a tarefa
- Pasta das fotos até a fase C: `src/web/public/demo/fotos/` (decisão da T-030).
- 2026-11-29: 113 fotos aprovadas pelo dono (`.scratch/produto-real/fotos-propostas.json`); 108 baixadas (Unsplash) e
  comprimidas pelo imgproxy local (`rs:fit:1200:1200/q:92/f:webp`) → 11,9 MB. q:80 daria ~5 MB, se quiser mais leve.
- 2026-11-29 (revisão): as mesmas 5 fotos aprovadas do Pexels baixadas pelo CDN
  (`images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg`) e comprimidas igual às outras; `AWAITING_PHOTO` saiu do
  teste. Total 12,5 MB. Critério 1 fechado.
- ~~Pendente (critério 1 em aberto)~~: os 5 links de download do Pexels aprovados (`/photo/<id>/download/`) responderam
  404. Sem foto ficam `CBU-AF-MONDIAL4L`, `CBU-AF-WALITA3000`, `CBU-LQ-OSTERIZER` e `CBU-LQ-POWERMAX` (a
  `CBU-LQ-WALITA5000` ficou só com a foto do Unsplash). Trocar de link/foto pede aprovação do dono; o teste de
  integridade lista esses skus em `AWAITING_PHOTO` e falha quando um deles ganhar foto sem sair da lista.
- O Catalog recusava caminho relativo em `imageUrls` (só http/https). Para gravar a URL relativa que a T-030 decidiu,
  o domínio passa a aceitar também caminho do próprio site (`/pasta/arquivo`); `//host` e `/\host` continuam recusados.
  O formulário de anúncio do web segue pedindo https.
