# 4. Construir el contrato inteligente

El adaptador Fabric está en `chaincode/lib/pedido-contract.js`. Las reglas de
dominio puras están en `chaincode/lib/pedido.js`, de modo que puedan probarse sin
una red ni Docker.

Funciones públicas principales:

- `crearPedido(id, compradorId, vendedorId, financieraId, articulosJson, monto)`
- `comprar`, `solicitarProveedor`, `solicitarEnvio`, `iniciarEntrega`, `entregar`
- `solicitarPago`, `autorizarPago`, `pagar`
- `cancelar`, `abrirDisputa`, `resolverDisputa`
- `leerPedido`, `listarPedidos`, `historialPedido`

Pasa el detalle a `iniciarEntrega(id, detalle)` y el motivo a
`cancelar(id, motivo)` explícitamente. Fabric valida el número de argumentos
antes de invocar la función del contrato.
El historial devuelve primero la transacción más reciente.

Los nombres están en español para el aprendizaje. En una API pública conviene
acordar nombres estables y versionados, independientemente del idioma de la UI.

Ejecuta las pruebas:

```bash
cd chaincode
npm test
```
