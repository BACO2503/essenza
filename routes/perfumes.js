// ==========================================================
// Essenza · API de perfumes   (GET /api/perfumes)
// ==========================================================
const express = require('express');
const { obtenerBD } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const bd = await obtenerBD();
    const documentos = await bd.collection('perfume').find().sort({ _id: 1 }).toArray();

    // En MongoDB el identificador se llama _id; el sitio lo usa como "id"
    res.json(documentos.map(({ _id, ...resto }) => ({ id: _id, ...resto })));
  } catch (error) {
    console.error('Error en GET /api/perfumes:', error.message);
    res.status(503).json({ error: 'Base de datos no disponible' });
  }
});

module.exports = router;
