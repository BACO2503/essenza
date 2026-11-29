// ==========================================================
// Essenza · Carga los perfumes de ejemplo en MongoDB
// Uso:  npm run seed
// (borra la colección "perfume" y la vuelve a llenar)
// ==========================================================
try {
  process.loadEnvFile();
} catch (error) {
  // sin .env se usan las variables del sistema
}

const fs = require('fs');
const path = require('path');
const { obtenerBD, cerrar } = require('../db');

async function cargar() {
  const ruta = path.join(__dirname, '..', 'public', 'data', 'perfumes.json');
  const perfumes = JSON.parse(fs.readFileSync(ruta, 'utf8'));

  const bd = await obtenerBD();
  const coleccion = bd.collection('perfume');

  await coleccion.deleteMany({});
  // El "id" del JSON pasa a ser el _id del documento
  await coleccion.insertMany(perfumes.map(({ id, ...resto }) => ({ _id: id, ...resto })));

  console.log(`Listo: ${perfumes.length} perfumes cargados en la base "${bd.databaseName}".`);
}

cargar()
  .catch(error => {
    console.error('No se pudo cargar:', error.message);
    process.exitCode = 1;
  })
  .finally(cerrar);
