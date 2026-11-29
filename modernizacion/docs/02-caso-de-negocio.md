# 2. La compra financiada y la disputa

La historia del capítulo 2 reúne a cinco partes que necesitan reconciliar sus
registros cuando una entrega no coincide con lo pedido. Para recorrerla, abre
la aplicación del laboratorio, crea una orden con las líneas sugeridas y
conserva la misma selección al cambiar de rol.

| Paso | Rol | Acción |
|---|---|---|
| 1 | Comprador | Solicita el producto con SKU, cantidad y precio por línea. |
| 2 | Vendedor | Solicita el pago e identifica la factura. |
| 3 | Financiera | Debita la cuenta de demostración y registra una referencia. |
| 4 | Vendedor | Solicita al proveedor el envío directo. |
| 5 | Proveedor | Marca un artículo como ordenado y solicita el embarque con la remisión y sus cantidades. |
| 6 | Expedidor | Inicia el embarque y registra las cantidades entregadas y el comprobante. |

Después de la entrega, la financiera puede liquidar el pago. Para reproducir el
faltante, embarca y entrega 8 de las 10 unidades de café. El comprador verá
**Abrir disputa** con el tipo y el motivo sugeridos. Al confirmar, el contrato
adjunta las referencias de la orden, la factura, la remisión y el comprobante.
También calcula por SKU la diferencia entre lo solicitado y lo entregado.

Cambia al rol **Financiera**, abre la misma orden y resuelve la disputa con un
ajuste de 500 centavos. La liquidación pasa de 5 300 a 4 800 centavos. En una
entrega íntegra también puedes plantear una disputa por el comprobante. El
historial conserva el débito, la evidencia y la resolución.

La orden conserva por separado el estado comercial, el del embarque y el
financiero. Los artículos tienen su propio estado y las tres cantidades.
La aplicación refresca las vistas cada tres segundos y la bitácora registra
qué rol confirmó cada transición. Los importes son de demostración.
