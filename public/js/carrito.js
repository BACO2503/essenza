// ==========================================================
// Essenza · Carrito y pedido (carrito.html)
// (necesita comun.js cargado antes)
// ==========================================================

const elMensaje = document.getElementById('carrito-msg');
const elVacio = document.getElementById('carrito-vacio');
const elContenido = document.getElementById('carrito-contenido');
const elCuerpo = document.getElementById('cuerpo-carrito');
const elAviso = document.getElementById('aviso-quitados');
const formulario = document.getElementById('form-pedido');
const botonConfirmar = document.getElementById('btn-confirmar');
const elEstado = document.getElementById('pedido-estado');
const inputCodigo = document.getElementById('codigo');
const elCodigoMsg = document.getElementById('codigo-msg');
const modal = document.getElementById('modal-pedido');

const MAX_CANTIDAD = 10;

let perfumes = [];          // lista completa (de la API o del JSON de respaldo)
let conDescuento = false;   // true cuando se aplicó un código válido

// ---------- Datos del carrito ----------
// Une cada renglón guardado con los datos de su perfume.
// Si un perfume ya no existe, se descarta y se avisa.
function armarLineas() {
  const guardado = leerCarrito();
  const lineas = [];
  guardado.forEach(item => {
    const perfume = perfumes.find(p => p.id === item.id);
    if (perfume && perfume.presentacion.includes(item.presentacion)) {
      const precio = precioPorPresentacion(perfume, item.presentacion);
      lineas.push({ ...item, perfume, precio, subtotal: precio * item.cantidad });
    }
  });

  const quitados = guardado.length - lineas.length;
  if (quitados > 0) {
    guardarCarrito(lineas.map(({ id, presentacion, cantidad }) => ({ id, presentacion, cantidad })));
    actualizarContador();
    elAviso.textContent = quitados === 1
      ? 'Se quitó 1 producto que ya no está disponible.'
      : `Se quitaron ${quitados} productos que ya no están disponibles.`;
    elAviso.hidden = false;
  }
  return lineas;
}

// ---------- Dibujar ----------
function dibujarFila(linea) {
  const p = linea.perfume;
  return `
    <tr data-id="${p.id}" data-presentacion="${linea.presentacion}">
      <td data-label="Producto">
        <a class="cart-product" href="detalle.html?id=${p.id}">
          <span class="cart-thumb" style="background:${p.color}">${fotoOFrasco(p)}</span>
          <span><strong>${p.nombre}</strong><br><span class="cart-brand">${p.marca}</span></span>
        </a>
      </td>
      <td data-label="Presentación">${linea.presentacion} ml</td>
      <td data-label="Precio">${formatoPrecio(linea.precio)}</td>
      <td data-label="Cantidad">
        <input type="number" class="cart-qty" min="1" max="${MAX_CANTIDAD}" step="1" value="${linea.cantidad}"
               aria-label="Cantidad de ${p.nombre} (${linea.presentacion} ml)">
      </td>
      <td data-label="Subtotal">${formatoPrecio(linea.subtotal)}</td>
      <td data-label=""><button type="button" class="link-btn" data-quitar
          aria-label="Quitar ${p.nombre} (${linea.presentacion} ml)">Quitar</button></td>
    </tr>`;
}

function dibujarResumen(lineas) {
  const subtotal = lineas.reduce((suma, l) => suma + l.subtotal, 0);
  const resumen = calcularResumen(subtotal, conDescuento);

  document.getElementById('res-subtotal').textContent = formatoMoneda(resumen.subtotal);
  document.getElementById('res-descuento').textContent = '-' + formatoMoneda(resumen.descuento);
  document.getElementById('res-iva').textContent = formatoMoneda(resumen.iva);
  document.getElementById('res-total').textContent = formatoMoneda(resumen.total);
  document.getElementById('fila-descuento').hidden = !conDescuento;
}

function dibujar() {
  const lineas = armarLineas();
  elMensaje.hidden = true;

  if (lineas.length === 0) {
    elContenido.hidden = true;
    elVacio.hidden = false;
    return;
  }
  elVacio.hidden = true;
  elContenido.hidden = false;
  elCuerpo.innerHTML = lineas.map(dibujarFila).join('');
  dibujarResumen(lineas);
}

// ---------- Acciones sobre la tabla ----------
function cambiarCantidad(id, presentacion, cantidad) {
  const carrito = leerCarrito();
  const item = carrito.find(i => i.id === id && i.presentacion === presentacion);
  if (!item) return;
  item.cantidad = Math.min(MAX_CANTIDAD, Math.max(1, cantidad || 1));
  guardarCarrito(carrito);
  actualizarContador();
  dibujar();
}

function quitarProducto(id, presentacion) {
  guardarCarrito(leerCarrito().filter(i => !(i.id === id && i.presentacion === presentacion)));
  actualizarContador();
  dibujar();
}

elCuerpo.addEventListener('change', evento => {
  if (!evento.target.matches('.cart-qty')) return;
  const fila = evento.target.closest('tr');
  cambiarCantidad(Number(fila.dataset.id), Number(fila.dataset.presentacion), parseInt(evento.target.value, 10));
});

elCuerpo.addEventListener('click', evento => {
  const boton = evento.target.closest('[data-quitar]');
  if (!boton) return;
  const fila = boton.closest('tr');
  quitarProducto(Number(fila.dataset.id), Number(fila.dataset.presentacion));
});

document.getElementById('btn-vaciar').addEventListener('click', () => {
  if (!confirm('¿Quieres quitar todos los productos del carrito?')) return;
  guardarCarrito([]);
  actualizarContador();
  conDescuento = false;
  dibujar();
});

// ---------- Código de descuento ----------
function aplicarCodigo() {
  const codigo = inputCodigo.value.trim();
  elCodigoMsg.classList.remove('error', 'ok');

  if (codigo === '') {
    conDescuento = false;
    elCodigoMsg.textContent = 'Escribe un código.';
    elCodigoMsg.classList.add('error');
  } else if (codigoValido(codigo)) {
    conDescuento = true;
    elCodigoMsg.textContent = 'Código aplicado: 10% de descuento.';
    elCodigoMsg.classList.add('ok');
  } else {
    conDescuento = false;
    elCodigoMsg.textContent = 'Código no válido.';
    elCodigoMsg.classList.add('error');
  }
  dibujar();
}

document.getElementById('btn-codigo').addEventListener('click', aplicarCodigo);
// Si se cambia el código después de aplicarlo, el descuento se quita hasta volver a aplicarlo
inputCodigo.addEventListener('input', () => {
  if (!conDescuento) return;
  conDescuento = false;
  elCodigoMsg.textContent = '';
  elCodigoMsg.classList.remove('error', 'ok');
  dibujar();
});
inputCodigo.addEventListener('keydown', evento => {
  if (evento.key === 'Enter') {          // Enter aplica el código y no envía el pedido
    evento.preventDefault();
    aplicarCodigo();
  }
});

// ---------- Confirmar pedido ----------
function mostrarError(texto) {
  elEstado.textContent = texto;
}

formulario.addEventListener('submit', async evento => {
  evento.preventDefault();
  mostrarError('');

  const carrito = leerCarrito();
  if (carrito.length === 0) return;

  const datos = Object.fromEntries(new FormData(formulario));
  const pedido = {
    cliente: datos.cliente,
    correo: datos.correo,
    telefono: datos.telefono,
    direccion: datos.direccion,
    productos: carrito,
    codigo: conDescuento ? inputCodigo.value.trim() : ''
  };

  botonConfirmar.disabled = true;
  botonConfirmar.textContent = 'Enviando…';

  try {
    const respuesta = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pedido)
    });
    const resultado = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
      mostrarError(resultado.error || 'No se pudo guardar el pedido. Intenta de nuevo.');
      return;
    }

    // Pedido guardado: se vacía el carrito y se muestra la confirmación
    guardarCarrito([]);
    actualizarContador();
    conDescuento = false;
    formulario.reset();
    inputCodigo.value = '';
    elCodigoMsg.textContent = '';
    mostrarConfirmacion(resultado);
  } catch (error) {
    console.error('Error al enviar el pedido:', error);
    mostrarError('No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
  } finally {
    botonConfirmar.disabled = false;
    botonConfirmar.textContent = 'Confirmar pedido';
  }
});

// ---------- Ventana "Pedido confirmado" (JSON y XML) ----------
function escaparXml(valor) {
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Convierte el pedido (objeto JavaScript) en un documento XML
function pedidoAXml(pedido) {
  const { cliente, productos, resumen } = pedido;
  const lineas = productos.map(p => `
    <producto id="${p.id}" presentacion="${p.presentacion}">
      <nombre>${escaparXml(p.nombre)}</nombre>
      <marca>${escaparXml(p.marca)}</marca>
      <precio>${p.precio}</precio>
      <cantidad>${p.cantidad}</cantidad>
      <subtotal>${p.subtotal}</subtotal>
    </producto>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<pedido numero="${escaparXml(pedido.numero)}">
  <fecha>${escaparXml(pedido.fecha)}</fecha>
  <cliente>
    <nombre>${escaparXml(cliente.cliente)}</nombre>
    <correo>${escaparXml(cliente.correo)}</correo>
    <telefono>${escaparXml(cliente.telefono)}</telefono>
    <direccion>${escaparXml(cliente.direccion)}</direccion>
  </cliente>
  <productos>${lineas}
  </productos>
  <resumen>
    <subtotal>${resumen.subtotal}</subtotal>
    <descuento>${resumen.descuento}</descuento>
    <iva>${resumen.iva}</iva>
    <total>${resumen.total}</total>
  </resumen>
</pedido>`;
}

function mostrarConfirmacion(pedido) {
  document.getElementById('modal-numero').textContent = '#' + pedido.numero;
  document.getElementById('modal-total').textContent = 'Total: ' + formatoMoneda(pedido.resumen.total);
  // textContent: el contenido se muestra como texto, nunca se interpreta como HTML
  document.getElementById('codigo-json').textContent = JSON.stringify(pedido, null, 2);
  document.getElementById('codigo-xml').textContent = pedidoAXml(pedido);
  seleccionarPestana(document.getElementById('tab-json'));
  modal.showModal();
}

// Al cerrar la ventana (botón, Esc) se dibuja el carrito ya vacío
modal.addEventListener('close', dibujar);

// ---------- Pestañas JSON / XML ----------
const pestanas = [...modal.querySelectorAll('[role="tab"]')];

function seleccionarPestana(pestana) {
  pestanas.forEach(otra => {
    const activa = otra === pestana;
    otra.setAttribute('aria-selected', activa);
    otra.classList.toggle('active', activa);
    otra.tabIndex = activa ? 0 : -1;
    document.getElementById(otra.getAttribute('aria-controls')).hidden = !activa;
  });
}

pestanas.forEach((pestana, posicion) => {
  pestana.addEventListener('click', () => seleccionarPestana(pestana));
  pestana.addEventListener('keydown', evento => {
    if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
    const siguiente = pestanas[(posicion + (evento.key === 'ArrowRight' ? 1 : -1) + pestanas.length) % pestanas.length];
    seleccionarPestana(siguiente);
    siguiente.focus();
  });
});

// ---------- Arranque ----------
document.addEventListener('DOMContentLoaded', async () => {
  try {
    perfumes = await obtenerPerfumes();
    dibujar();
  } catch (error) {
    elMensaje.textContent = 'No se pudo cargar el carrito. Recarga la página para intentar de nuevo.';
    console.error('Error al cargar los perfumes:', error);
  }
});
