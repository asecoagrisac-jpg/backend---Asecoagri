const { getAll, create, getOne, remove, update, updateProductCompositions } = require('../controllers/detalleComposiconProducto.controller');
const express = require('express');

const routerDetalleComposicionProducto = express.Router();

routerDetalleComposicionProducto.route('/')
    .get(getAll)
    .post(create);

// Ruta para actualizar todas las composiciones de un producto (debe ir antes de la ruta genérica)
routerDetalleComposicionProducto.put('/producto/:productoId', updateProductCompositions);

routerDetalleComposicionProducto.route('/:productoId/:composicionId')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerDetalleComposicionProducto;