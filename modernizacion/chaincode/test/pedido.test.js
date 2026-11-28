'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ESTADOS, crearPedido, transicionar } = require('../lib/pedido');

const fecha = '2026-01-01T00:00:00.000Z';

function pedidoBase() {
  return crearPedido({
    id: 'PED-001', compradorId: 'comprador1', vendedorId: 'vendedor1',
    financieraId: 'financiera1', articulos: ['café'], monto: 1500, fecha
  });
}

test('crea un pedido válido usando unidades monetarias mínimas', () => {
  const pedido = pedidoBase();
  assert.equal(pedido.estado, ESTADOS.CREADO);
  assert.equal(pedido.monto, 1500);
  assert.equal(pedido.bitacora.length, 1);
});

test('rechaza montos no enteros o no positivos', () => {
  assert.throws(() => crearPedido({ id: 'x', compradorId: 'c', vendedorId: 'v', financieraId: 'f', articulos: ['a'], monto: 1.5, fecha }), /entero positivo/);
});

test('aplica el flujo feliz y rechaza saltos de estado', () => {
  const pedido = pedidoBase();
  assert.throws(() => transicionar(pedido, [ESTADOS.COMPRADO], ESTADOS.ENTREGADO, fecha), /transición no permitida/);
  transicionar(pedido, [ESTADOS.CREADO], ESTADOS.COMPRADO, fecha);
  transicionar(pedido, [ESTADOS.COMPRADO], ESTADOS.SOLICITADO_PROVEEDOR, fecha, { proveedorId: 'proveedor1' });
  assert.equal(pedido.estado, ESTADOS.SOLICITADO_PROVEEDOR);
  assert.equal(pedido.proveedorId, 'proveedor1');
});
