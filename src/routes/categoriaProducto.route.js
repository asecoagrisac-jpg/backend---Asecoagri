const { getAll, create, getOne, remove, update } = require('../controllers/categoriaProducto.controller');
const express = require('express');

const routerCategoriaProducto = express.Router();

routerCategoriaProducto.route('/')
    .get(getAll)
    .post(create);

routerCategoriaProducto.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerCategoriaProducto;