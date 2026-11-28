# De cero a blockchain con Hyperledger Fabric 2.5 LTS

Esta es la edición moderna y en español del tutorial **ZeroToBlockchain**. Conserva
el caso de negocio de pedidos entre comprador, vendedor, proveedor, transportista
y financiera, pero reemplaza Hyperledger Composer y Fabric 1.0 por componentes
mantenidos de Hyperledger Fabric.

## Tecnologías

- Hyperledger Fabric 2.5 LTS (la última revisión `2.5.x` disponible).
- Ciclo de vida de chaincode 2.x.
- Fabric Gateway para aplicaciones cliente.
- Chaincode y cliente en JavaScript.
- Red local `test-network` de `fabric-samples`, con dos organizaciones y Raft.

> Fabric 3.1 es la rama más nueva, pero 2.5 continúa siendo la versión LTS. El
> código de este curso evita las APIs retiradas en Fabric 3 y deja documentado el
> salto posterior en [09-migrar-a-fabric-3.md](docs/09-migrar-a-fabric-3.md).

## Inicio rápido

Requisitos: Git, cURL, jq, Docker con Docker Compose, Node.js 22.12 o posterior y Bash.

```bash
cd modernizacion
./scripts/instalar-fabric.sh
./scripts/red.sh iniciar
./scripts/red.sh desplegar
./scripts/red.sh datos-demo
./scripts/red.sh consultar PED-001
```

El proyecto Docker `z2b-tutorial` puede convivir con Nexblo. Ejecuta
`./scripts/red.sh detener` cuando termines. El laboratorio conservará sus
pedidos para el siguiente inicio.

La guía de despliegue incluye [el comando único para verificar Nexblo en
condiciones normales y ante un fallo](docs/05-red-y-despliegue.md#comprobar-nexblo-en-un-solo-comando).

Para ejecutar las pruebas unitarias no hace falta levantar Docker:

```bash
cd chaincode
npm test
```

Para usar el cliente Gateway:

```bash
cd aplicacion
npm ci
node src/cliente.js listarPedidos
node src/cliente.js leerPedido PED-001
```

Desde la carpeta `modernizacion`, ejecuta `bash scripts/probar.sh` para
crear un pedido por Gateway, rechazar un pago fuera de secuencia, completar
el flujo hasta `PAGADO` y comprobar las nueve entradas de su historial.

## Ruta del curso

1. [Conceptos y arquitectura](docs/01-conceptos.md)
2. [El caso de negocio](docs/02-caso-de-negocio.md)
3. [Preparar el entorno](docs/03-entorno.md)
4. [Construir el contrato inteligente](docs/04-chaincode.md)
5. [Levantar la red y desplegar](docs/05-red-y-despliegue.md)
6. [Crear una aplicación con Gateway](docs/06-aplicacion-gateway.md)
7. [Identidades, permisos y datos privados](docs/07-identidades-y-seguridad.md)
8. [Eventos, operación y depuración](docs/08-eventos-y-operacion.md)
9. [Compatibilidad y salto a Fabric 3](docs/09-migrar-a-fabric-3.md)

## Qué cambia frente al tutorial original

| Antes | Ahora |
|---|---|
| Hyperledger Composer 0.16 | Chaincode con `fabric-contract-api` |
| Modelos `.cto` | Objetos JSON validados por el contrato |
| ACL de Composer | MSP, políticas de endorsement y atributos de identidad |
| Archivo `.bna` | Paquete de chaincode del lifecycle 2.x |
| Business Network Cards | Certificados X.509 y wallets/identidades MSP |
| `composer-client` / `fabric-client` | Fabric Gateway |
| REST generado por Composer | API propia que invoca Gateway |
| Node.js 8 | Node.js 22.12 o posterior para el cliente |

El [repositorio original de ZeroToBlockchain](https://github.com/rddill-IBM/ZeroToBlockchain)
conserva el material histórico de la serie.
