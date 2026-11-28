#!/usr/bin/env bash
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLIENTE="$RAIZ/aplicacion/src/cliente.js"
id="PRUEBA-$(node -p "require('node:crypto').randomUUID()")"

estado() {
  node -e '
    const pedido = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    require("node:assert/strict").equal(pedido.estado, process.argv[1]);
  ' "$1"
}

node "$CLIENTE" crearPedido "$id" comprador1 vendedor1 financiera1 '["café"]' 12500 | estado CREADO
if error="$(node "$CLIENTE" pagar "$id" 2>&1)"; then
  echo "Se aceptó un pago antes de la autorización" >&2
  exit 1
fi
[[ "$error" == *"transición no permitida"* ]] || { echo "$error" >&2; exit 1; }
node "$CLIENTE" comprar "$id" | estado COMPRADO
node "$CLIENTE" solicitarProveedor "$id" proveedor1 | estado SOLICITADO_PROVEEDOR
node "$CLIENTE" solicitarEnvio "$id" transportista1 | estado ENVIO_SOLICITADO
node "$CLIENTE" iniciarEntrega "$id" "En ruta" | estado EN_REPARTO
node "$CLIENTE" entregar "$id" | estado ENTREGADO
node "$CLIENTE" solicitarPago "$id" | estado PAGO_SOLICITADO
node "$CLIENTE" autorizarPago "$id" | estado PAGO_AUTORIZADO
node "$CLIENTE" pagar "$id" | estado PAGADO
node "$CLIENTE" leerPedido "$id" | estado PAGADO
node "$CLIENTE" historialPedido "$id" | node -e '
  const historia = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  require("node:assert/strict").deepEqual(historia.map(({valor}) => valor.estado), [
    "PAGADO", "PAGO_AUTORIZADO", "PAGO_SOLICITADO", "ENTREGADO",
    "EN_REPARTO", "ENVIO_SOLICITADO", "SOLICITADO_PROVEEDOR", "COMPRADO", "CREADO"
  ]);
'
echo "Recorrido completado para $id"
