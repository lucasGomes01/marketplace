#!/usr/bin/env bash
# Deixa a vitrine do compose com dados de demonstração (ver demo/README.md).
# Uso: demo/seed-demo.sh [--reset]
#   --reset  derruba UsersDb, CatalogDb, CartDb e OrdersDb (apaga carga do k6 e contas do E2E), reinicia os apps e o
#            gateway e espera eles voltarem. É o único acesso direto ao SQL; a semente fala só com o gateway.
# Sem --reset, completa o que faltar sem duplicar.
set -euo pipefail
cd "$(dirname "$0")"

reset=false
for arg in "$@"; do
  case "$arg" in
    --reset) reset=true ;;
    *) echo "opção desconhecida: $arg (uso: demo/seed-demo.sh [--reset])" >&2; exit 2 ;;
  esac
done

project="${COMPOSE_PROJECT_NAME:-marketplace}"
container() { # serviço do compose -> id do container (vazio se não existe)
  docker ps -aq --filter "label=com.docker.compose.project=$project" --filter "label=com.docker.compose.service=$1"
}
require_compose() {
  echo "$1. Suba o compose com os apps: docker compose --profile apps up -d --build" >&2
  exit 1
}

if $reset; then
  command -v docker >/dev/null || require_compose "docker não encontrado"
  sqlserver="$(container sqlserver)"
  [ -n "$sqlserver" ] || require_compose "container do sqlserver não encontrado"
  apps=()
  for service in users catalog cart orders gateway; do
    id="$(container "$service")"
    [ -n "$id" ] || require_compose "container do $service não encontrado"
    apps+=("$id")
  done

  echo "Reset: parando os apps e o gateway ..."
  docker stop "${apps[@]}" >/dev/null

  sql=""
  for db in UsersDb CatalogDb CartDb OrdersDb; do
    sql+="IF DB_ID('$db') IS NOT NULL BEGIN ALTER DATABASE [$db] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$db]; END; "
  done
  echo "Reset: derrubando UsersDb, CatalogDb, CartDb e OrdersDb ..."
  MSYS_NO_PATHCONV=1 docker exec "$sqlserver" sh -c \
    "/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P \"\$MSSQL_SA_PASSWORD\" -C -b -Q \"$sql\""

  echo "Reset: subindo os apps e o gateway (eles recriam os bancos) ..."
  docker start "${apps[@]}" >/dev/null
  export WAIT_SECONDS="${WAIT_SECONDS:-300}"
fi

node seed.mjs
