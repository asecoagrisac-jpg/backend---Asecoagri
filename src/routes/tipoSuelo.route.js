const { getAll, create, getOne, remove, update } = require('../controllers/tipoSuelo.controller');
const express = require('express');

const routerTipoSuelo = express.Router();

routerTipoSuelo.route('/')
    .get(getAll)
    .post(create);

routerTipoSuelo.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerTipoSuelo;