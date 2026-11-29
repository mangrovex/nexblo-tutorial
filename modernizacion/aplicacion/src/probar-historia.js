'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { paraRol, cerrar } = require('./historia-gateway');

const base = 'http://127.0.0.1:8080/api';
const lineas = [{ sku: 'CAFE', cantidad: 10, precioCentavos: 250 }, { sku: 'CACAO', cantidad: 4, precioCentavos: 700 }];
const envioCompleto = [{ sku: 'CAFE', cantidad: 10 }, { sku: 'CACAO', cantidad: 4 }];

async function http(ruta, opciones) {
  const r = await fetch(base + ruta, { ...opciones, signal: AbortSignal.timeout(45000) });
  const datos = await r.json();
  if (!r.ok) throw new Error(datos.error || `respuesta HTTP ${r.status}`);
  return datos;
}

const leer = (rol, id) => http(`/${rol}/ordenes/${id}`);
const enviar = (rol, funcion, ...args) => http(`/${rol}/ordenes`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ funcion, args })
});

async function preparar(id) {
  let orden = await enviar('comprador', 'solicitarProducto', id, JSON.stringify(lineas));
  assert.equal(orden.estado, 'SOLICITADA');
  assert.equal(orden.financiera.montoCentavos, 5300);
  await assert.rejects(enviar('vendedor', 'solicitarEnvioDirecto', id), /transición no permitida/);
  await enviar('vendedor', 'solicitarPago', id, `FAC-${id}`);
  await assert.rejects(enviar('comprador', 'debitarCuenta', id, 'DEBITO'), /requiere el rol financiera/);
  orden = await enviar('financiera', 'debitarCuenta', id, `DEB-${id}`);
  assert.equal(orden.financiera.estado, 'DEBITADA');
  await enviar('vendedor', 'solicitarEnvioDirecto', id);
  orden = await enviar('proveedor', 'ordenarArticulo', id, 'CAFE');
  assert.equal(orden.articulos[0].estado, 'ORDENADA');
  const abiertas = await http('/proveedor/ordenes');
  assert.ok(abiertas.some(o => o.id === id && o.estadoEnvio === 'A_PROVEEDOR'));
}

async function entregar(id, cantidades) {
  await enviar('proveedor', 'solicitarEmbarque', id, `REM-${id}`, JSON.stringify(cantidades));
  await enviar('expedidor', 'iniciarEmbarque', id);
  const orden = await enviar('expedidor', 'entregar', id, `POD-${id}`, JSON.stringify(cantidades));
  assert.equal(orden.estado, 'ENTREGADA');
  assert.equal((await leer('vendedor', id)).estadoEnvio, 'ENTREGADA');
}

async function comprobarEvento(id) {
  const { red } = await paraRol('financiera');
  const peticion = red.newChaincodeEventsRequest('historia', { startBlock: 0n });
  const eventos = await peticion.getEvents({ deadline: Date.now() + 15000 });
  try {
    for await (const evento of eventos) {
      if (evento.eventName !== 'DisputaResuelta') continue;
      const payload = JSON.parse(Buffer.from(evento.payload).toString('utf8'));
      if (payload.id !== id) continue;
      assert.equal(payload.actor, 'financiera');
      return;
    }
    assert.fail('Fabric no emitió DisputaResuelta');
  } finally {
    eventos.close();
  }
}

async function demostrar() {
  const sufijo = randomUUID();
  const completo = `COMPLETO-${sufijo}`;
  await preparar(completo);
  await entregar(completo, envioCompleto);
  let orden = await enviar('financiera', 'liquidarPago', completo, `PAG-${completo}`);
  assert.equal(orden.estado, 'PAGADA');
  assert.equal(orden.financiera.liquidadoCentavos, 5300);
  orden = await enviar('comprador', 'abrirDisputa', completo, 'COMPROBANTE', 'Revisar la constancia.');
  assert.equal(orden.disputa.evidencia.comprobanteEntrega, `POD-${completo}`);
  orden = await enviar('financiera', 'resolverDisputa', completo, 'Comprobante verificado.', '0');
  assert.equal(orden.estado, 'PAGADA');
  console.log('Entrega íntegra, pago y disputa por comprobante verificados.');

  const parcial = `FALTANTE-${sufijo}`;
  await preparar(parcial);
  await entregar(parcial, [{ sku: 'CAFE', cantidad: 8 }, envioCompleto[1]]);
  orden = await enviar('comprador', 'abrirDisputa', parcial, 'FALTANTE', 'Faltaron dos unidades de café.');
  assert.equal(orden.estado, 'EN_DISPUTA');
  assert.deepEqual(orden.disputa.faltantes, [{ sku: 'CAFE', solicitada: 10, embarcada: 8, entregada: 8, faltante: 2 }]);
  assert.deepEqual(orden.disputa.evidencia, {
    pedido: parcial, factura: `FAC-${parcial}`, remision: `REM-${parcial}`,
    comprobanteEntrega: `POD-${parcial}`
  });
  await assert.rejects(enviar('financiera', 'liquidarPago', parcial, 'PAG'), /transición no permitida/);
  await enviar('financiera', 'resolverDisputa', parcial, 'Acreditar dos unidades no entregadas.', '500');
  orden = await enviar('financiera', 'liquidarPago', parcial, `PAG-${parcial}`);
  assert.equal(orden.financiera.liquidadoCentavos, 4800);
  assert.equal((await leer('comprador', parcial)).estado, 'PAGADA');
  const historial = await http(`/administrador/ordenes/${parcial}/historial`);
  assert.deepEqual(historial.map(v => v.orden.bitacora.at(-1).evento).reverse(), [
    'ProductoSolicitado', 'PagoSolicitado', 'CuentaDebitada', 'EnvioDirectoSolicitado',
    'ArticuloOrdenado', 'EmbarqueSolicitado', 'EmbarqueIniciado', 'ProductoEntregado',
    'DisputaAbierta', 'DisputaResuelta', 'OrdenPagada'
  ]);
  await comprobarEvento(parcial);
  console.log('Faltante, ajuste, pago, historial y evento de Fabric verificados.');
}

demostrar().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(cerrar);
