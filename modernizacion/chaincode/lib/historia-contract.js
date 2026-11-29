'use strict';

const { X509Certificate } = require('node:crypto');
const { Contract } = require('fabric-contract-api');

const identidades = {
  'Org1MSP:User1@org1.example.com': 'comprador',
  'Org1MSP:User2@org1.example.com': 'financiera',
  'Org1MSP:User3@org1.example.com': 'expedidor',
  'Org2MSP:User1@org2.example.com': 'vendedor',
  'Org2MSP:User2@org2.example.com': 'proveedor',
  'Org1MSP:Admin@org1.example.com': 'administrador'
};

function texto(valor, campo, max = 160) {
  if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > max) {
    throw new Error(`${campo} es obligatorio y admite hasta ${max} caracteres`);
  }
  return valor.trim();
}

function entero(valor, campo, minimo, maximo) {
  if (!Number.isSafeInteger(valor) || valor < minimo || valor > maximo) {
    throw new Error(`${campo} debe ser un entero entre ${minimo} y ${maximo}`);
  }
  return valor;
}

function lista(valor) {
  const datos = JSON.parse(valor);
  if (!Array.isArray(datos) || datos.length < 1 || datos.length > 25 ||
      datos.some(dato => !dato || typeof dato !== 'object' || Array.isArray(dato))) {
    throw new Error('se requieren entre 1 y 25 líneas');
  }
  return datos;
}

function fecha(ctx) {
  const timestamp = ctx.stub.getTxTimestamp();
  return new Date(Number(timestamp.seconds) * 1000 + Math.floor(timestamp.nanos / 1e6)).toISOString();
}

function rol(ctx) {
  const certificado = new X509Certificate(ctx.clientIdentity.getIDBytes());
  const nombre = certificado.subject.split('\n').find(linea => linea.startsWith('CN='))?.slice(3);
  const identidad = identidades[`${ctx.clientIdentity.getMSPID()}:${nombre}`];
  if (!identidad) throw new Error('identidad del laboratorio desconocida');
  return identidad;
}

function exigirRol(ctx, esperado) {
  if (rol(ctx) !== esperado) throw new Error(`esta operación requiere el rol ${esperado}`);
}

function exigirEstado(actual, esperado) {
  if (actual !== esperado) throw new Error(`transición no permitida desde ${actual}; se esperaba ${esperado}`);
}

function cantidades(orden, json, limite) {
  const entradas = lista(json);
  const resultado = new Map();
  for (const { sku, cantidad } of entradas) {
    const linea = orden.articulos.find(articulo => articulo.sku === sku);
    if (!linea || resultado.has(sku)) throw new Error('cada SKU de la orden debe aparecer exactamente una vez');
    resultado.set(sku, entero(cantidad, `cantidad de ${sku}`, 0, linea[limite]));
  }
  if (resultado.size !== orden.articulos.length) throw new Error('faltan artículos de la orden');
  return resultado;
}

class HistoriaContrato extends Contract {
  async solicitarProducto(ctx, id, articulosJson) {
    exigirRol(ctx, 'comprador');
    id = texto(id, 'ID', 64);
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('ID de orden inválido');
    if ((await ctx.stub.getState(this._clave(ctx, id))).length) throw new Error('la orden ya existe');

    const vistos = new Set();
    const articulos = lista(articulosJson).map(({ sku, cantidad, precioCentavos }) => {
      sku = texto(sku, 'SKU', 40);
      if (vistos.has(sku)) throw new Error('SKU repetido');
      vistos.add(sku);
      return {
        sku, solicitada: entero(cantidad, 'cantidad', 1, 10000),
        precioCentavos: entero(precioCentavos, 'precio en centavos', 1, 10000000),
        embarcada: 0, entregada: 0, estado: 'SOLICITADA'
      };
    });
    const monto = articulos.reduce((total, a) => total + a.solicitada * a.precioCentavos, 0);
    const orden = {
      id, estado: 'SOLICITADA', estadoEnvio: 'SOLICITADA', articulos,
      financiera: { estado: 'PENDIENTE', montoCentavos: monto, ajusteCentavos: 0 },
      evidencia: { pedido: id }, disputa: null, bitacora: []
    };
    return this._guardar(ctx, orden, 'ProductoSolicitado');
  }

  async solicitarPago(ctx, id, factura) {
    const orden = await this._operar(ctx, id, 'vendedor');
    exigirEstado(orden.financiera.estado, 'PENDIENTE');
    orden.financiera.estado = 'PAGO_SOLICITADO';
    orden.evidencia.factura = texto(factura, 'factura');
    return this._guardar(ctx, orden, 'PagoSolicitado');
  }

  async debitarCuenta(ctx, id, referencia) {
    const orden = await this._operar(ctx, id, 'financiera');
    exigirEstado(orden.financiera.estado, 'PAGO_SOLICITADO');
    orden.financiera.estado = 'DEBITADA';
    orden.financiera.referenciaDebito = texto(referencia, 'referencia de débito');
    return this._guardar(ctx, orden, 'CuentaDebitada');
  }

  async solicitarEnvioDirecto(ctx, id) {
    const orden = await this._operar(ctx, id, 'vendedor');
    exigirEstado(orden.financiera.estado, 'DEBITADA');
    exigirEstado(orden.estadoEnvio, 'SOLICITADA');
    return this._avanzar(ctx, orden, 'A_PROVEEDOR', 'EnvioDirectoSolicitado', () => true);
  }

  async ordenarArticulo(ctx, id, sku) {
    const orden = await this._operar(ctx, id, 'proveedor');
    exigirEstado(orden.estadoEnvio, 'A_PROVEEDOR');
    const articulo = orden.articulos.find(a => a.sku === sku);
    if (!articulo) throw new Error('SKU fuera de la orden');
    exigirEstado(articulo.estado, 'A_PROVEEDOR');
    articulo.estado = 'ORDENADA';
    return this._guardar(ctx, orden, 'ArticuloOrdenado');
  }

  async solicitarEmbarque(ctx, id, remision, lineasJson) {
    const orden = await this._operar(ctx, id, 'proveedor');
    exigirEstado(orden.estadoEnvio, 'A_PROVEEDOR');
    const lineas = cantidades(orden, lineasJson, 'solicitada');
    if (![...lineas.values()].some(cantidad => cantidad > 0)) throw new Error('el embarque está vacío');
    orden.evidencia.remision = texto(remision, 'remisión');
    for (const articulo of orden.articulos) articulo.embarcada = lineas.get(articulo.sku);
    return this._avanzar(ctx, orden, 'A_EXPEDIDOR', 'EmbarqueSolicitado', a => a.embarcada > 0);
  }

  async iniciarEmbarque(ctx, id) {
    const orden = await this._operar(ctx, id, 'expedidor');
    exigirEstado(orden.estadoEnvio, 'A_EXPEDIDOR');
    return this._avanzar(ctx, orden, 'EMBARCANDO', 'EmbarqueIniciado', a => a.embarcada > 0);
  }

  async entregar(ctx, id, comprobante, lineasJson) {
    const orden = await this._operar(ctx, id, 'expedidor');
    exigirEstado(orden.estadoEnvio, 'EMBARCANDO');
    const lineas = cantidades(orden, lineasJson, 'embarcada');
    orden.evidencia.comprobanteEntrega = texto(comprobante, 'comprobante de entrega');
    for (const articulo of orden.articulos) articulo.entregada = lineas.get(articulo.sku);
    return this._avanzar(ctx, orden, 'ENTREGADA', 'ProductoEntregado', a => a.entregada > 0);
  }

  async abrirDisputa(ctx, id, tipo, motivo) {
    const orden = await this._operar(ctx, id, 'comprador');
    exigirEstado(orden.estadoEnvio, 'ENTREGADA');
    if (orden.disputa) throw new Error('la orden ya tiene una disputa registrada');
    if (!['FALTANTE', 'COMPROBANTE'].includes(tipo)) throw new Error('tipo de disputa inválido');
    const faltantes = orden.articulos.filter(a => a.entregada < a.solicitada).map(a => ({
      sku: a.sku, solicitada: a.solicitada, embarcada: a.embarcada, entregada: a.entregada,
      faltante: a.solicitada - a.entregada
    }));
    if (tipo === 'FALTANTE' && faltantes.length === 0) throw new Error('la orden no tiene faltantes');
    orden.disputa = {
      tipo, motivo: texto(motivo, 'motivo', 500), abierta: true, fecha: fecha(ctx),
      evidencia: { ...orden.evidencia }, faltantes
    };
    orden.estado = 'EN_DISPUTA';
    return this._guardar(ctx, orden, 'DisputaAbierta');
  }

  async resolverDisputa(ctx, id, resolucion, ajusteCentavos) {
    const orden = await this._operar(ctx, id, 'financiera');
    exigirEstado(orden.estado, 'EN_DISPUTA');
    if (!/^\d+$/.test(ajusteCentavos)) throw new Error('ajuste en centavos inválido');
    const ajuste = entero(Number(ajusteCentavos), 'ajuste', 0, orden.financiera.montoCentavos);
    orden.disputa.abierta = false;
    orden.disputa.resolucion = texto(resolucion, 'resolución', 500);
    orden.disputa.resuelta = fecha(ctx);
    orden.financiera.ajusteCentavos = ajuste;
    orden.estado = orden.financiera.estado === 'PAGADA' ? 'PAGADA' : 'ENTREGADA';
    return this._guardar(ctx, orden, 'DisputaResuelta');
  }

  async liquidarPago(ctx, id, referencia) {
    const orden = await this._operar(ctx, id, 'financiera');
    exigirEstado(orden.estado, 'ENTREGADA');
    exigirEstado(orden.financiera.estado, 'DEBITADA');
    orden.financiera.estado = 'PAGADA';
    orden.financiera.referenciaPago = texto(referencia, 'referencia de pago');
    orden.financiera.liquidadoCentavos = orden.financiera.montoCentavos - orden.financiera.ajusteCentavos;
    orden.estado = 'PAGADA';
    return this._guardar(ctx, orden, 'OrdenPagada');
  }

  async leerOrden(ctx, id) {
    rol(ctx);
    return this._leer(ctx, id);
  }

  async verificarRed(ctx) {
    rol(ctx);
    return ctx.stub.getChannelID();
  }

  async listarOrdenes(ctx) {
    rol(ctx);
    const ordenes = [];
    for await (const entrada of ctx.stub.getStateByPartialCompositeKey('orden', [])) {
      ordenes.push(JSON.parse(entrada.value.toString('utf8')));
    }
    return ordenes;
  }

  async historialOrden(ctx, id) {
    rol(ctx);
    const historia = [];
    for await (const entrada of ctx.stub.getHistoryForKey(this._clave(ctx, id))) {
      historia.push({ txId: entrada.txId, orden: JSON.parse(entrada.value.toString('utf8')) });
    }
    return historia;
  }

  async _operar(ctx, id, esperado) {
    exigirRol(ctx, esperado);
    return this._leer(ctx, id);
  }

  async _leer(ctx, id) {
    const bytes = await ctx.stub.getState(this._clave(ctx, id));
    if (!bytes.length) throw new Error('orden inexistente');
    return JSON.parse(bytes.toString('utf8'));
  }

  _clave(ctx, id) { return ctx.stub.createCompositeKey('orden', [id]); }

  async _guardar(ctx, orden, evento) {
    const momento = fecha(ctx);
    const actor = rol(ctx);
    orden.bitacora.push({ evento, actor, fecha: momento, txId: ctx.stub.getTxID() });
    await ctx.stub.putState(this._clave(ctx, orden.id), Buffer.from(JSON.stringify(orden)));
    ctx.stub.setEvent(evento, Buffer.from(JSON.stringify({ id: orden.id, actor, fecha: momento })));
    return orden;
  }

  async _avanzar(ctx, orden, estado, evento, incluye) {
    orden.estado = orden.estadoEnvio = estado;
    for (const articulo of orden.articulos.filter(incluye)) articulo.estado = estado;
    return this._guardar(ctx, orden, evento);
  }
}

module.exports = HistoriaContrato;
