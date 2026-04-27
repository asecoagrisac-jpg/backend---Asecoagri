const { Router } = require('express');
const router = Router();
const {
  getPlanByEvaluacionId,
  createOrUpdatePlan,
  addFase,
  updateEstadoPlan,
  deleteFase,
  updateAplicacion,
  getAllPlanes
} = require('../controllers/planFertilizacion.controller');
const verifyJWT = require('../utils/verifyJWT');

// Todas las rutas requieren autenticación
router.use(verifyJWT);

// Rutas principales
router.get('/', getAllPlanes);
router.get('/evaluacion/:evaluacionId', getPlanByEvaluacionId);
router.post('/evaluacion/:evaluacionId', createOrUpdatePlan);

// Rutas para planes específicos
router.patch('/plan/:planId/estado', updateEstadoPlan);

// Rutas para fases
router.post('/plan/:planId/fase', addFase);
router.delete('/fase/:faseId', deleteFase);

// Rutas para aplicaciones
router.patch('/aplicacion/:aplicacionId', updateAplicacion);

module.exports = router;
