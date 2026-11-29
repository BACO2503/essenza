// ==========================================================
// Essenza · Comportamiento común del sitio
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

function agregarAlCarrito(id, presentacion) {
  const carrito = leerCarrito();
  const existente = carrito.find(item => item.id === id && item.presentacion === presentacion);
  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({ id: id, presentacion: presentacion, cantidad: 1 });
  }
  guardarCarrito(carrito);
  actualizarContador();
}

// ---------- Utilidades ----------
function formatoPrecio(numero) {
  return '$' + numero.toLocaleString('es-MX');
}

// Dibujo provisional de un frasco, mientras no haya fotografías reales
const FRASCO_SVG = `
  <svg viewBox="0 0 100 140" aria-hidden="true">
    <rect x="40" y="6" width="20" height="14" rx="3" fill="#141414"/>
    <rect x="44" y="20" width="12" height="8" fill="#4A4A47"/>
    <rect x="18" y="28" width="64" height="100" rx="14" fill="#FFFFFF" fill-opacity=".75" stroke="#141414" stroke-width="2"/>
    <rect x="30" y="64" width="40" height="30" rx="4" fill="none" stroke="#141414" stroke-width="1.5"/>
  </svg>`;

// Crea el HTML de una tarjeta a partir de un perfume del JSON
function crearTarjeta(perfume) {
  return `
    <article class="card">
      <div class="card-img" style="background:${perfume.color}">${FRASCO_SVG}</div>
      <span class="card-brand">${perfume.marca}</span>
      <h3>${perfume.nombre}</h3>
      <span class="card-price">${formatoPrecio(perfume.precio)}</span>
      <button class="btn btn-dark btn-block" type="button" data-id="${perfume.id}" data-presentacion="${perfume.presentacion[0]}">Agregar</button>
      <a class="card-link" href="detalle.html?id=${perfume.id}">Ver detalle</a>
    </article>`;
}

// ---------- Destacados: carga el JSON y arma el carrusel ----------
async function cargarDestacados() {
  const pista = document.getElementById('destacados');
  if (!pista) return; // esta página no tiene carrusel

  try {
    const respuesta = await fetch('data/perfumes.json');
    if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
    const perfumes = await respuesta.json();

    const destacados = perfumes.filter(p => p.destacado);
    pista.innerHTML = destacados.map(crearTarjeta).join('');

    // Botones "Agregar" de las tarjetas
    pista.addEventListener('click', evento => {
      const boton = evento.target.closest('button[data-id]');
      if (!boton) return;
      agregarAlCarrito(Number(boton.dataset.id), Number(boton.dataset.presentacion));
      boton.textContent = 'Agregado ✓';
      setTimeout(() => { boton.textContent = 'Agregar'; }, 1200);
    });

    iniciarCarrusel(pista);
  } catch (error) {
    pista.innerHTML = '<p class="msg">No se pudieron cargar los perfumes.</p>';
    console.error('Error al cargar perfumes.json:', error);
  }
}

function iniciarCarrusel(pista) {
  const anterior = document.getElementById('prev');
  const siguiente = document.getElementById('next');
  const puntos = document.getElementById('dots');

  // Una "página" del carrusel es lo que cabe a la vista de una vez
  function totalPaginas() {
    return Math.max(1, Math.round(pista.scrollWidth / pista.clientWidth));
  }
  function paginaActual() {
    return Math.round(pista.scrollLeft / pista.clientWidth);
  }
  function irAPagina(numero) {
    pista.scrollTo({ left: numero * pista.clientWidth });
  }

  function dibujarPuntos() {
    puntos.innerHTML = '';
    for (let i = 0; i < totalPaginas(); i++) {
      const punto = document.createElement('button');
      punto.type = 'button';
      punto.className = 'dot';
      punto.setAttribute('aria-label', 'Ir a la página ' + (i + 1));
      punto.addEventListener('click', () => irAPagina(i));
      puntos.appendChild(punto);
    }
    marcarPunto();
  }
  function marcarPunto() {
    const actual = paginaActual();
    puntos.querySelectorAll('.dot').forEach((punto, i) => {
      punto.classList.toggle('active', i === actual);
    });
  }

  anterior.addEventListener('click', () => irAPagina(Math.max(0, paginaActual() - 1)));
  siguiente.addEventListener('click', () => irAPagina(Math.min(totalPaginas() - 1, paginaActual() + 1)));
  pista.addEventListener('scroll', marcarPunto); // también funciona al deslizar con el dedo
  window.addEventListener('resize', dibujarPuntos);

  dibujarPuntos();
}

// ---------- Ubicación y contacto (solo en Inicio) ----------
let tienda = null; // datos de la tienda, leídos de data/tienda.xml

// Lee tienda.xml con XMLHttpRequest y lo recorre con DOMParser
function cargarTienda() {
  const lista = document.getElementById('tienda-datos');
  if (!lista) return; // esta página no tiene la sección

  const peticion = new XMLHttpRequest();
  peticion.open('GET', 'data/tienda.xml');
  peticion.onload = () => {
    if (peticion.status !== 200) return mostrarErrorTienda(lista);

    const xml = new DOMParser().parseFromString(peticion.responseText, 'application/xml');
    const dato = nombre => xml.getElementsByTagName(nombre)[0].textContent;

    tienda = {
      latitud: parseFloat(dato('latitud')),
      longitud: parseFloat(dato('longitud'))
    };

    lista.innerHTML = `
      <dt>Dirección</dt><dd>${dato('direccion')}, ${dato('ciudad')}</dd>
      <dt>Horario</dt><dd>${dato('horario')}</dd>
      <dt>Teléfono</dt><dd>${dato('telefono')}</dd>
      <dt>Correo</dt><dd>${dato('correo')}</dd>`;

    // Mapa de OpenStreetMap centrado en la tienda
    const d = 0.004;
    const caja = [tienda.longitud - d, tienda.latitud - d, tienda.longitud + d, tienda.latitud + d].join('%2C');
    document.getElementById('mapa').src =
      `https://www.openstreetmap.org/export/embed.html?bbox=${caja}&layer=mapnik&marker=${tienda.latitud}%2C${tienda.longitud}`;
  };
  peticion.onerror = () => mostrarErrorTienda(lista);
  peticion.send();
}

function mostrarErrorTienda(lista) {
  lista.innerHTML = '<dt>Dirección</dt><dd>No se pudieron cargar los datos de la tienda.</dd>';
}

// Distancia en kilómetros entre dos coordenadas (fórmula de Haversine)
function distanciaKm(lat1, lon1, lat2, lon2) {
  const rad = grados => grados * Math.PI / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
            Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function iniciarDistancia() {
  const boton = document.getElementById('btn-distancia');
  const salida = document.getElementById('distancia');
  if (!boton) return;

  boton.addEventListener('click', () => {
    if (!navigator.geolocation) {
      salida.textContent = 'Tu navegador no permite obtener la ubicación.';
      return;
    }
    if (!tienda) {
      salida.textContent = 'Los datos de la tienda aún no se cargan.';
      return;
    }
    salida.textContent = 'Obteniendo tu ubicación…';
    navigator.geolocation.getCurrentPosition(
      posicion => {
        const km = distanciaKm(posicion.coords.latitude, posicion.coords.longitude, tienda.latitud, tienda.longitud);
        salida.textContent = `Estás a ${km.toFixed(1)} km de la tienda.`;
      },
      () => { salida.textContent = 'No pudimos obtener tu ubicación. Revisa el permiso del navegador.'; }
    );
  });
}

// Formulario de contacto: el navegador valida los campos; el envío es una simulación
function iniciarContacto() {
  const formulario = document.getElementById('form-contacto');
  if (!formulario) return;

  formulario.addEventListener('submit', evento => {
    evento.preventDefault(); // no se envía a ningún servidor
    const nombre = formulario.elements.nombre.value.trim();
    document.getElementById('estado-contacto').textContent =
      `Gracias, ${nombre}. Tu mensaje fue enviado (simulación).`;
    formulario.reset();
  });
}

// ---------- Inicio ----------
document.addEventListener('DOMContentLoaded', () => {
  actualizarContador();
  cargarDestacados();
  cargarTienda();
  iniciarDistancia();
  iniciarContacto();
});
