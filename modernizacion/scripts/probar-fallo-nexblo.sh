#!/usr/bin/env bash
set -euo pipefail

CODIGO_INYECTADO=47

if [[ "${0##*/}" == peer-inyectado ]]; then
  if [[ -f "$NEXBLO_PRUEBA_DIR/primera-consulta" ]]; then
    activos="$(docker ps -q --filter label=com.docker.compose.project=nexblo-historia --filter label=com.docker.compose.service=aplicacion)"
    if [[ -z "$activos" ]]; then
      echo "El tutorial debe estar activo cuando se inyecta el fallo." >&2
      exit 1
    fi
    touch "$NEXBLO_PRUEBA_DIR/fallo-inyectado"
    echo "Fallo de consulta inyectado con el tutorial activo." >&2
    exit "$CODIGO_INYECTADO"
  fi
  touch "$NEXBLO_PRUEBA_DIR/primera-consulta"
  exec "$NEXBLO_PRUEBA_PEER_REAL" "$@"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/verificar-nexblo.sh"

fallar() {
  echo "$1" >&2
  exit 1
}

comprobar_detenido || fallar "El tutorial debe estar detenido antes de empezar."
antes="$(consultar)"
temporal="$(mktemp -d)"
trap 'rm -f -- "$temporal/peer-inyectado" "$temporal/primera-consulta" "$temporal/fallo-inyectado"; rmdir -- "$temporal"' EXIT
ln -s "$SCRIPT_DIR/probar-fallo-nexblo.sh" "$temporal/peer-inyectado"

codigo=0
NEXBLO_PRUEBA_DIR="$temporal" NEXBLO_PRUEBA_PEER_REAL="$PEER" \
  NEXBLO_PEER_CLI="$temporal/peer-inyectado" \
  bash "$SCRIPT_DIR/verificar-nexblo.sh" || codigo=$?

[[ -f "$temporal/fallo-inyectado" && "$codigo" == "$CODIGO_INYECTADO" ]] ||
  fallar "Se esperaba el fallo inyectado con código $CODIGO_INYECTADO y se obtuvo $codigo."
comprobar_detenido || fallar "Quedan contenedores del tutorial en ejecución o Docker no responde."
despues="$(consultar)"
[[ "$antes" == "$despues" ]] || fallar "Nexblo devolvió un evento distinto después del fallo."
echo "Prueba aprobada. Código $codigo, tutorial detenido y mismo evento de Nexblo."
