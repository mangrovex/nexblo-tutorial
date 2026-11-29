'use strict';

const { connect, signers } = require('@hyperledger/fabric-gateway');
const grpc = require('@grpc/grpc-js');
const { createPrivateKey } = require('node:crypto');
const { readdir, readFile } = require('node:fs/promises');
const path = require('node:path');

const roles = new Map([
  ['comprador', ['1', 'User1']],
  ['financiera', ['1', 'User2']],
  ['expedidor', ['1', 'User3']],
  ['vendedor', ['2', 'User1']],
  ['proveedor', ['2', 'User2']],
  ['administrador', ['1', 'Admin']]
]);
const conexiones = new Map();

async function unico(directorio) {
  const nombres = await readdir(directorio);
  if (nombres.length !== 1) throw new Error('identidad incompleta');
  return readFile(path.join(directorio, nombres[0]));
}

async function conectar(rol) {
  const [org, usuario] = roles.get(rol);
  const dominio = `org${org}.example.com`;
  const host = `peer0.${dominio}`;
  const raiz = `/red/crypto/peerOrganizations/${dominio}`;
  const msp = `${raiz}/users/${usuario}@${dominio}/msp`;
  const [certificado, clave, ca] = await Promise.all([
    unico(`${msp}/signcerts`), unico(`${msp}/keystore`),
    readFile(`${raiz}/peers/${host}/tls/ca.crt`)
  ]);
  const cliente = new grpc.Client(`${host}:7051`, grpc.credentials.createSsl(ca));
  const gateway = connect({
    client: cliente,
    identity: { mspId: `Org${org}MSP`, credentials: certificado },
    signer: signers.newPrivateKeySigner(createPrivateKey(clave)),
    evaluateOptions: () => ({ deadline: Date.now() + 5000 }),
    endorseOptions: () => ({ deadline: Date.now() + 15000 }),
    submitOptions: () => ({ deadline: Date.now() + 5000 }),
    commitStatusOptions: () => ({ deadline: Date.now() + 20000 })
  });
  const red = gateway.getNetwork('historia');
  return {
    red, contrato: red.getContract('historia'),
    cerrar() { gateway.close(); cliente.close(); }
  };
}

function paraRol(rol) {
  if (!roles.has(rol)) throw new Error('rol desconocido');
  if (!conexiones.has(rol)) {
    conexiones.set(rol, conectar(rol).catch(error => {
      conexiones.delete(rol);
      throw error;
    }));
  }
  return conexiones.get(rol);
}

async function cerrar() {
  for (const conexion of await Promise.allSettled(conexiones.values())) {
    if (conexion.status === 'fulfilled') conexion.value.cerrar();
  }
  conexiones.clear();
}

module.exports = { roles, paraRol, cerrar };
