const { getAll, create, getOne, remove, update, checkLastParameter } = require('../controllers/parametroSuelo.controller');
const express = require('express');

const routerParametroSuelo = express.Router();

routerParametroSuelo.route('/')
    .get(getAll)
    .post(create);

routerParametroSuelo.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

routerParametroSuelo.route('/:id/check-last')
    .get(checkLastParameter);

module.exports = routerParametroSuelo;