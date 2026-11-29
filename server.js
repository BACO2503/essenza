// ==========================================================
// Essenza · Servidor (Node.js + Express)
// ==========================================================

// Carga las variables del archivo .env, si existe
try {
  process.loadEnvFile();
} catch (error) {
  // sin .env se usan las variables del sistema (así funciona en el hosting)
}

const express = require('express');
const path = require('path');
const rutasPerfumes = require('./routes/perfumes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());                        // permite leer JSON en las peticiones
app.use('/api/perfumes', rutasPerfumes);        // API: lista de perfumes
app.use(express.static(path.join(__dirname, 'public'))); // páginas, CSS y JS

app.listen(PORT, () => {
  console.log(`Essenza en http://localhost:${PORT}`);
  if (!process.env.MONGODB_URI) {
    console.warn('Aviso: falta MONGODB_URI en .env, la API no tendrá base de datos.');
  }
});
