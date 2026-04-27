const { getAll, create, getOne, remove, update } = require('../controllers/EtapaParametros.controller');
const express = require('express');

const routerEtapaParametro = express.Router();

routerEtapaParametro.route('/')
    .get(getAll)
    .post(create);

routerEtapaParametro.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerEtapaParametro;