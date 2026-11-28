#!/usr/bin/env bash
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FABRIC_VERSION=2.5.16
CA_VERSION=1.5.17
SAMPLES_REF=119d3bc53fba2429a1178a47cc310c3566eb744c

cd "$RAIZ"
if [[ ! -d fabric-samples/.git ]]; then
  git clone https://github.com/hyperledger/fabric-samples.git
  git -C fabric-samples checkout --detach "$SAMPLES_REF"
elif [[ "$(git -C fabric-samples rev-parse HEAD)" != "$SAMPLES_REF" ]]; then
  echo "La copia existente de fabric-samples usa otra revisión. Comprueba su estado y selecciona $SAMPLES_REF antes de continuar." >&2
  exit 1
fi

echo "Descargando Fabric ${FABRIC_VERSION} y Fabric CA ${CA_VERSION}..."
instalador="$(mktemp)"
trap 'rm -f "$instalador"' EXIT
curl -fsSL https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh -o "$instalador"
bash "$instalador" --fabric-version "$FABRIC_VERSION" --ca-version "$CA_VERSION" binary
docker pull "ghcr.io/hyperledger/fabric-peer:$FABRIC_VERSION"
docker pull "ghcr.io/hyperledger/fabric-orderer:$FABRIC_VERSION"
docker pull "ghcr.io/hyperledger/fabric-ca:$CA_VERSION"
