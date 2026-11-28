# 8. Eventos, operación y depuración

Cada cambio emite `PedidoActualizado` con el identificador y el estado nuevo. Una
aplicación puede consumir eventos de chaincode mediante Gateway y guardar un
checkpoint para reanudar después de una caída.

Herramientas útiles en el laboratorio:

```bash
docker ps --format 'table {{.Names}}\t{{.Status}}'
docker logs z2b-tutorial-peer0.org1.example.com
./scripts/red.sh consultar PED-001
```

En producción mide latencia de endorsement y commit, altura de bloques, estado de
los orderers, uso de disco, fallos de entrega y expiración de certificados. Prueba
restauraciones y actualización de binarios en un entorno previo; una copia de los
contenedores no sustituye el respaldo de ledger, MSP y configuración del canal.
