const { getAll, create, getOne, remove, update } = require('../controllers/tipoVisita');
const express = require('express');

const routerTipoVisita = express.Router();

routerTipoVisita.route('/')
    .get(getAll)
    .post(create);

routerTipoVisita.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerTipoVisita;