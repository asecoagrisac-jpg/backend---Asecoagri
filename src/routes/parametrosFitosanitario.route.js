const { getAll, getAllIncludingDeleted, create, getOne, remove, update, updateWithAssociations } = require('../controllers/parametrosFitosanitario.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerParametroFitosanitario = express.Router();

routerParametroFitosanitario.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerParametroFitosanitario.get('/all', verifyJWT, getAllIncludingDeleted);

routerParametroFitosanitario.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, update);

// Ruta para actualizar con asociaciones
routerParametroFitosanitario.put('/associations/:id', verifyJWT, updateWithAssociations);

module.exports = routerParametroFitosanitario;
