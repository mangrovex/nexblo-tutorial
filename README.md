# Nexblo Tutorial

Tutorial práctico en español para aprender Hyperledger Fabric 2.5.16. Reproduce
una compra financiada entre comprador, vendedor, financiera, proveedor y expedidor.
La red, el contrato inteligente y la aplicación web se despliegan con Docker Compose.

Desde la raíz del repositorio, inicia el laboratorio y abre
[localhost:8180](http://localhost:8180/).

```bash
docker compose -f modernizacion/compose.yaml up --build --wait --wait-timeout 150
```

Empieza por la [guía del tutorial](modernizacion/README.md). La [guía de despliegue](modernizacion/docs/05-red-y-despliegue.md)
explica cómo ejecutar la demostración completa y las pruebas simuladas.

## Origen

Este tutorial tiene su germen en
[ZeroToBlockchain de rddill-IBM](https://github.com/rddill-IBM/ZeroToBlockchain).
Esta edición conserva el caso de compra financiada y disputas del capítulo 2
y lo adapta a Hyperledger Fabric 2.5.16 y Fabric Gateway.

Más información en la [página de Nexblo](https://mangrovex.github.io/nexblo/).
