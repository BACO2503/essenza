// ==========================================================
// Essenza · Página de Inicio
// (necesita comun.js cargado antes)
// ==========================================================

// ---------- Destacados: carga el JSON y arma el carrusel ----------
async function cargarDestacados() {
  const pista = document.getElementById('destacados');
  if (!pista) return; // esta página no tiene carrusel

  try {
    const perfumes = await obtenerPerfumes();

    const destacados = perfumes.filter(p => p.destacado);
    pista.innerHTML = destacados.map(crearTarjeta).join('');

    activarBotonesAgregar(pista);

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

// ---------- Categorías: muestra un perfume representativo de cada una ----------
const PERFUMES_CATEGORIA = {
  hombre: 1, // Noche Ámbar
  mujer: 3,  // Flor de Luna
  unisex: 10 // Té Verde
};

async function cargarCategorias() {
  const tarjetas = document.querySelectorAll('.categories .category');
  if (!tarjetas.length) return;

  try {
    const perfumes = await obtenerPerfumes();

    tarjetas.forEach(tarjeta => {
      let genero = '';
      if (tarjeta.classList.contains('cat-hombre')) genero = 'hombre';
      else if (tarjeta.classList.contains('cat-mujer')) genero = 'mujer';
      else if (tarjeta.classList.contains('cat-unisex')) genero = 'unisex';

      const idElegido = PERFUMES_CATEGORIA[genero];
      const perfume =
        perfumes.find(p => p.id === idElegido) ||
        perfumes.find(p => p.genero === genero);

      if (!perfume || tarjeta.querySelector('.category-bg')) return;

      const img = document.createElement('img');
      img.className = 'category-bg';
      img.src = rutaFoto(perfume, 1);
      img.alt = perfume.nombre;
      img.loading = 'lazy';
      img.onerror = () => img.remove();

      tarjeta.prepend(img);
    });
  } catch (error) {
    console.warn('No se pudieron cargar las imágenes de categoría:', error);
  }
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

// ---------- Arranque ----------
document.addEventListener('DOMContentLoaded', () => {
  cargarDestacados();
  cargarCategorias();
  cargarTienda();
  iniciarDistancia();
  iniciarContacto();
});