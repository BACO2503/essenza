// ==========================================================
// Essenza · Conexión a MongoDB
// ==========================================================
const { MongoClient } = require('mongodb');

let promesaCliente = null; // la conexión se abre una sola vez y se reutiliza

function obtenerCliente() {
  if (!process.env.MONGODB_URI) {
    return Promise.reject(new Error('Falta MONGODB_URI en el archivo .env'));
  }
  if (!promesaCliente) {
    const cliente = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    promesaCliente = cliente.connect().catch(error => {
      promesaCliente = null; // si falla, el próximo intento vuelve a probar
      throw error;
    });
  }
  return promesaCliente;
}

// Devuelve la base de datos "essenza" (o la que indique MONGODB_DB)
async function obtenerBD() {
  const cliente = await obtenerCliente();
  return cliente.db(process.env.MONGODB_DB || 'essenza');
}

async function cerrar() {
  if (promesaCliente) {
    const cliente = await promesaCliente;
    await cliente.close();
    promesaCliente = null;
  }
}

module.exports = { obtenerBD, cerrar };
