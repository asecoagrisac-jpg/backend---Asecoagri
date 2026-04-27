const { getAll, create, getOne, remove, update, cambiarEtapa, aprobar, rechazar, cerrarProceso, updateParametrosEvaluados } = require('../controllers/evaluacionCampo.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerEvaluacionCampo = express.Router();

// Rutas públicas (requieren autenticación básica)
routerEvaluacionCampo.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerEvaluacionCampo.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, update);

routerEvaluacionCampo.route('/:id/cambiar-etapa')
    .put(verifyJWT, cambiarEtapa);

routerEvaluacionCampo.route('/:id/parametros')
    .put(verifyJWT, updateParametrosEvaluados);

// RUTAS DE APROBACIÓN (requieren rol supervisor/admin)
routerEvaluacionCampo.route('/:id/aprobar')
    .put(verifyJWT, aprobar);

routerEvaluacionCampo.route('/:id/rechazar')
    .put(verifyJWT, rechazar);

routerEvaluacionCampo.route('/:id/cerrar-proceso')
    .put(verifyJWT, cerrarProceso);

module.exports = routerEvaluacionCampo;