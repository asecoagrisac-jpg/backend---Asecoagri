const { getAll, create, getOne, remove, update } = require('../controllers/cliente.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerCliente = express.Router();

routerCliente.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerCliente.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, update);

module.exports = routerCliente;