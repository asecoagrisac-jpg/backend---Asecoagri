const { Router } = require('express');
const router = Router();
const {
    getByEvaluacionId,
    getResumen,
    generarRecomendaciones,
    registrarEjecucion,
    omitirRecomendacion
} = require('../controllers/recomendacion.controller');
const verifyJWT = require('../utils/verifyJWT');

router.use(verifyJWT);

// Rutas por evaluación
router.get('/evaluacion/:evaluacionId', getByEvaluacionId);
router.get('/evaluacion/:evaluacionId/resumen', getResumen);
router.post('/evaluacion/:evaluacionId/generar', generarRecomendaciones);

// Rutas por recomendación individual
router.post('/:recomendacionId/ejecutar', registrarEjecucion);
router.patch('/:recomendacionId/omitir', omitirRecomendacion);

module.exports = router;
