#!/usr/bin/env bash
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
: "${NEXBLO_MSP_DIR:?Indica el directorio MSP de una identidad lectora de Nexblo}"
: "${NEXBLO_TLS_CA:?Indica el archivo PEM de la CA TLS del peer de Nexblo}"
: "${NEXBLO_EVENTO_ID:?Indica el ID de un evento existente en Nexblo}"

SAMPLES="${FABRIC_SAMPLES_PATH:-$RAIZ/fabric-samples}"
PEER="${NEXBLO_PEER_CLI:-$SAMPLES/bin/peer}"
if [[ ! -x "$PEER" || ! -d "$NEXBLO_MSP_DIR" || ! -r "$NEXBLO_TLS_CA" ]]; then
  echo "Comprueba la instalación de Fabric y las rutas del MSP y de la CA TLS." >&2
  exit 1
fi

consulta="$(jq -cn --arg id "$NEXBLO_EVENTO_ID" '{Args:["GetEvent",$id]}')"

consultar() (
  export FABRIC_CFG_PATH="$SAMPLES/config"
  export CORE_PEER_LOCALMSPID="${NEXBLO_MSP_ID:-Org1MSP}"
  export CORE_PEER_ADDRESS="${NEXBLO_PEER:-localhost:7051}"
  export CORE_PEER_MSPCONFIGPATH="$NEXBLO_MSP_DIR"
  export CORE_PEER_TLS_ENABLED=true
  export CORE_PEER_TLS_ROOTCERT_FILE="$NEXBLO_TLS_CA"
  respuesta="$("$PEER" chaincode query -C "${NEXBLO_CANAL:-nexblo}" \
    -n "${NEXBLO_CHAINCODE:-nexblo}" -c "$consulta")" || exit "$?"
  jq -eSc --arg id "$NEXBLO_EVENTO_ID" 'objects | select(.eventId == $id)' <<< "$respuesta"
)

comprobar_detenido() {
  local servicios chaincodes
  servicios="$(docker ps -q --filter label=com.docker.compose.project=z2b-tutorial)" || return 1
  chaincodes="$(docker ps -q --filter network=z2b_tutorial_net)" || return 1
  [[ -z "$servicios" && -z "$chaincodes" ]]
}

limpiar() {
  local resultado=$?
  trap - EXIT
  if ! "$RAIZ/scripts/red.sh" detener || ! comprobar_detenido; then
    echo "No se pudo confirmar la detención del tutorial." >&2
    exit 1
  fi
  exit "$resultado"
}

verificar_ciclo() {
  local antes durante despues
  if ! comprobar_detenido; then
    echo "Comprueba que Docker responde y que el tutorial está detenido antes de ejecutar la prueba." >&2
    exit 1
  fi

  echo "Consultando Nexblo antes de iniciar el tutorial…" >&2
  antes="$(consultar)"
  trap limpiar EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM

  "$RAIZ/scripts/red.sh" iniciar >&2
  echo "Consultando Nexblo con el tutorial activo…" >&2
  durante="$(consultar)"
  "$RAIZ/scripts/red.sh" detener >&2
  comprobar_detenido
  trap - EXIT INT TERM

  echo "Consultando Nexblo después de detener el tutorial…" >&2
  despues="$(consultar)"
  if [[ "$antes" != "$durante" || "$antes" != "$despues" ]]; then
    echo "La respuesta de Nexblo cambió durante el ciclo del tutorial." >&2
    exit 1
  fi
  echo "Nexblo devolvió el mismo evento antes, durante y después del ciclo."
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  verificar_ciclo
fi
