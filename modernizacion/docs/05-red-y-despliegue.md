# 5. Red y despliegue

`scripts/red.sh` encapsula el laboratorio, pero deja visibles los comandos que
interesa aprender.

```bash
./scripts/red.sh iniciar     # createChannel con CA y CouchDB
./scripts/red.sh desplegar   # package/install/approve/commit del lifecycle 2.x
./scripts/red.sh datos-demo  # invoca crearPedido mediante peer CLI
./scripts/red.sh consultar PED-001
```

La creación del pedido de ejemplo espera confirmación de ambos peers antes de
permitir la consulta. Ejecútala una vez por red, ya que usa el ID fijo
`PED-001`. Para repetir el flujo con IDs nuevos, usa `bash scripts/probar.sh`
después de instalar las dependencias del cliente.

El tutorial usa el proyecto Compose `z2b-tutorial`, la red
`z2b_tutorial_net` y una copia local de los ejemplos en
`fabric-samples/z2b-test-network`. Los certificados, volúmenes y contenedores
de chaincode pertenecen a ese laboratorio. Puede convivir con Nexblo en el
mismo Docker.

El Gateway se publica en `localhost:27051`, el segundo peer en
`localhost:29051` y el orderer en `localhost:27050`. Los puertos se publican
solo en la interfaz local.

Ejecuta `./scripts/red.sh detener` para parar los servicios y chaincodes
del tutorial conservando los datos. Puedes reanudarlo con
`./scripts/red.sh iniciar` y volver a consultar tus pedidos. Usa estos
comandos para gestionar el laboratorio. El `network.sh down` de los
ejemplos oficiales incluye limpieza global de contenedores de chaincode.

El canal se llama `z2bchannel` y el chaincode `z2b`. Puedes cambiarlos con
`CANAL` y `CHAINCODE`. El chaincode usa política de endorsement de mayoría de
forma predeterminada en `test-network`; para un consorcio real debes declarar una
política que refleje qué organizaciones deben aprobar cada operación.

## Comprobar Nexblo en un solo comando

Con Nexblo activo y el tutorial detenido, ejecuta el siguiente comando desde
`modernizacion`.

```bash
NEXBLO_MSP_DIR=/ruta/externa/identidad-lectora/msp \
NEXBLO_TLS_CA=/ruta/externa/ca-tls-del-peer.pem \
NEXBLO_EVENTO_ID=uuid-de-un-evento-existente \
bash scripts/comprobar-nexblo.sh
```

Usa una identidad con permiso de lectura en el canal de Nexblo y el ID de un
evento registrado. Mantén el directorio MSP, que contiene la clave privada,
y el PEM de la CA TLS fuera del repositorio. El comando recibe sus rutas
mediante variables de entorno y compara las respuestas en memoria.

Puedes indicar `NEXBLO_PEER`, `NEXBLO_MSP_ID`, `NEXBLO_CANAL` y
`NEXBLO_CHAINCODE`. Sus valores predeterminados son `localhost:7051`,
`Org1MSP`, `nexblo` y `nexblo`, respectivamente.

El comando ejecuta dos ciclos del tutorial en orden.

1. **Verificación normal.** Ejecuta la consulta de solo lectura `GetEvent`
   antes de iniciar el tutorial, con la red activa y tras detenerla. Valida el
   ID y compara el JSON de las tres respuestas con las claves ordenadas.
2. **Prueba de fallo.** Inyecta localmente el código `47` en la consulta con
   el tutorial activo. Comprueba que el verificador conserve ese código, que
   la red aislada se detenga y que una consulta real posterior a Nexblo
   devuelva el mismo evento que la inicial.

El comando devuelve `0` cuando ambas comprobaciones pasan y deja el tutorial
detenido. Si alguna falla, devuelve un código distinto de cero. La prueba de
fallo comienza después de que apruebe la verificación normal.

### Ejecutar las tres pruebas localmente y en CI

GitHub Actions ejecuta las tres pruebas al abrir, actualizar o reabrir un pull
request y en cada push a `master`. Para repetir el mismo paso localmente, usa
Node.js 22 y Bash desde la raíz del repositorio.

```bash
node --test modernizacion/scripts/test/comprobar-nexblo.test.js
```

Las pruebas usan etapas simuladas. Se ejecutan sin instalar dependencias y
sin Docker, una red de Nexblo ni credenciales. Si falla la verificación
normal, el comando conserva su código
de error y omite la segunda etapa. Si ambas pasan, la prueba de fallo se
ejecuta después de la verificación normal y el comando termina con código `0`.
Si solo falla la segunda etapa, el comando devuelve el código de error de esa
etapa.
