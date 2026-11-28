# 6. Aplicación con Fabric Gateway

El cliente de `aplicacion/src/cliente.js` conecta directamente al Gateway del
peer de Org1 en `localhost:27051`. Lee el certificado y la clave privada
creados en `fabric-samples/z2b-test-network` y
expone comandos sencillos.

```bash
cd aplicacion
npm ci
node src/cliente.js listarPedidos
node src/cliente.js leerPedido PED-001
node src/cliente.js crearPedido PED-002 comprador1 vendedor1 financiera1 '["café"]' 2500
```

En producción no busques claves con comodines en el sistema de archivos. Usa una
bóveda de secretos o HSM, valida entradas en la capa HTTP y no expongas errores
internos del peer al usuario final.
