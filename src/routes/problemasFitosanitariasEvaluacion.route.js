const { getAll, create, getOne, remove, update } = require('../controllers/problemasFitosanitariasEvaluacion.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerProblemasFitosanitariasEvaluacion = express.Router();

routerProblemasFitosanitariasEvaluacion.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerProblemasFitosanitariasEvaluacion.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, update);

module.exports = routerProblemasFitosanitariasEvaluacion;