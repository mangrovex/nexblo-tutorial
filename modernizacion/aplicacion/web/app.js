'use strict';

const rol = document.querySelector('#rol');
const ordenes = document.querySelector('#ordenes');
const detalle = document.querySelector('#detalle');
const acciones = document.querySelector('#acciones');
const mensaje = document.querySelector('#mensaje');
const historial = document.querySelector('#historial');
let seleccion;
let versionLista;
let versionDetalle;
let ocupada = false;

const etiquetas = {
  SOLICITADA: 'Solicitada', A_PROVEEDOR: 'A proveedor', A_EXPEDIDOR: 'A expedidor',
  EMBARCANDO: 'Embarcando', ENTREGADA: 'Entregada', PAGADA: 'Pagada',
  EN_DISPUTA: 'En disputa', ORDENADA: 'Ordenada', PENDIENTE: 'Pendiente',
  PAGO_SOLICITADO: 'Pago solicitado', DEBITADA: 'Cuenta debitada'
};

const estado = valor => etiquetas[valor] || valor;
const ruta = () => `/api/${rol.value}/ordenes`;
const serializar = datos => JSON.stringify(datos, null, 2);

function elemento(tipo, contenido) {
  const nodo = document.createElement(tipo);
  nodo.textContent = contenido;
  return nodo;
}

async function pedir(url, opciones) {
  const respuesta = await fetch(url, opciones);
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.error || 'No fue posible consultar la red');
  return datos;
}

function formulario(titulo, funcion, campos, id) {
  const form = document.createElement('form');
  const botones = elemento('button', titulo);
  const controles = campos.map(([nombre, valor, opciones]) => {
    const etiqueta = elemento('label', nombre);
    const campo = document.createElement(opciones ? 'select' : valor.startsWith('[') ? 'textarea' : 'input');
    if (opciones) for (const [clave, texto] of opciones) campo.add(new Option(texto, clave));
    campo.value = valor;
    campo.required = true;
    etiqueta.append(campo);
    form.append(etiqueta);
    return campo;
  });
  form.append(botones);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (ocupada) return;
    ocupada = true;
    botones.disabled = true;
    mensaje.textContent = 'Esperando confirmación de Fabric…';
    try {
      const args = [...(id ? [id] : []), ...controles.map(campo => campo.value)];
      const orden = await pedir(ruta(), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ funcion, args })
      });
      seleccion = orden.id;
      versionDetalle = undefined;
      historial.hidden = true;
      mensaje.textContent = 'Transacción confirmada.';
      await refrescar();
    } catch (error) {
      mensaje.textContent = error.message;
    } finally {
      ocupada = false;
      botones.disabled = false;
    }
  });
  acciones.append(form);
}

function mostrarAcciones(orden) {
  acciones.replaceChildren();
  const usuario = rol.value;
  if (usuario === 'comprador' && !orden) {
    const lineas = [{ sku: 'CAFE', cantidad: 10, precioCentavos: 250 }, { sku: 'CACAO', cantidad: 4, precioCentavos: 700 }];
    formulario('Solicitar producto', 'solicitarProducto', [['ID de orden', ''], ['Artículos y cantidades (JSON)', serializar(lineas)]]);
  }
  if (!orden) return;
  const { id, estadoEnvio, financiera, articulos, disputa } = orden;
  const form = (titulo, funcion, campos = []) => formulario(titulo, funcion, campos, id);
  const cantidades = campo => serializar(articulos.map(a => ({ sku: a.sku, cantidad: a[campo] })));
  if (usuario === 'vendedor') {
    if (financiera.estado === 'PENDIENTE') form('Solicitar pago', 'solicitarPago', [['Factura', `FAC-${id}`]]);
    if (financiera.estado === 'DEBITADA' && estadoEnvio === 'SOLICITADA') form('Solicitar envío directo', 'solicitarEnvioDirecto');
  }
  if (usuario === 'financiera') {
    if (financiera.estado === 'PAGO_SOLICITADO') form('Debitar cuenta', 'debitarCuenta', [['Referencia', `DEB-${id}`]]);
    if (disputa?.abierta) form('Resolver disputa', 'resolverDisputa', [['Resolución', ''], ['Ajuste en centavos', '0']]);
    if (financiera.estado === 'DEBITADA' && orden.estado === 'ENTREGADA') form('Liquidar pago', 'liquidarPago', [['Referencia', `PAG-${id}`]]);
  }
  if (usuario === 'proveedor' && estadoEnvio === 'A_PROVEEDOR') {
    const pendientes = articulos.filter(a => a.estado === 'A_PROVEEDOR');
    if (pendientes.length) form('Marcar artículo ordenado', 'ordenarArticulo', [['SKU', pendientes[0].sku, pendientes.map(a => [a.sku, a.sku])]]);
    form('Solicitar embarque', 'solicitarEmbarque', [['Remisión', `REM-${id}`], ['Cantidades embarcadas (JSON)', cantidades('solicitada')]]);
  }
  if (usuario === 'expedidor' && estadoEnvio === 'A_EXPEDIDOR') form('Iniciar embarque', 'iniciarEmbarque');
  if (usuario === 'expedidor' && estadoEnvio === 'EMBARCANDO') {
    form('Confirmar entrega', 'entregar', [['Comprobante', `POD-${id}`], ['Cantidades entregadas (JSON)', cantidades('embarcada')]]);
  }
  if (usuario === 'comprador' && estadoEnvio === 'ENTREGADA' && !disputa) {
    const faltante = articulos.some(a => a.entregada < a.solicitada);
    form('Abrir disputa', 'abrirDisputa', [
      ['Tipo', faltante ? 'FALTANTE' : 'COMPROBANTE', [['FALTANTE', 'Faltante'], ['COMPROBANTE', 'Comprobante de entrega']]],
      ['Motivo', faltante ? 'Recibí menos unidades de las solicitadas.' : 'Solicito revisar el comprobante de entrega.']
    ]);
  }
}

function mostrarDetalle(orden) {
  detalle.replaceChildren();
  if (!orden) {
    detalle.append(elemento('p', 'Selecciona una orden para ver su estado.'));
    return;
  }
  const { id, financiera, estadoEnvio, articulos, evidencia, disputa } = orden;
  detalle.append(
    elemento('h3', id),
    elemento('p', `Orden: ${estado(orden.estado)} · Embarque: ${estado(estadoEnvio)}`),
    elemento('p', `Financiación: ${estado(financiera.estado)} · Importe: ${financiera.montoCentavos} centavos · Ajuste: ${financiera.ajusteCentavos}`)
  );
  const lista = document.createElement('ul');
  for (const a of articulos) {
    lista.append(elemento('li', `${a.sku}: ${a.solicitada} solicitadas, ${a.embarcada} embarcadas, ${a.entregada} entregadas · ${estado(a.estado)}`));
  }
  detalle.append(lista);
  detalle.append(elemento('p', Object.entries(evidencia).map(([campo, ref]) => `${campo}: ${ref}`).join(' · ')));
  if (disputa) detalle.append(elemento('p', `Disputa ${disputa.abierta ? 'abierta' : 'resuelta'} · ${disputa.tipo} · ${disputa.motivo}${disputa.resolucion ? ` · ${disputa.resolucion}` : ''}`));
  const boton = elemento('button', 'Consultar historial');
  boton.addEventListener('click', async () => {
    try {
      historial.textContent = serializar((await pedir(`${ruta()}/${id}/historial`)).map(r => ({
        txId: r.txId, ...r.orden.bitacora.at(-1)
      })));
      historial.hidden = false;
    } catch (error) { mensaje.textContent = error.message; }
  });
  detalle.append(boton);
}

async function refrescar() {
  const origen = ruta();
  const datos = await pedir(origen);
  if (ruta() !== origen) return;
  const visibles = rol.value === 'proveedor' ? datos.filter(o => o.estado !== 'PAGADA') : datos;
  const orden = visibles.find(o => o.id === seleccion);
  const firma = serializar([origen, seleccion, visibles.map(o => [o.id, o.estado])]);
  const firmaDetalle = serializar([origen, orden]);
  if (firmaDetalle !== versionDetalle) {
    versionDetalle = firmaDetalle;
    mostrarDetalle(orden);
    mostrarAcciones(orden);
  }
  if (firma === versionLista) return;
  versionLista = firma;
  ordenes.replaceChildren();
  if (rol.value === 'comprador') {
    const nueva = elemento('button', 'Nueva orden');
    nueva.className = 'orden';
    nueva.addEventListener('click', () => elegir(undefined));
    ordenes.append(nueva);
  }
  if (!visibles.length) ordenes.append(elemento('p', 'Aún no hay órdenes para mostrar.'));
  for (const item of visibles) {
    const boton = elemento('button', `${item.id} · ${estado(item.estado)}`);
    boton.className = 'orden';
    if (item.id === seleccion) boton.setAttribute('aria-current', 'true');
    boton.addEventListener('click', () => elegir(item.id));
    ordenes.append(boton);
  }
}

function actualizar() { refrescar().catch(error => { mensaje.textContent = error.message; }); }
function elegir(id) {
  seleccion = id;
  historial.hidden = true;
  actualizar();
}
rol.addEventListener('change', () => {
  historial.hidden = true;
  mensaje.textContent = '';
  actualizar();
});
actualizar();
setInterval(() => { if (!ocupada) actualizar(); }, 3000);
