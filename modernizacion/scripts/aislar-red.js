'use strict';

const fs = require('node:fs');
const path = require('node:path');

const red = process.argv[2];
const puertos = new Map([
  [7050, 27050], [7051, 27051], [7053, 27053], [7054, 27054],
  [8054, 28054], [9051, 29051], [9054, 29054],
  [9443, 29443], [9444, 29444], [9445, 29445],
  [17054, 37054], [18054, 38054], [19054, 39054],
  [5984, 25984], [7984, 27984]
]);

function adaptar(archivo, transformar) {
  const destino = path.join(red, archivo);
  fs.writeFileSync(destino, transformar(fs.readFileSync(destino, 'utf8')));
}

const imagenes = (texto) => texto
  .replaceAll('fabric-peer:latest', 'fabric-peer:2.5.16')
  .replaceAll('fabric-orderer:latest', 'fabric-orderer:2.5.16')
  .replaceAll('fabric-ca:latest', 'fabric-ca:1.5.17')
  .replaceAll('hyperledger/fabric-', 'ghcr.io/hyperledger/fabric-');

for (const archivo of [
  'compose/compose-test-net.yaml', 'compose/compose-ca.yaml',
  'compose/compose-couch.yaml', 'compose/docker/docker-compose-test-net.yaml'
]) {
  adaptar(archivo, (texto) => imagenes(texto)
    .replaceAll('fabric_test', 'z2b_tutorial_net')
    .replace(/container_name: (\S+)/g, 'container_name: z2b-tutorial-$1')
    .replace(/CORE_PEER_ID=(\S+)/g, 'CORE_PEER_ID=z2b-tutorial-$1')
    .replace(/^(\s*- )"?([0-9]+):([0-9]+)"?$/gm, (_, prefijo, host, interno) => {
      const puerto = puertos.get(Number(host));
      if (!puerto) throw new Error(`Puerto sin asignación: ${host}`);
      return `${prefijo}"127.0.0.1:${puerto}:${interno}"`;
    }));
}

for (const archivo of [
  'network.sh', 'organizations/fabric-ca/registerEnroll.sh', 'scripts/ccutils.sh',
  'scripts/configUpdate.sh', 'scripts/envVar.sh', 'scripts/orderer.sh', 'scripts/setAnchorPeer.sh'
]) {
  adaptar(archivo, (texto) => imagenes(texto)
    .replace('function networkDown() {', 'function networkDown() {\n  echo "Usa scripts/red.sh detener desde modernizacion." >&2\n  exit 1')
    .replace(/localhost-(7054|8054|9054)-/g, (_, puerto) => `localhost-${puertos.get(Number(puerto))}-`)
    .replace(/localhost:(\d+)/g, (original, puerto) =>
      puertos.has(Number(puerto)) ? `localhost:${puertos.get(Number(puerto))}` : original));
}
