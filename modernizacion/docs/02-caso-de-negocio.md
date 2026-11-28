# 2. Caso de negocio

El activo central es `Pedido`. Registra participantes, artículos, monto, estado y
una bitácora inmutable de cambios. El flujo feliz es:

```text
CREADO -> COMPRADO -> SOLICITADO_PROVEEDOR -> ENVIO_SOLICITADO
       -> EN_REPARTO -> ENTREGADO -> PAGO_SOLICITADO -> PAGO_AUTORIZADO -> PAGADO
```

También se puede cancelar al inicio o abrir y
resolver una disputa después de la entrega. El contrato rechaza saltos de estado;
esto corrige un problema del código Composer original, donde varias condiciones
usaban asignación (`=`) en lugar de comparación.

Todas las fechas se obtienen del timestamp de la transacción de Fabric, no del
reloj local del contenedor, para que los endorsers produzcan el mismo resultado.
