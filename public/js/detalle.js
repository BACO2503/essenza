// ==========================================================
// Essenza · Detalle de un perfume (detalle.html?id=3)
// (necesita comun.js cargado antes)
// ==========================================================

const contenedor = document.getElementById('detalle');

const NOMBRES_GENERO = { hombre: 'Hombre', mujer: 'Mujer', unisex: 'Unisex' };

// Lee el número de perfume de la dirección: detalle.html?id=3  ->  3
function leerId() {
  return Number(new URLSearchParams(location.search).get('id'));
}

// ---------- Piezas de la página ----------
function listaDeNotas(notas) {
  return notas.map(nota => `<li>${nota}</li>`).join('');
}

function crearTarjetaMini(perfume) {
  return `
    <a class="card card-mini" href="detalle.html?id=${perfume.id}">
      <div class="card-img" style="background:${perfume.color}">${fotoOFrasco(perfume)}</div>
      <h3>${perfume.nombre}</h3>
      <span class="card-price">${formatoPrecio(perfume.precio)}</span>
    </a>`;
}

// Sugeridos: primero los de la misma familia olfativa, luego los del mismo género
function elegirRelacionados(perfume, todos) {
  const otros = todos.filter(p => p.id !== perfume.id);
  const mismaFamilia = otros.filter(p => p.familia === perfume.familia);
  const mismoGenero = otros.filter(p => p.genero === perfume.genero && p.familia !== perfume.familia);
  return [...mismaFamilia, ...mismoGenero].slice(0, 4);
}

// ---------- Dibujar la página completa ----------
function dibujarDetalle(p, todos) {
  document.title = `${p.nombre} | Essenza`;
  document.getElementById('migas-nombre').textContent = p.nombre;

  // Tres variantes visuales usando la foto del perfume para mostrar las 3 miniaturas
  const variantes = [
    { color: p.color, clase: 'foto-vista-1' },
    { color: '#f3f1ed', clase: 'foto-vista-2' },
    { color: '#eae4da', clase: 'foto-vista-3' }
  ];

  const presentaciones = p.presentacion.map((ml, i) => `
    <label class="check">
      <input type="radio" name="presentacion" value="${ml}" ${i === 0 ? 'checked' : ''}> ${ml} ml
    </label>`).join('');

  const relacionados = elegirRelacionados(p, todos);

  contenedor.innerHTML = `
    <section class="product">

      <div class="gallery">
        <div class="gallery-main" id="imagen-principal" style="background:${variantes[0].color}" role="img" aria-label="Foto de ${p.nombre}">
          ${fotoOFrasco(p, 1)}
        </div>
        <div class="gallery-thumbs">
          ${variantes.map((v, i) => `
            <button type="button" class="thumb ${i === 0 ? 'active' : ''}" data-color="${v.color}" style="background:${v.color}" aria-label="Ver imagen ${i + 1}" aria-pressed="${i === 0}">
              <span class="thumb-frame ${v.clase}">${fotoOFrasco(p, 1)}</span>
            </button>`).join('')}
        </div>
      </div>

      <div class="product-info">
        <span class="card-brand">${p.marca}${p.nuevo ? ' · <span class="badge">Nuevo</span>' : ''}</span>
        <h1>${p.nombre}</h1>
        <p class="meta">${NOMBRES_GENERO[p.genero]} · ${p.familia}</p>
        <p class="price" id="precio">${formatoPrecio(precioPorPresentacion(p, p.presentacion[0]))}</p>
        <p>${p.descripcion}</p>

        <form id="form-compra">
          <fieldset>
            <legend>Presentación</legend>
            <div class="options">${presentaciones}</div>
          </fieldset>

          <label class="qty">Cantidad
            <input type="number" id="cantidad" min="1" max="10" value="1">
          </label>

          <div class="actions">
            <button class="btn btn-dark" type="submit">Agregar al carrito</button>
            <a class="btn btn-light" href="catalogo.html">Volver al catálogo</a>
          </div>
          <p class="form-status" id="estado-compra" aria-live="polite"></p>
        </form>
      </div>
    </section>

    <section class="tabs-section" aria-label="Más información">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" id="tab-descripcion" aria-controls="panel-descripcion" aria-selected="false">Descripción</button>
        <button type="button" role="tab" id="tab-notas" aria-controls="panel-notas" aria-selected="true" class="active">Notas olfativas</button>
        <button type="button" role="tab" id="tab-datos" aria-controls="panel-datos" aria-selected="false">Datos técnicos</button>
      </div>

      <div role="tabpanel" id="panel-descripcion" aria-labelledby="tab-descripcion" hidden>
        <p>${p.descripcion} Pertenece a la familia olfativa ${p.familia.toLowerCase()} y está pensado para ${p.genero === 'unisex' ? 'cualquier persona' : p.genero === 'hombre' ? 'hombre' : 'mujer'}.</p>
      </div>

      <div role="tabpanel" id="panel-notas" aria-labelledby="tab-notas">
        <div class="notes-grid">
          <div class="note"><h3>Notas de salida</h3><ul>${listaDeNotas(p.notas.salida)}</ul></div>
          <div class="note"><h3>Notas de corazón</h3><ul>${listaDeNotas(p.notas.corazon)}</ul></div>
          <div class="note"><h3>Notas de fondo</h3><ul>${listaDeNotas(p.notas.fondo)}</ul></div>
        </div>
      </div>

      <div role="tabpanel" id="panel-datos" aria-labelledby="tab-datos" hidden>
        <table class="data-table">
          <tbody>
            <tr><th scope="row">Marca</th><td>${p.marca}</td></tr>
            <tr><th scope="row">Género</th><td>${NOMBRES_GENERO[p.genero]}</td></tr>
            <tr><th scope="row">Familia olfativa</th><td>${p.familia}</td></tr>
            <tr><th scope="row">Presentaciones</th><td>${p.presentacion.map(ml => ml + ' ml').join(' y ')}</td></tr>
            <tr><th scope="row">Código</th><td>${String(p.id).padStart(4, '0')}</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="brand" aria-labelledby="t-marca">
      <h2 id="t-marca">Conoce la marca</h2>
      <iframe src="media/promo.mp4#t=1" title="Video de la marca ${p.marca}" loading="lazy" allowfullscreen></iframe>
      <p class="caption">Video de la marca (iframe)</p>
    </section>

    ${relacionados.length ? `
    <section class="related" aria-labelledby="t-relacionados">
      <h2 id="t-relacionados">También te puede gustar</h2>
      <div class="related-grid">${relacionados.map(crearTarjetaMini).join('')}</div>
    </section>` : ''}
  `;

  activarGaleria();
  activarCompra(p);
  activarPestanas();
}

// ---------- Eventos ----------
function activarGaleria() {
  const principal = document.getElementById('imagen-principal');
  contenedor.querySelectorAll('.thumb').forEach(miniatura => {
    miniatura.addEventListener('click', () => {
      principal.style.background = miniatura.dataset.color;
      principal.innerHTML = miniatura.innerHTML;   // la misma foto en grande
      contenedor.querySelectorAll('.thumb').forEach(m => {
        const activa = m === miniatura;
        m.classList.toggle('active', activa);
        m.setAttribute('aria-pressed', activa);
      });
    });
  });
}

function activarCompra(p) {
  const formulario = document.getElementById('form-compra');
  const precio = document.getElementById('precio');
  const cantidadInput = document.getElementById('cantidad');
  const estado = document.getElementById('estado-compra');

  const presentacionElegida = () => Number(formulario.elements.presentacion.value);

  // Al cambiar de presentación se actualiza el precio
  formulario.addEventListener('change', () => {
    precio.textContent = formatoPrecio(precioPorPresentacion(p, presentacionElegida()));
  });

  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    // La cantidad se mantiene entre 1 y 10
    const cantidad = Math.min(10, Math.max(1, parseInt(cantidadInput.value, 10) || 1));
    cantidadInput.value = cantidad;

    agregarAlCarrito(p.id, presentacionElegida(), cantidad);
    estado.textContent = `Se agregó al carrito: ${cantidad} × ${p.nombre} (${presentacionElegida()} ml).`;
  });
}

function activarPestanas() {
  const pestanas = [...contenedor.querySelectorAll('[role="tab"]')];

  pestanas.forEach(pestana => {
    pestana.addEventListener('click', () => {
      pestanas.forEach(otra => {
        const activa = otra === pestana;
        otra.setAttribute('aria-selected', activa);
        otra.classList.toggle('active', activa);
        document.getElementById(otra.getAttribute('aria-controls')).hidden = !activa;
      });
    });
  });
}

// ---------- Arranque ----------
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const todos = await obtenerPerfumes();
    const perfume = todos.find(p => p.id === leerId());

    if (!perfume) {
      document.title = 'Perfume no encontrado | Essenza';
      contenedor.innerHTML = `
        <p class="msg">No encontramos ese perfume.<br><a href="catalogo.html">Volver al catálogo</a></p>`;
      return;
    }
    dibujarDetalle(perfume, todos);
  } catch (error) {
    contenedor.innerHTML = '<p class="msg">No se pudo cargar el perfume.</p>';
    console.error('Error al cargar perfumes.json:', error);
  }
});