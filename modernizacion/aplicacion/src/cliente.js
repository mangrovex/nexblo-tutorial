'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const grpc = require('@grpc/grpc-js');
const { connect, hash, signers } = require('@hyperledger/fabric-gateway');

const raiz = path.resolve(__dirname, '../..');
const samples = process.env.FABRIC_SAMPLES_PATH || path.join(raiz, 'fabric-samples');
const cryptoPath = path.join(samples, 'z2b-test-network/organizations/peerOrganizations/org1.example.com');

async function primerArchivo(directorio) {
  const archivos = await fs.readdir(directorio);
  if (!archivos.length) throw new Error(`no hay archivos en ${directorio}`);
  return path.join(directorio, archivos[0]);
}

async function main() {
  const [funcion = 'listarPedidos', ...args] = process.argv.slice(2);
  const tlsRootCert = await fs.readFile(path.join(cryptoPath, 'tlsca/tlsca.org1.example.com-cert.pem'));
  const credencial = await fs.readFile(path.join(cryptoPath, 'users/User1@org1.example.com/msp/signcerts/cert.pem'));
  const clavePath = await primerArchivo(path.join(cryptoPath, 'users/User1@org1.example.com/msp/keystore'));
  const clavePrivada = crypto.createPrivateKey(await fs.readFile(clavePath));
  const firmante = signers.newPrivateKeySigner(clavePrivada);

  const clienteGrpc = new grpc.Client('localhost:27051', grpc.credentials.createSsl(tlsRootCert), {
    'grpc.ssl_target_name_override': 'peer0.org1.example.com'
  });
  const gateway = connect({ client: clienteGrpc, identity: { mspId: 'Org1MSP', credentials: credencial }, signer: firmante, hash: hash.sha256 });
  try {
    const contrato = gateway.getNetwork(process.env.CANAL || 'z2bchannel').getContract(process.env.CHAINCODE || 'z2b');
    const soloLectura = new Set(['leerPedido', 'listarPedidos', 'historialPedido']);
    const resultado = soloLectura.has(funcion)
      ? await contrato.evaluateTransaction(funcion, ...args)
      : await contrato.submitTransaction(funcion, ...args);
    process.stdout.write(`${Buffer.from(resultado).toString('utf8')}\n`);
  } finally {
    gateway.close();
    clienteGrpc.close();
  }
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  for (const detalle of error.details || []) {
    console.error(`  ${detalle.address || detalle.mspId || 'Gateway'}: ${detalle.message}`);
  }
  process.exitCode = 1;
});
