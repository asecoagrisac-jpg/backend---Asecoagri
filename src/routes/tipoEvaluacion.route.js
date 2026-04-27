const { getAll, create, getOne, remove, update } = require('../controllers/tipoEvaluacion.controller');
const express = require('express');

const reouterTipoEvaluacion = express.Router();

reouterTipoEvaluacion.route('/')
    .get(getAll)
    .post(create);

reouterTipoEvaluacion.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = reouterTipoEvaluacion;