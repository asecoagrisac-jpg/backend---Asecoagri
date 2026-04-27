const { getAll, create, getOne, update, destroy } = require('../controllers/parametroArquitecturaPlanta.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerParametroArquitecturaPlanta = express.Router();

routerParametroArquitecturaPlanta.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerParametroArquitecturaPlanta.route('/:id')
    .get(verifyJWT, getOne)
    .put(verifyJWT, update)
    .delete(verifyJWT, destroy);

module.exports = routerParametroArquitecturaPlanta;