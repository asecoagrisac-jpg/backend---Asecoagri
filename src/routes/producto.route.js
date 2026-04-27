const { getAll, create, getOne, remove, update } = require('../controllers/producto.controller');
const express = require('express');

const routeProducto = express.Router();

routeProducto.route('/')
    .get(getAll)
    .post(create);

routeProducto.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routeProducto;