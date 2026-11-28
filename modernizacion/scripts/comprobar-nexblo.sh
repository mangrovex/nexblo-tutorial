#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Verificación normal de Nexblo"
bash "$SCRIPT_DIR/verificar-nexblo.sh"

echo "Verificación de Nexblo ante un fallo de consulta"
bash "$SCRIPT_DIR/probar-fallo-nexblo.sh"

echo "Ambas verificaciones de Nexblo pasaron."
