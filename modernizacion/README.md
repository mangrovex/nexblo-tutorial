# De cero a blockchain con Hyperledger Fabric 2.5.16

Este tutorial en español implementa la compra financiada y la resolución de
disputas del capítulo 2 de [ZeroToBlockchain](https://github.com/rddill-IBM/ZeroToBlockchain).
Docker Compose despliega las herramientas de Fabric, dos peers, un orderer Raft,
el chaincode y la aplicación web.

## Inicio rápido

Usa Docker Engine 26 o posterior y Docker Compose 2.35 o posterior. El primer
inicio descarga las imágenes y dependencias.

```bash
cd modernizacion
docker compose up --build --wait --wait-timeout 150
docker compose exec -T aplicacion node src/probar-historia.js
```

Abre [localhost:8180](http://localhost:8180/) y usa el selector de identidad
para seguir el [recorrido de la historia](docs/02-caso-de-negocio.md). La
demostración automatizada crea órdenes nuevas cada vez y comprueba la secuencia
de compra financiada, las disputas por faltante y por comprobante, el ajuste
de la liquidación, el historial y los eventos de Fabric.

`docker compose down` detiene el proyecto y conserva los pedidos y las
identidades de demostración en los volúmenes. La guía incluye una
[verificación opcional de coexistencia con una red Nexblo existente](docs/05-red-y-despliegue.md#comprobar-nexblo-en-un-solo-comando).

## Ruta del curso

1. [Conceptos y arquitectura](docs/01-conceptos.md)
2. [La compra financiada y la disputa](docs/02-caso-de-negocio.md)
3. [Preparar el entorno Docker](docs/03-entorno.md)
4. [Construir el contrato inteligente](docs/04-chaincode.md)
5. [Levantar la red y desplegar](docs/05-red-y-despliegue.md)
6. [Usar la aplicación con Fabric Gateway](docs/06-aplicacion-gateway.md)
7. [Identidades, permisos y datos privados](docs/07-identidades-y-seguridad.md)
8. [Eventos, operación y depuración](docs/08-eventos-y-operacion.md)
9. [Compatibilidad y salto a Fabric 3](docs/09-migrar-a-fabric-3.md)
