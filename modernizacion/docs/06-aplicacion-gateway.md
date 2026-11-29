# 6. Usar la aplicación con Fabric Gateway

Abre [localhost:8180](http://localhost:8180/) con el laboratorio en ejecución.
El selector carga la vista de comprador, vendedor, proveedor, expedidor,
financiera o administrador. Sigue los pasos del [caso de negocio](02-caso-de-negocio.md).

`aplicacion/src/historia-web.js` sirve la interfaz y traduce sus acciones en
propuestas de Gateway. Las lecturas evalúan el contrato. Las escrituras esperan
la confirmación de la transacción. Cada rol firma con un certificado distinto.

El vendedor ve el embarque y la financiación de la venta. El proveedor ve las
órdenes abiertas. El expedidor tiene acciones para iniciar el embarque y
confirmar la entrega. El comprador puede abrir una disputa desde el detalle de
la misma orden con la evidencia que ya se registró. La financiera ve el estado
del pago y puede resolver la disputa. El administrador puede revisar el historial.
