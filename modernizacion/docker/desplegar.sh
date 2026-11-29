#!/usr/bin/env bash
set -euo pipefail

canal=historia
cc=historia
id="$(cat /red/paquete.id)"
tls=/red/crypto/ordererOrganizations/example.com/orderers/orderer.example.com/tls
orderer=(-o orderer.example.com:7050 --tls --cafile "$tls/ca.crt")
admin=(-o orderer.example.com:7053 --ca-file "$tls/ca.crt" --client-cert "$tls/server.crt" --client-key "$tls/server.key")

reintentar() {
  for ((intento=1; intento<=25; intento++)); do
    if "$@"; then return 0; fi
    if (( intento < 25 )); then sleep 2; fi
  done
  return 1
}

unir_orderer() {
  osnadmin channel list --channelID "$canal" "${admin[@]}" | grep -q '"status": "active"' ||
    osnadmin channel join --channelID "$canal" --config-block /red/historia.block "${admin[@]}"
}

identidad() {
  local org="org$1.example.com"
  export CORE_PEER_LOCALMSPID="Org${1}MSP"
  export CORE_PEER_ADDRESS="peer0.$org:7051"
  export CORE_PEER_MSPCONFIGPATH="/red/crypto/peerOrganizations/$org/users/Admin@$org/msp"
  export CORE_PEER_TLS_ENABLED=true
  export CORE_PEER_TLS_ROOTCERT_FILE="/red/crypto/peerOrganizations/$org/peers/peer0.$org/tls/ca.crt"
}

unir_peer() {
  local canales
  canales="$(peer channel list)" || return 1
  if grep -Fxq "$canal" <<< "$canales"; then return 0; fi
  peer channel join -b /red/historia.block
}

reintentar unir_orderer
identidad 1
reintentar peer channel fetch newest /tmp/historia-lista.block "${orderer[@]}" -c "$canal"
destinos=()
for org in 1 2; do
  identidad "$org"
  reintentar unir_peer
  if ! peer lifecycle chaincode queryinstalled | grep -Fq "$id"; then
    peer lifecycle chaincode install /red/historia.tgz
  fi
  destinos+=(--peerAddresses "$CORE_PEER_ADDRESS" --tlsRootCertFiles "$CORE_PEER_TLS_ROOTCERT_FILE")
done

if peer lifecycle chaincode querycommitted -C "$canal" -n "$cc" >/dev/null 2>&1; then exit 0; fi
for org in 1 2; do
  identidad "$org"
  peer lifecycle chaincode approveformyorg "${orderer[@]}" -C "$canal" -n "$cc" \
    --version 1 --sequence 1 --package-id "$id"
done
identidad 1
peer lifecycle chaincode commit "${orderer[@]}" "${destinos[@]}" -C "$canal" -n "$cc" --version 1 --sequence 1
