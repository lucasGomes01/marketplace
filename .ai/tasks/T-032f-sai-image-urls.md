# T-032f — Sai o `imageUrls` (contract)

- **Serviço:** Catalog + Web + Infra
- **Depende de:** T-032b, T-032e
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032, fase *contract*: com todo cliente já usando `images`, o caminho antigo das imagens por URL digitada
some. A partir daqui, a única forma de um produto ter imagem é Foto enviada, e as fotos de demo deixam a pasta pública do site.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] O contrato do produto não tem mais `imageUrls` (criação e resposta); enviar o campo é ignorado ou recusado,
      como os outros campos desconhecidos da API.
- [ ] A migração derruba a coluna `ImageUrls`, **sem migrar dados** (o `seed-demo --reset` recria tudo).
- [ ] O formulário de anúncio não tem mais campo de URL de imagem; cartão e página do produto usam só `images`.
- [ ] A pasta pública de fotos de demo sai do web; as fotos WebP e os créditos ficam só no `demo/`, e o teste de
      integridade fotos × catálogo × créditos continua verde.
- [ ] O teste de integração do seed confere que toda Foto dos produtos abre pelo `/img/**` (200, imagem).
- [ ] `demo/README.md`, `load/README.md` e `context/architecture.md` sem menção a `imageUrls` nem à pasta pública.

## Testes esperados
- Integração: API do Catalog sem `imageUrls`; migração aplicada do zero e sobre um banco com a coluna antiga.
- Web (Vitest + MSW): formulário sem campo de URL; cartão e página só com `images`.
- Seed: teste de integração pelo `/img/**`.

## Fora de escopo
- Qualquer regra nova de Foto.

## Notas / decisões tomadas durante a tarefa
- A regra de domínio que aceitava caminho relativo em `imageUrls` (T-030d) sai junto.
