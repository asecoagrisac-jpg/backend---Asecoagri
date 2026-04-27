const express = require('express');
const { serveFile, serveFileByKey } = require('../controllers/files.controller');

const router = express.Router();

// Ruta principal para URLs públicas por cliente y filename
router.get('/client/:clientId/:filename', serveFile);

// Ruta alternativa con key completa (acepta paths con barras)
router.get('/key/*', (req, res) => {
  console.log('🔍 [FILES-ROUTE] Request path:', req.path);
  console.log('🔍 [FILES-ROUTE] Full URL:', req.originalUrl);
  console.log('🔍 [FILES-ROUTE] Params:', req.params);
  
  // Extraer la key del path completo
  const key = req.params[0]; // El * captura todo después de /key/
  req.params.key = key;
  
  console.log('🔍 [FILES-ROUTE] Extracted key:', key);
  serveFileByKey(req, res);
});

module.exports = router;