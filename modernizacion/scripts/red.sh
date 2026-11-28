#!/usr/bin/env bash
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SAMPLES="$(cd "${FABRIC_SAMPLES_PATH:-$RAIZ/fabric-samples}" && pwd)"
RED="$SAMPLES/z2b-test-network"
OVERRIDE_ORG=""
VERBOSE=false
CANAL="${CANAL:-z2bchannel}"
CHAINCODE="${CHAINCODE:-z2b}"

export PATH="$SAMPLES/bin:$PATH"
export FABRIC_CFG_PATH="$SAMPLES/config"
export COMPOSE_PROJECT_NAME=z2b-tutorial
export COMPOSE_IGNORE_ORPHANS=true
export CONTAINER_CLI=docker CONTAINER_CLI_COMPOSE='docker compose'
export TEST_NETWORK_HOME="$RED"

if [[ ! -x "$SAMPLES/bin/peer" ]]; then
  echo "No se encontró test-network. Ejecuta ./scripts/instalar-fabric.sh" >&2
  exit 1
fi

preparar_red() {
  if [[ ! -f "$RED/.z2b-aislada" ]]; then
    mkdir "$RED"
    git -C "$SAMPLES" archive HEAD test-network |
      tar -x -C "$RED" --strip-components=1
    node "$RAIZ/scripts/aislar-red.js" "$RED"
    touch "$RED/.z2b-aislada"
  fi
}

canal_existe() (
  cd "$RED"
  source scripts/envVar.sh
  setGlobals 1 >&2
  peer channel list 2>/dev/null | grep -Fxq "$CANAL"
)

accion="${1:-ayuda}"
case "$accion" in
  iniciar)
    preparar_red
    (cd "$RED" && ./network.sh up -ca -s couchdb)
    (cd "$RED" && docker compose -f compose/compose-ca.yaml up -d)
    if ! canal_existe; then
      (cd "$RED" && scripts/createChannel.sh "$CANAL" 3 5 false 0)
    fi
    ;;
  desplegar)
    (cd "$RED" && ./network.sh deployCC -c "$CANAL" -ccn "$CHAINCODE" -ccp "$RAIZ/chaincode" -ccl javascript)
    ;;
  datos-demo)
    (
      cd "$RED"
      source scripts/envVar.sh
      setGlobals 1
      peer chaincode invoke -o localhost:27050 \
        --ordererTLSHostnameOverride orderer.example.com \
        --tls --cafile "$ORDERER_CA" --waitForEvent \
        -C "$CANAL" -n "$CHAINCODE" \
        --peerAddresses localhost:27051 \
        --tlsRootCertFiles "$PEER0_ORG1_CA" \
        --peerAddresses localhost:29051 \
        --tlsRootCertFiles "$PEER0_ORG2_CA" \
        -c '{"Args":["crearPedido","PED-001","comprador1","vendedor1","financiera1","[\"café\",\"cacao\"]","12500"]}'
    )
    ;;
  consultar)
    id="${2:-PED-001}"
    consulta="$(jq -cn --arg id "$id" '{Args:["leerPedido",$id]}')"
    (
      cd "$RED"
      source scripts/envVar.sh
      setGlobals 1
      peer chaincode query -C "$CANAL" -n "$CHAINCODE" \
        -c "$consulta"
    )
    ;;
  detener)
    [[ -f "$RED/.z2b-aislada" ]] || exit 0
    (
      cd "$RED"
      socket="${DOCKER_HOST:-/var/run/docker.sock}"
      DOCKER_SOCK="${socket#unix://}" docker compose -f compose/compose-test-net.yaml \
        -f compose/docker/docker-compose-test-net.yaml -f compose/compose-couch.yaml \
        -f compose/compose-ca.yaml stop
      ids="$(docker ps -q --filter network=z2b_tutorial_net --filter 'name=^/dev-z2b-tutorial-peer')"
      if [[ -n "$ids" ]]; then
        while IFS= read -r id; do docker stop "$id"; done <<< "$ids"
      fi
    )
    ;;
  *)
    echo "Uso: $0 {iniciar|desplegar|datos-demo|consultar [ID]|detener}" >&2
    exit 2
    ;;
esac
