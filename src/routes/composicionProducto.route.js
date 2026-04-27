const { getAll, create, getOne, remove, update } = require('../controllers/composicionProducto.controller');
const express = require('express');

const routerComposicionProducto = express.Router();

routerComposicionProducto.route('/')
    .get(getAll)
    .post(create);

routerComposicionProducto.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerComposicionProducto;