const { getAll, create, getOne, remove, update } = require('../controllers/tipoProblemasFitosanitarios.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerTipoProblemaFitosanitario = express.Router();

routerTipoProblemaFitosanitario.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerTipoProblemaFitosanitario.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, update);

module.exports = routerTipoProblemaFitosanitario;
