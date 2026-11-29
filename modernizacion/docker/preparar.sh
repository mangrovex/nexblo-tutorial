#!/usr/bin/env bash
set -euo pipefail

if [[ -f /red/preparada ]]; then exit 0; fi
if [[ ! -d /red/crypto ]]; then
  cryptogen generate --config=/laboratorio/crypto-config.yaml --output=/red/crypto
fi
FABRIC_CFG_PATH=/laboratorio configtxgen -profile Historia -channelID historia -outputBlock /red/historia.block

paquete="$(mktemp -d)"
cd "$paquete"
printf '%s\n' '{"address":"chaincode:9999","dial_timeout":"10s","tls_required":false}' > connection.json
printf '%s\n' '{"type":"ccaas","label":"historia_1","path":""}' > metadata.json
tar --mtime=@0 --owner=0 --group=0 -cf - connection.json | gzip -n > code.tar.gz
tar --mtime=@0 --owner=0 --group=0 -cf - metadata.json code.tar.gz | gzip -n > /red/historia.tgz
peer lifecycle chaincode calculatepackageid /red/historia.tgz > /red/paquete.id
touch /red/preparada
