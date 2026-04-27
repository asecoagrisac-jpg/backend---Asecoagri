const { getAll, create, getOne, remove, update } = require('../controllers/cultivos.controller');
const express = require('express');

const routerCultivos = express.Router();

routerCultivos.route('/')
    .get(getAll)
    .post(create);

routerCultivos.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerCultivos;