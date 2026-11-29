// ==========================================================
// Essenza · Código común a todas las páginas
// (carrito, utilidades y tarjetas de perfume)
// ==========================================================

// ---------- Carrito (se guarda en el navegador con localStorage) ----------
const CLAVE_CARRITO = 'essenza_carrito';

function leerCarrito() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CARRITO)) || [];
  } catch (error) {
    return [];
  }
}

function guardarCarrito(carrito) {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
}

function actualizarContador() {
  const total = leerCarrito().reduce((suma, item) => suma + item.cantidad, 0);
  const contador = document.getElementById('cart-count');
  if (contador) contador.textContent = total;
}

function agregarAlCarrito(id, presentacion, cantidad = 1) {
  const carrito = leerCarrito();
  const existente = carrito.find(item => item.id === id && item.presentacion === presentacion);
  if (existente) {
    existente.cantidad += cantidad;
  } else {
    carrito.push({ id: id, presentacion: presentacion, cantidad: cantidad });
  }
  guardarCarrito(carrito);
  actualizarContador();
}

// ---------- Utilidades ----------
function formatoPrecio(numero) {
  return '$' + numero.toLocaleString('es-MX');
}

// El precio del JSON es el de la presentación de 50 ml.
// Las demás presentaciones cuestan un múltiplo de ese precio (regla provisional).
const FACTOR_PRESENTACION = { 50: 1, 100: 1.7 };

function precioPorPresentacion(perfume, ml) {
  const factor = FACTOR_PRESENTACION[ml] || 1;
  return Math.round(perfume.precio * factor / 10) * 10; // redondeado a decenas
}

// Formato con dos decimales para el resumen del pedido: $1,234.50
function formatoMoneda(numero) {
  return '$' + numero.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Reglas del resumen (el servidor usa las mismas en lib/precios.js y vuelve a calcular)
const TASA_IVA = 0.16;
const TASA_DESCUENTO = 0.10;
const CODIGO_DESCUENTO = 'ESSENZA10';

function codigoValido(codigo) {
  return String(codigo || '').trim().toUpperCase() === CODIGO_DESCUENTO;
}

function calcularResumen(subtotal, conDescuento) {
  const redondear = numero => Math.round(numero * 100) / 100;
  const descuento = conDescuento ? redondear(subtotal * TASA_DESCUENTO) : 0;
  const iva = redondear((subtotal - descuento) * TASA_IVA);
  const total = redondear(subtotal - descuento + iva);
  return { subtotal: redondear(subtotal), descuento, iva, total };
}

// Dibujo provisional de un frasco, mientras no haya fotografías reales
const FRASCO_SVG = `
  <svg viewBox="0 0 100 140" aria-hidden="true">
    <rect x="40" y="6" width="20" height="14" rx="3" fill="#141414"/>
    <rect x="44" y="20" width="12" height="8" fill="#4A4A47"/>
    <rect x="18" y="28" width="64" height="100" rx="14" fill="#FFFFFF" fill-opacity=".75" stroke="#141414" stroke-width="2"/>
    <rect x="30" y="64" width="40" height="30" rx="4" fill="none" stroke="#141414" stroke-width="1.5"/>
  </svg>`;

// ---------- Fotos de los perfumes ----------
// Las fotos están en public/img/perfumes/ y se llaman como el id del perfume:
//   7.jpg = foto principal · 7-2.jpg y 7-3.jpg = fotos extra de la galería
// Si una foto no existe, el navegador la reemplaza por el frasco dibujado.
function rutaFoto(perfume, numero = 1) {
  return `img/perfumes/${perfume.id}${numero === 1 ? '' : '-' + numero}.jpg`;
}

function fotoOFrasco(perfume, numero = 1) {
  return `<img class="foto" src="${rutaFoto(perfume, numero)}" alt="" loading="lazy" onerror="ponerFrasco(this)">`;
}

function ponerFrasco(imagen) {
  imagen.outerHTML = FRASCO_SVG;
}

// Crea el HTML de una tarjeta a partir de un perfume del JSON
function crearTarjeta(perfume) {
  return `
    <article class="card">
      <div class="card-img" style="background:${perfume.color}">${fotoOFrasco(perfume)}</div>
      <span class="card-brand">${perfume.marca}${perfume.nuevo ? ' · <span class="badge">Nuevo</span>' : ''}</span>
      <h3>${perfume.nombre}</h3>
      <span class="card-price">${formatoPrecio(perfume.precio)}</span>
      <button class="btn btn-dark btn-block" type="button" data-id="${perfume.id}" data-presentacion="${perfume.presentacion[0]}">Agregar</button>
      <a class="card-link" href="detalle.html?id=${perfume.id}">Ver detalle</a>
    </article>`;
}

// Hace funcionar los botones "Agregar" de un contenedor de tarjetas
function activarBotonesAgregar(contenedor) {
  contenedor.addEventListener('click', evento => {
    const boton = evento.target.closest('button[data-id]');
    if (!boton) return;
    agregarAlCarrito(Number(boton.dataset.id), Number(boton.dataset.presentacion));
    boton.textContent = 'Agregado ✓';
    setTimeout(() => { boton.textContent = 'Agregar'; }, 1200);
  });
}

// Descarga la lista de perfumes (la misma para todas las páginas).
// Primero se pide a la API (MongoDB). Si no responde, se usa data/perfumes.json.
async function obtenerPerfumes() {
  try {
    const respuesta = await fetch('/api/perfumes');
    if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
    return await respuesta.json();
  } catch (error) {
    console.warn('La API no respondió, se usan los datos de ejemplo:', error.message);
    const respaldo = await fetch('data/perfumes.json');
    if (!respaldo.ok) throw new Error('HTTP ' + respaldo.status);
    return respaldo.json();
  }
}

document.addEventListener('DOMContentLoaded', actualizarContador);
