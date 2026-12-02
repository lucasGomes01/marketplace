# CLAUDE.md

Antes de qualquer tarefa, leia `.ai/README.md` e siga o protocolo de trabalho descrito lá
(próxima tarefa em `.ai/tasks/BACKLOG.md`, TDD, atualizar `.ai/PROGRESS.md` ao terminar).

## Comandos
- Build .NET: `dotnet build`
- Testes .NET: `dotnet test` (os de integração precisam do Docker rodando)
- Testes Go: `cd src/services/Orders && go test ./...` — sem Go instalado (máquina do dono):
  unitários: `MSYS_NO_PATHCONV=1 docker run --rm -v "C:/marketplace/src/services/Orders:/src" -v gomodcache:/go/pkg/mod -w /src golang:1.26 sh -c "gofmt -l . && go vet ./... && go test -short -race ./..."`
  integração (testcontainers-go): adicione `-v //var/run/docker.sock:/var/run/docker.sock -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal -e TESTCONTAINERS_RYUK_DISABLED=true` e tire o `-short`.
  Kafka nos testes Go: use `confluentinc/confluent-local:7.5.0` (a única imagem que o módulo testcontainers-go v0.44 suporta).
- Web: `cd src/web && npm run dev` / `npm test` / `npm run lint` / `npm run build`
- E2E (Playwright, precisa do compose com `--profile apps` no ar): `cd e2e && npm ci && npx playwright install chromium && npm run wait-for-stack && npm test`
- Carga (k6 em Docker, compose no ar): `load/run.sh navegacao|compra|disputa|estresse` — ver `load/README.md`
- Observabilidade: Grafana em http://localhost:3000 (painel "Marketplace"). Painel gerado por `node observability/build-dashboard.mjs`.
  Docker Desktop com pouca memória: construa as imagens uma a uma (`docker compose --profile apps build <serviço>`).
- Infra: `docker compose up -d` · tudo: `docker compose --profile apps up -d --build`

## Limpeza do Docker
- Containers que **devem** existir: os 13 do compose (`marketplace-*`); `kafka-init` e `media-init` ficam `Exited (0)` — é normal
  (só criam os tópicos e o bucket `media` do SeaweedFS). O `.env` precisa das variáveis de Fotos do `.env.example`
  (`STORAGE_*`, `IMGPROXY_*`), senão o compose para com erro.
- Testes de integração criam containers temporários (Testcontainers). Se a execução é interrompida (Docker cai, Ctrl+C),
  sobram containers com nome aleatório. Limpar: `docker container prune -f --filter label=org.testcontainers=true`
  e depois `docker volume prune -f` (volumes anônimos sem container).
- Teste de carga travado: `docker stop k6-<cenário>`.

## Portas locais
Gateway 5000 · Users 5001 · Catalog 5002 · Cart 5003 · Orders 5004 · Web 5173 · Kafka 9092 (localhost) · Kafka UI 8080 · Grafana 3000 · Prometheus 9090 · OTLP 4317/4318 · SeaweedFS S3 8333 (PUT das Fotos direto do navegador) · imgproxy sem porta (só pelo gateway em `/img/**`)

## Branches e PRs (release em andamento: `release/achado`)
- O trabalho do mapa `.scratch/produto-real/` (fases A–I, tickets T-029 em diante) vai para a branch **`release/achado`**, não para a `main`.
- Cada ticket: branch `feat/T-XXX-<slug>` criada a partir de `release/achado`; o PR usa **base `release/achado`** (`gh pr create --base release/achado`).
- Só o dono abre o PR `release/achado` → `main`, quando a release estiver pronta.

## Agent skills

### Issue tracker

Work is tracked as local markdown in `.ai/tasks/` (`BACKLOG.md` + `T-XXX-*.md`), not GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Triage:` line in the ticket file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context, kept in `.ai/`: glossary in `.ai/context/product.md`, ADRs in `.ai/decisions/`. See `docs/agents/domain.md`.
