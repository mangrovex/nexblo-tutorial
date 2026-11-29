'use strict';

const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { roles, paraRol, cerrar } = require('./historia-gateway');

const web = path.join(__dirname, '../web');
const archivos = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/estilo.css', ['estilo.css', 'text/css; charset=utf-8']]
]);
const transacciones = new Map([
  ['solicitarProducto', 2], ['solicitarPago', 2], ['debitarCuenta', 2],
  ['solicitarEnvioDirecto', 1], ['ordenarArticulo', 2], ['solicitarEmbarque', 3],
  ['iniciarEmbarque', 1], ['entregar', 3], ['abrirDisputa', 3],
  ['resolverDisputa', 3], ['liquidarPago', 2]
]);

function json(res, estado, datos) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(datos));
}

async function cuerpo(req) {
  let longitud = 0;
  const partes = [];
  for await (const parte of req) {
    longitud += parte.length;
    if (longitud > 32768) throw new Error('la solicitud supera 32 KB');
    partes.push(parte);
  }
  return JSON.parse(Buffer.concat(partes).toString('utf8'));
}

const servidor = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && pathname === '/salud') {
      const { contrato } = await paraRol('administrador');
      await contrato.newProposal('verificarRed').endorse({ deadline: Date.now() + 5000 });
      return json(res, 200, { estado: 'disponible' });
    }
    const archivo = archivos.get(pathname);
    if (req.method === 'GET' && archivo) {
      const contenido = await readFile(path.join(web, archivo[0]));
      res.writeHead(200, { 'Content-Type': archivo[1], 'X-Content-Type-Options': 'nosniff' });
      res.end(contenido);
      return;
    }
    const ruta = pathname.match(/^\/api\/([a-z]+)\/ordenes(?:\/([A-Za-z0-9_-]+)(\/historial)?)?$/);
    if (!ruta || !roles.has(ruta[1])) return json(res, 404, { error: 'ruta desconocida' });
    const [, rol, id, historial] = ruta;
    const { contrato } = await paraRol(rol);
    let resultado;
    if (req.method === 'GET') {
      const funcion = historial ? 'historialOrden' : id ? 'leerOrden' : 'listarOrdenes';
      resultado = await contrato.evaluateTransaction(funcion, ...(id ? [id] : []));
    } else if (req.method === 'POST' && !id) {
      const { funcion, args } = await cuerpo(req);
      if (!transacciones.has(funcion) || !Array.isArray(args) ||
          args.length !== transacciones.get(funcion) || args.some(a => typeof a !== 'string')) {
        return json(res, 400, { error: 'transacción o argumentos inválidos' });
      }
      resultado = await contrato.submitTransaction(funcion, ...args);
    } else {
      return json(res, 405, { error: 'método no disponible' });
    }
    json(res, 200, JSON.parse(Buffer.from(resultado).toString('utf8')));
  } catch (error) {
    const detalle = Array.isArray(error.details) && error.details.find(d => d.message)?.message;
    if (!res.headersSent) json(res, 422, { error: detalle || error.message });
    else res.end();
  }
});

servidor.listen(8080, '0.0.0.0');
process.on('SIGTERM', () => servidor.close(() => cerrar().finally(() => process.exit(0))));
