const { getAll, create, getOne, remove, update } = require('../controllers/subCategoriaProducto.controller');
const express = require('express');

const routerSubCategoriaProducto = express.Router();

routerSubCategoriaProducto.route('/')
    .get(getAll)
    .post(create);

routerSubCategoriaProducto.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerSubCategoriaProducto;