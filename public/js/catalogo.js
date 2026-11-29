// ==========================================================
// Essenza · Catálogo: filtros, búsqueda, orden y paginación
// (necesita comun.js cargado antes)
// ==========================================================

const POR_PAGINA = 12;

let perfumes = [];     // todos los perfumes del JSON
let paginaActual = 1;  // página que se está viendo

// Elementos de la página
const lista = document.getElementById('lista');
const formFiltros = document.getElementById('filtros');
const busqueda = document.getElementById('busqueda');
const orden = document.getElementById('orden');
const precioMin = document.getElementById('precio-min');
const precioMax = document.getElementById('precio-max');
const conteo = document.getElementById('conteo');
const paginacion = document.getElementById('paginacion');

// Quita acentos y mayúsculas para comparar textos ("Ámbar" = "ambar")
function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// ---------- 1. Leer lo que eligió el usuario ----------
function valoresMarcados(nombre) {
  return [...formFiltros.querySelectorAll(`input[name="${nombre}"]:checked`)].map(c => c.value);
}

function leerFiltros() {
  return {
    generos: valoresMarcados('genero'),
    familias: valoresMarcados('familia'),
    min: precioMin.value === '' ? 0 : Number(precioMin.value),
    max: precioMax.value === '' ? Infinity : Number(precioMax.value),
    texto: normalizar(busqueda.value.trim())
  };
}

// ---------- 2. Filtrar y ordenar ----------
function filtrar(todos, f) {
  return todos.filter(p =>
    (f.generos.length === 0 || f.generos.includes(p.genero)) &&
    (f.familias.length === 0 || f.familias.includes(p.familia)) &&
    p.precio >= f.min &&
    p.precio <= f.max &&
    (f.texto === '' || normalizar(p.nombre + ' ' + p.marca).includes(f.texto))
  );
}

function ordenar(resultado, criterio) {
  const copia = [...resultado]; // no se altera la lista original
  if (criterio === 'precio-asc') copia.sort((a, b) => a.precio - b.precio);
  else if (criterio === 'precio-desc') copia.sort((a, b) => b.precio - a.precio);
  else copia.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return copia;
}

// ---------- 3. Dibujar ----------
function mostrar() {
  const resultado = ordenar(filtrar(perfumes, leerFiltros()), orden.value);

  const totalPaginas = Math.max(1, Math.ceil(resultado.length / POR_PAGINA));
  if (paginaActual > totalPaginas) paginaActual = totalPaginas;

  const inicio = (paginaActual - 1) * POR_PAGINA;
  const visibles = resultado.slice(inicio, inicio + POR_PAGINA);

  lista.innerHTML = visibles.length
    ? visibles.map(crearTarjeta).join('')
    : '<p class="msg">No hay perfumes con esos filtros.</p>';

  conteo.textContent = `Mostrando ${visibles.length} de ${resultado.length}`;
  dibujarPaginacion(totalPaginas);
}

function dibujarPaginacion(total) {
  if (total <= 1) {
    paginacion.innerHTML = '';
    return;
  }
  let html = `<button type="button" data-pagina="${paginaActual - 1}" ${paginaActual === 1 ? 'disabled' : ''} aria-label="Página anterior">&lt;</button>`;
  for (let n = 1; n <= total; n++) {
    html += `<button type="button" data-pagina="${n}" ${n === paginaActual ? 'aria-current="page" class="active"' : ''}>${n}</button>`;
  }
  html += `<button type="button" data-pagina="${paginaActual + 1}" ${paginaActual === total ? 'disabled' : ''} aria-label="Página siguiente">&gt;</button>`;
  paginacion.innerHTML = html;
}

// Cada vez que cambia un filtro se vuelve a la página 1
function refrescar() {
  paginaActual = 1;
  mostrar();
}

// ---------- 4. Familias olfativas: se generan desde los datos ----------
function crearFamilias() {
  const familias = [...new Set(perfumes.map(p => p.familia))].sort((a, b) => a.localeCompare(b, 'es'));
  document.getElementById('familias').innerHTML = familias
    .map(f => `<label class="check"><input type="checkbox" name="familia" value="${f}"> ${f}</label>`)
    .join('');
}

// ---------- 5. Eventos ----------
function activarEventos() {
  formFiltros.addEventListener('change', refrescar);   // casillas
  precioMin.addEventListener('input', refrescar);      // precios mientras se escribe
  precioMax.addEventListener('input', refrescar);
  busqueda.addEventListener('input', refrescar);       // búsqueda mientras se escribe
  orden.addEventListener('change', refrescar);

  document.getElementById('limpiar').addEventListener('click', () => {
    formFiltros.reset();
    busqueda.value = '';
    refrescar();
  });

  paginacion.addEventListener('click', evento => {
    const boton = evento.target.closest('button[data-pagina]');
    if (!boton || boton.disabled) return;
    paginaActual = Number(boton.dataset.pagina);
    mostrar();
    lista.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  activarBotonesAgregar(lista);
  activarVoz();
}

// Búsqueda por voz (solo en navegadores que la incluyen, como Chrome)
function activarVoz() {
  const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
  const boton = document.getElementById('voz');
  if (!Reconocimiento) return; // el botón sigue oculto

  boton.hidden = false;
  boton.addEventListener('click', () => {
    const reconocimiento = new Reconocimiento();
    reconocimiento.lang = 'es-MX';
    boton.textContent = 'Escuchando…';
    reconocimiento.onresult = evento => {
      busqueda.value = evento.results[0][0].transcript;
      refrescar();
    };
    reconocimiento.onend = () => { boton.textContent = 'Voz'; };
    reconocimiento.onerror = () => { boton.textContent = 'Voz'; };
    reconocimiento.start();
  });
}

// ---------- 6. Datos que llegan en la dirección (?genero=hombre&q=cedro) ----------
function aplicarParametrosDeLaDireccion() {
  const params = new URLSearchParams(location.search);

  const genero = params.get('genero');
  if (genero) {
    const casilla = formFiltros.querySelector(`input[name="genero"][value="${genero}"]`);
    if (casilla) casilla.checked = true;
  }

  const q = params.get('q');
  if (q) {
    busqueda.value = q;
    document.getElementById('q-encabezado').value = q;
  }
}

// ---------- Arranque ----------
document.addEventListener('DOMContentLoaded', async () => {
  try {
    perfumes = await obtenerPerfumes();
    crearFamilias();
    aplicarParametrosDeLaDireccion();
    activarEventos();
    mostrar();
  } catch (error) {
    lista.innerHTML = '<p class="msg">No se pudieron cargar los perfumes.</p>';
    console.error('Error al cargar perfumes.json:', error);
  }
});
