# T-030d — Fotos licenciadas e créditos

- **Serviço:** Infra + Web
- **Depende de:** T-030c
- **Status:** todo
- **Triage:** ready-for-human

## Objetivo
Parte da T-030. Todo produto de demo tem 1–3 fotos reais, leves e com crédito, que abrem na vitrine. `ready-for-human`
porque baixar as fotos do Unsplash/Pexels é passo do humano (ou com aprovação dele, arquivo a arquivo); o agente
comprime, registra os créditos e liga as fotos aos produtos.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Cada produto tem 1–3 fotos WebP de ≈1200 px servidas pela pasta pública do web e gravadas em `imageUrls` como
      URL relativa (abre no `vite dev` e no `vite preview` do E2E).
- [ ] Toda foto tem crédito em `demo/creditos.json` (autor, fonte, link, licença Unsplash/Pexels).
- [ ] O total das fotos fica em ~10–15 MB.
- [ ] Teste de integridade: toda foto citada existe e tem crédito, nenhuma foto sem uso, total dentro do orçamento.
- [ ] Depois do seed, toda `imageUrl` dos produtos responde 200 com `image/webp` pelo web.

## Testes esperados
- Unit: integridade fotos × `catalogo.json` × `creditos.json`.
- Integração: toda `imageUrl` abre.

## Fora de escopo
- Upload pré-assinado e imgproxy (fase C): lá as fotos saem da pasta pública.

## Notas / decisões tomadas durante a tarefa
- Pasta das fotos até a fase C: `src/web/public/demo/fotos/` (decisão da T-030).
