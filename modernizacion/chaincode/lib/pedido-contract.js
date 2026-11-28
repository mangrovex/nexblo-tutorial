'use strict';

const { Contract } = require('fabric-contract-api');
const { ESTADOS, crearPedido: nuevoPedido, transicionar, exigirTexto } = require('./pedido');

class PedidoContract extends Contract {
  async crearPedido(ctx, id, compradorId, vendedorId, financieraId, articulosJson, monto) {
    if (await this._existe(ctx, id)) throw new Error(`el pedido ${id} ya existe`);
    let articulos;
    try { articulos = JSON.parse(articulosJson); } catch { throw new Error('articulosJson no es JSON válido'); }
    const pedido = nuevoPedido({ id, compradorId, vendedorId, financieraId, articulos, monto, fecha: this._fecha(ctx) });
    await this._guardar(ctx, pedido);
    return JSON.stringify(pedido);
  }

  async comprar(ctx, id) {
    return this._cambiar(ctx, id, [ESTADOS.CREADO], ESTADOS.COMPRADO);
  }

  async cancelar(ctx, id, motivo) {
    return this._cambiar(ctx, id, [ESTADOS.CREADO, ESTADOS.COMPRADO], ESTADOS.CANCELADO, {}, exigirTexto(motivo, 'motivo'));
  }

  async solicitarProveedor(ctx, id, proveedorId) {
    return this._cambiar(ctx, id, [ESTADOS.COMPRADO], ESTADOS.SOLICITADO_PROVEEDOR, { proveedorId: exigirTexto(proveedorId, 'proveedorId') });
  }

  async solicitarEnvio(ctx, id, transportistaId) {
    return this._cambiar(ctx, id, [ESTADOS.SOLICITADO_PROVEEDOR], ESTADOS.ENVIO_SOLICITADO, { transportistaId: exigirTexto(transportistaId, 'transportistaId') });
  }

  async iniciarEntrega(ctx, id, detalle) {
    return this._cambiar(ctx, id, [ESTADOS.ENVIO_SOLICITADO, ESTADOS.EN_REPARTO], ESTADOS.EN_REPARTO, {}, exigirTexto(detalle, 'detalle'));
  }

  async entregar(ctx, id) {
    return this._cambiar(ctx, id, [ESTADOS.ENVIO_SOLICITADO, ESTADOS.EN_REPARTO], ESTADOS.ENTREGADO);
  }

  async abrirDisputa(ctx, id, motivo) {
    const pedido = await this._leer(ctx, id);
    pedido.disputa = { motivo: exigirTexto(motivo, 'motivo'), abierta: true };
    transicionar(pedido, [ESTADOS.ENTREGADO, ESTADOS.PAGO_SOLICITADO, ESTADOS.PAGO_AUTORIZADO], ESTADOS.EN_DISPUTA, this._fecha(ctx));
    await this._guardar(ctx, pedido);
    return JSON.stringify(pedido);
  }

  async resolverDisputa(ctx, id, resolucion) {
    const pedido = await this._leer(ctx, id);
    const detalle = exigirTexto(resolucion, 'resolucion');
    pedido.disputa = { ...pedido.disputa, abierta: false, resolucion: detalle };
    transicionar(pedido, [ESTADOS.EN_DISPUTA], ESTADOS.DISPUTA_RESUELTA, this._fecha(ctx), {}, detalle);
    await this._guardar(ctx, pedido);
    return JSON.stringify(pedido);
  }

  async solicitarPago(ctx, id) {
    return this._cambiar(ctx, id, [ESTADOS.ENTREGADO, ESTADOS.DISPUTA_RESUELTA], ESTADOS.PAGO_SOLICITADO);
  }

  async autorizarPago(ctx, id) {
    return this._cambiar(ctx, id, [ESTADOS.PAGO_SOLICITADO], ESTADOS.PAGO_AUTORIZADO);
  }

  async pagar(ctx, id) {
    return this._cambiar(ctx, id, [ESTADOS.PAGO_AUTORIZADO], ESTADOS.PAGADO);
  }

  async leerPedido(ctx, id) { return JSON.stringify(await this._leer(ctx, id)); }

  async listarPedidos(ctx) {
    const iterador = ctx.stub.getStateByRange('', '');
    const pedidos = [];
    for await (const entrada of iterador) {
      const valor = JSON.parse(entrada.value.toString('utf8'));
      if (valor.docType === 'pedido') pedidos.push(valor);
    }
    return JSON.stringify(pedidos);
  }

  async historialPedido(ctx, id) {
    const iterador = ctx.stub.getHistoryForKey(this._clave(id));
    const historia = [];
    for await (const entrada of iterador) {
      historia.push({
        txId: entrada.txId,
        eliminado: entrada.isDelete,
        timestamp: this._formatearFecha(entrada.timestamp),
        valor: entrada.isDelete ? null : JSON.parse(entrada.value.toString('utf8'))
      });
    }
    return JSON.stringify(historia);
  }

  async _cambiar(ctx, id, permitidos, nuevoEstado, cambios = {}, detalle) {
    const pedido = await this._leer(ctx, id);
    transicionar(pedido, permitidos, nuevoEstado, this._fecha(ctx), cambios, detalle);
    await this._guardar(ctx, pedido);
    return JSON.stringify(pedido);
  }

  async _leer(ctx, id) {
    const bytes = await ctx.stub.getState(this._clave(id));
    if (!bytes || bytes.length === 0) throw new Error(`el pedido ${id} no existe`);
    return JSON.parse(bytes.toString('utf8'));
  }

  async _guardar(ctx, pedido) {
    await ctx.stub.putState(this._clave(pedido.id), Buffer.from(JSON.stringify(pedido)));
    ctx.stub.setEvent('PedidoActualizado', Buffer.from(JSON.stringify({ id: pedido.id, estado: pedido.estado })));
  }

  async _existe(ctx, id) {
    const bytes = await ctx.stub.getState(this._clave(id));
    return Boolean(bytes && bytes.length);
  }

  _clave(id) { return `PEDIDO_${exigirTexto(id, 'id')}`; }

  _fecha(ctx) {
    return this._formatearFecha(ctx.stub.getTxTimestamp());
  }

  _formatearFecha(marca) {
    return new Date(Number(marca.seconds) * 1000 + Math.floor(marca.nanos / 1e6)).toISOString();
  }
}

module.exports = PedidoContract;
