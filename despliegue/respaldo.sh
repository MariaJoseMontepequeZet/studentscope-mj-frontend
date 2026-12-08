#!/usr/bin/env bash
# Respalda la base de datos de una instalación de StudentScope MJ.
#
# Uso (desde la carpeta del docker-compose de la instalación):
#   ./respaldo.sh <carpeta-destino> [argumentos extra de docker compose]
#
# Escribe <carpeta-destino>/AAAAMMDD-HHMMSS.sql.gz, solo legible por el dueño, y
# conserva los últimos RESPALDOS_A_CONSERVAR (7 por defecto). El archivo se escribe
# primero con otro nombre y solo se da por bueno si está completo.
set -euo pipefail

destino=${1:?Uso: ./respaldo.sh <carpeta-destino> [argumentos de docker compose]}
shift
conservar=${RESPALDOS_A_CONSERVAR:-7}
[[ $conservar =~ ^[1-9][0-9]*$ ]] || { echo "RESPALDOS_A_CONSERVAR debe ser un entero positivo" >&2; exit 1; }

umask 077
mkdir -p "$destino"
final="$destino/$(date -u +%Y%m%d-%H%M%S).sql.gz"
temporal="$final.incompleto"
trap 'rm -f -- "$temporal"' EXIT

# --clean e --if-exists permiten restaurar sobre una base que ya tiene tablas
docker compose "$@" exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' \
  | gzip -9 > "$temporal"

if ! gzip -t "$temporal" || ! gzip -dc "$temporal" | tail -n 5 | grep -q 'PostgreSQL database dump complete'; then
  echo "El respaldo quedó incompleto; no se guardó" >&2
  exit 1
fi

mv -- "$temporal" "$final"
trap - EXIT
echo "Respaldo guardado: $final ($(wc -c < "$final") bytes)"

ls -1t "$destino"/*.sql.gz | tail -n +$((conservar + 1)) | while read -r viejo; do
  rm -- "$viejo"
  echo "Respaldo antiguo borrado: $viejo"
done
