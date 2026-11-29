# 5. Red y despliegue

Desde `modernizacion`, levanta el laboratorio y ejecuta la historia.

```bash
docker compose up --build --wait --wait-timeout 150
docker compose exec -T aplicacion node src/probar-historia.js
```

El proyecto `nexblo-historia` tiene su propia red y volúmenes. Publica solo la
aplicación web en [localhost:8180](http://localhost:8180/). Puedes cambiar ese
puerto con `NEXBLO_HISTORIA_PUERTO`. Los peers y el orderer se comunican
dentro de la red de Compose, y el chaincode corre como servicio independiente
sin montar el socket de Docker.

El servicio `preparar` genera certificados y el bloque del canal, y
`desplegar` une los nodos, instala el paquete, aprueba y confirma la definición
del chaincode `historia` en el canal `historia`. Ambos deben aparecer como
`Exited (0)` en `docker compose ps -a`. Los demás servicios permanecen activos.
El arranque espera a que el Gateway pueda obtener el endorsement de ambos peers.

`docker compose down` detiene el proyecto y conserva los volúmenes. Puedes
reanudarlo con `docker compose up --wait --wait-timeout 150` y volver a consultar
tus órdenes.

## Comprobar Nexblo en un solo comando

Esta comprobación opcional consulta otra red de Nexblo, fuera del laboratorio.
Usa Bash, jq y los binarios de Fabric en el host para alcanzar el peer externo.
Si ya los tienes en una carpeta Fabric Samples, pasa su ruta mediante
`FABRIC_SAMPLES_PATH`. El laboratorio de la historia funciona con Docker
sin esa instalación.

Con Nexblo activo y el tutorial detenido, ejecuta el siguiente comando desde
`modernizacion`.

```bash
NEXBLO_MSP_DIR=/ruta/externa/identidad-lectora/msp \
NEXBLO_TLS_CA=/ruta/externa/ca-tls-del-peer.pem \
NEXBLO_EVENTO_ID=uuid-de-un-evento-existente \
FABRIC_SAMPLES_PATH=/ruta/externa/fabric-samples \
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
request y en cada push a `main`. Para repetir el mismo paso localmente, usa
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
