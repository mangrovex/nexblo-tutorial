'use strict';

const ESTADOS = Object.freeze({
  CREADO: 'CREADO',
  COMPRADO: 'COMPRADO',
  CANCELADO: 'CANCELADO',
  SOLICITADO_PROVEEDOR: 'SOLICITADO_PROVEEDOR',
  ENVIO_SOLICITADO: 'ENVIO_SOLICITADO',
  EN_REPARTO: 'EN_REPARTO',
  ENTREGADO: 'ENTREGADO',
  EN_DISPUTA: 'EN_DISPUTA',
  DISPUTA_RESUELTA: 'DISPUTA_RESUELTA',
  PAGO_SOLICITADO: 'PAGO_SOLICITADO',
  PAGO_AUTORIZADO: 'PAGO_AUTORIZADO',
  PAGADO: 'PAGADO'
});

function exigirTexto(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new Error(`${campo} es obligatorio`);
  }
  return valor.trim();
}

function crearPedido({ id, compradorId, vendedorId, financieraId, articulos, monto, fecha }) {
  if (!Array.isArray(articulos) || articulos.length === 0 || articulos.some((a) => typeof a !== 'string' || !a.trim())) {
    throw new Error('articulos debe ser una lista no vacía de textos');
  }
  const montoNumero = Number(monto);
  if (!Number.isInteger(montoNumero) || montoNumero <= 0) {
    throw new Error('monto debe ser un entero positivo en la unidad monetaria mínima');
  }
  const pedido = {
    docType: 'pedido',
    id: exigirTexto(id, 'id'),
    compradorId: exigirTexto(compradorId, 'compradorId'),
    vendedorId: exigirTexto(vendedorId, 'vendedorId'),
    financieraId: exigirTexto(financieraId, 'financieraId'),
    proveedorId: null,
    transportistaId: null,
    articulos: articulos.map((a) => a.trim()),
    monto: montoNumero,
    estado: ESTADOS.CREADO,
    disputa: null,
    bitacora: []
  };
  return registrar(pedido, ESTADOS.CREADO, fecha);
}

function registrar(pedido, estado, fecha, detalle) {
  pedido.estado = estado;
  pedido.bitacora.push({ estado, fecha, ...(detalle ? { detalle } : {}) });
  return pedido;
}

function transicionar(pedido, permitidos, nuevoEstado, fecha, cambios = {}, detalle) {
  if (!permitidos.includes(pedido.estado)) {
    throw new Error(`transición no permitida: ${pedido.estado} -> ${nuevoEstado}`);
  }
  Object.assign(pedido, cambios);
  return registrar(pedido, nuevoEstado, fecha, detalle);
}

module.exports = { ESTADOS, crearPedido, transicionar, exigirTexto };
