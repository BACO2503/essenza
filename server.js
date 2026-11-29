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
const rutasPedidos = require('./routes/pedidos');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());                        // permite leer JSON en las peticiones
app.use('/api/perfumes', rutasPerfumes);        // API: lista de perfumes
app.use('/api/pedidos', rutasPedidos);          // API: guardar pedidos

// Cualquier otra dirección /api/... no existe: responde en JSON, no en HTML
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Ruta de la API no encontrada' });
});

app.use(express.static(path.join(__dirname, 'public'))); // páginas, CSS y JS

// Errores de la API (por ejemplo, un JSON mal formado) también en JSON
app.use((error, req, res, next) => {
  if (!req.path.startsWith('/api')) return next(error);
  const estado = error.status || 500;
  res.status(estado).json({ error: estado === 400 ? 'Los datos enviados no son válidos' : 'Error del servidor' });
});

app.listen(PORT, (error) => {
  // En Express 5, si el puerto ya está ocupado el error llega aquí en vez de lanzarse
  if (error) {
    console.error(error.code === 'EADDRINUSE'
      ? `El puerto ${PORT} ya está en uso: probablemente Essenza ya está corriendo en otra terminal.`
      : `No se pudo iniciar el servidor: ${error.message}`);
    process.exit(1);
  }
  console.log(`Essenza en http://localhost:${PORT}`);
  if (!process.env.MONGODB_URI) {
    console.warn('Aviso: falta MONGODB_URI en .env, la API no tendrá base de datos.');
  }
});
