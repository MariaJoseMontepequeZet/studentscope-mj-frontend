#!/usr/bin/env bash
# Restaura un respaldo hecho con respaldo.sh. REEMPLAZA todos los datos actuales.
#
# Uso (desde la carpeta del docker-compose de la instalación):
#   ./restaurar.sh <archivo.sql.gz> [argumentos extra de docker compose]
#
# Pide escribir RESTAURAR para confirmar. Detiene la API mientras restaura y la
# vuelve a iniciar al final. Todo corre en una sola transacción: si algo falla,
# la base queda como estaba.
set -euo pipefail

archivo=${1:?Uso: ./restaurar.sh <archivo.sql.gz> [argumentos de docker compose]}
shift
[ -f "$archivo" ] || { echo "No existe el archivo $archivo" >&2; exit 1; }
gzip -t "$archivo" || { echo "El archivo está dañado" >&2; exit 1; }
gzip -dc "$archivo" | tail -n 5 | grep -q 'PostgreSQL database dump complete' \
  || { echo "El respaldo está incompleto" >&2; exit 1; }

echo "Vas a REEMPLAZAR todos los datos de esta instalación con $archivo."
read -r -p "Escribe RESTAURAR para continuar: " respuesta
[ "$respuesta" = "RESTAURAR" ] || { echo "Cancelado: no se cambió nada."; exit 1; }

docker compose "$@" stop api
trap 'docker compose "$@" start api >/dev/null' EXIT

gzip -dc "$archivo" | docker compose "$@" exec -T db sh -c \
  'psql -v ON_ERROR_STOP=1 --single-transaction -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >/dev/null

echo "Restauración terminada. Iniciando la API..."
