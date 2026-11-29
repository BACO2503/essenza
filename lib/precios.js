// ==========================================================
// Essenza · Reglas de precios (lado del servidor)
// IMPORTANTE: estas reglas deben ser iguales a las de
// public/js/comun.js, que las usa para mostrar el carrito.
// El servidor siempre recalcula: nunca confía en los precios
// que manda el navegador.
// ==========================================================

const FACTOR_PRESENTACION = { 50: 1, 100: 1.7 };
const TASA_IVA = 0.16;
const TASA_DESCUENTO = 0.10;
const CODIGO_DESCUENTO = 'ESSENZA10';

// El precio del JSON es el de 50 ml; las demás presentaciones usan un factor
function precioPorPresentacion(perfume, ml) {
  const factor = FACTOR_PRESENTACION[ml] || 1;
  return Math.round(perfume.precio * factor / 10) * 10;
}

function redondear(numero) {
  return Math.round(numero * 100) / 100; // dos decimales
}

function codigoValido(codigo) {
  return String(codigo || '').trim().toUpperCase() === CODIGO_DESCUENTO;
}

// subtotal -> descuento (si aplica) -> IVA sobre lo que queda -> total
function calcularResumen(subtotal, conDescuento) {
  const descuento = conDescuento ? redondear(subtotal * TASA_DESCUENTO) : 0;
  const iva = redondear((subtotal - descuento) * TASA_IVA);
  const total = redondear(subtotal - descuento + iva);
  return { subtotal: redondear(subtotal), descuento, iva, total };
}

module.exports = { precioPorPresentacion, codigoValido, calcularResumen };
