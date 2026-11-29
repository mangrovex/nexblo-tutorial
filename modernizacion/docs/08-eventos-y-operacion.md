# 8. Eventos, operación y depuración

Cada transición confirmada emite un evento de chaincode y añade a la orden una
entrada con su rol, fecha e identificador de transacción. Gateway entrega los
eventos confirmados a los consumidores. La demostración espera `DisputaResuelta`
para la orden que acaba de conciliar.

```bash
docker compose ps -a
docker compose logs desplegar peer1 peer2 chaincode aplicacion
docker compose exec -T aplicacion node src/probar-historia.js
```

En la web, **Consultar historial** lee las versiones de la orden del ledger.
Puedes contrastar el débito, el embarque y la conciliación de la disputa. Las
vistas se actualizan cada tres segundos al consultar el estado vigente. Un
consumidor duradero puede guardar el bloque del último evento procesado para
reanudar la lectura.
