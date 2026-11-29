// ==========================================================
// Essenza · API de pedidos   (POST /api/pedidos)
// Guarda un documento en "pedido" y uno por producto en
// "detalle_pedido", como en el diagrama entidad-relación.
// Los totales NO se guardan: se calculan (ver lib/precios.js).
// ==========================================================
const express = require('express');
const { obtenerBD } = require('../db');
const { precioPorPresentacion, codigoValido, calcularResumen } = require('../lib/precios');

const router = express.Router();

const MAX_PRODUCTOS = 50;   // renglones distintos en un pedido
const MAX_CANTIDAD = 10;    // piezas por renglón (igual que en el sitio)

// Error de datos mal escritos: responde 400 con un mensaje para la persona
class ErrorDeDatos extends Error {
  constructor(mensaje, campo) {
    super(mensaje);
    this.campo = campo;
  }
}

// ---------- Validación ----------
function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function validarCliente(datos) {
  const cliente = texto(datos?.cliente);
  const correo = texto(datos?.correo);
  const telefono = texto(datos?.telefono);
  const direccion = texto(datos?.direccion);

  if (cliente.length < 3 || cliente.length > 80) {
    throw new ErrorDeDatos('Escribe tu nombre completo (de 3 a 80 caracteres).', 'cliente');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 100) {
    throw new ErrorDeDatos('El correo no es válido.', 'correo');
  }
  if (!/^\d{10}$/.test(telefono)) {
    throw new ErrorDeDatos('El teléfono debe tener 10 dígitos.', 'telefono');
  }
  if (direccion.length < 5 || direccion.length > 200) {
    throw new ErrorDeDatos('Escribe tu dirección de entrega (de 5 a 200 caracteres).', 'direccion');
  }
  return { cliente, correo, telefono, direccion };
}

// Revisa la lista de productos y junta los renglones repetidos (mismo perfume y presentación)
function validarProductos(lista) {
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new ErrorDeDatos('El carrito está vacío.', 'productos');
  }
  if (lista.length > MAX_PRODUCTOS) {
    throw new ErrorDeDatos('El pedido tiene demasiados productos.', 'productos');
  }

  const renglones = new Map();
  for (const item of lista) {
    const { id, presentacion, cantidad } = item || {};
    if (!Number.isInteger(id) || !Number.isInteger(presentacion) ||
        !Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_CANTIDAD) {
      throw new ErrorDeDatos(`Cada producto necesita una cantidad entre 1 y ${MAX_CANTIDAD}.`, 'productos');
    }
    const clave = `${id}-${presentacion}`;
    const previo = renglones.get(clave);
    if (previo) {
      previo.cantidad = Math.min(MAX_CANTIDAD, previo.cantidad + cantidad);
    } else {
      renglones.set(clave, { id, presentacion, cantidad });
    }
  }
  return [...renglones.values()];
}

// ---------- POST /api/pedidos ----------
router.post('/', async (req, res) => {
  // 1. Revisar lo que mandó el navegador
  let cliente, renglones, conDescuento;
  try {
    cliente = validarCliente(req.body);
    renglones = validarProductos(req.body?.productos);

    const codigo = texto(req.body?.codigo);
    conDescuento = codigo !== '' && codigoValido(codigo);
    if (codigo !== '' && !conDescuento) {
      throw new ErrorDeDatos('El código de descuento no es válido.', 'codigo');
    }
  } catch (error) {
    if (error instanceof ErrorDeDatos) {
      return res.status(400).json({ error: error.message, campo: error.campo });
    }
    throw error;
  }

  // 2. Buscar los perfumes en la base y calcular con los precios reales
  let bd;
  let pedidoId = null;
  try {
    bd = await obtenerBD();

    const ids = [...new Set(renglones.map(r => r.id))];
    const perfumes = await bd.collection('perfume').find({ _id: { $in: ids } }).toArray();
    const porId = new Map(perfumes.map(p => [p._id, p]));

    const productos = renglones.map(r => {
      const perfume = porId.get(r.id);
      if (!perfume) {
        throw new ErrorDeDatos('Uno de los perfumes ya no está disponible.', 'productos');
      }
      if (!perfume.presentacion.includes(r.presentacion)) {
        throw new ErrorDeDatos(`${perfume.nombre} no tiene presentación de ${r.presentacion} ml.`, 'productos');
      }
      const precio = precioPorPresentacion(perfume, r.presentacion);
      return {
        id: r.id,
        nombre: perfume.nombre,
        marca: perfume.marca,
        presentacion: r.presentacion,
        precio,
        cantidad: r.cantidad,
        subtotal: precio * r.cantidad
      };
    });

    const subtotal = productos.reduce((suma, p) => suma + p.subtotal, 0);
    const resumen = { ...calcularResumen(subtotal, conDescuento), codigo: conDescuento ? 'ESSENZA10' : null };

    // 3. Guardar: primero el pedido y luego sus renglones
    const fecha = new Date();
    const pedido = await bd.collection('pedido').insertOne({ ...cliente, fecha });
    pedidoId = pedido.insertedId;

    await bd.collection('detalle_pedido').insertMany(
      productos.map(p => ({
        pedido_id: pedidoId,
        perfume_id: p.id,
        presentacion: p.presentacion,
        cantidad: p.cantidad
      }))
    );

    // 4. Responder con el pedido completo (el sitio lo muestra en JSON y XML)
    res.status(201).json({
      numero: String(pedidoId).slice(-6).toUpperCase(),
      fecha: fecha.toISOString(),
      cliente,
      productos,
      resumen
    });
  } catch (error) {
    if (error instanceof ErrorDeDatos) {
      return res.status(400).json({ error: error.message, campo: error.campo });
    }

    console.error('Error en POST /api/pedidos:', error.message);

    // Si se guardó el pedido pero fallaron sus renglones, se borra para no dejar pedidos vacíos
    if (pedidoId && bd) {
      try {
        await bd.collection('pedido').deleteOne({ _id: pedidoId });
      } catch (errorLimpieza) {
        console.error('No se pudo deshacer el pedido incompleto:', errorLimpieza.message);
      }
    }
    res.status(503).json({ error: 'No se pudo guardar el pedido. Intenta de nuevo en un momento.' });
  }
});

module.exports = router;
