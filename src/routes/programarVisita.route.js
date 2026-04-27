const { getAll, create, getOne, remove, update, getPromotoresDisponibles, cambiarEstado } = require('../controllers/programarVisita.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerProgramarVisita = express.Router();

// Rutas especiales (deben ir antes de /:id)
routerProgramarVisita.get('/promotores-disponibles', verifyJWT, getPromotoresDisponibles);

routerProgramarVisita.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, create);

routerProgramarVisita.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, update);

routerProgramarVisita.patch('/:id/estado', verifyJWT, cambiarEstado);

module.exports = routerProgramarVisita;