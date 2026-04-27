const { getAll, create, getOne, remove, update, getParametros, addParametros, updateParametros, removeParametro } = require('../controllers/etapasFisiologicas.controller');
const express = require('express');

const routerEtapasFisiologicas = express.Router();

routerEtapasFisiologicas.route('/')
    .get(getAll)
    .post(create);

routerEtapasFisiologicas.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

// Rutas para manejar relaciones con parámetros
routerEtapasFisiologicas.get('/:id/parametros', getParametros);
routerEtapasFisiologicas.post('/:id/parametros', addParametros);
routerEtapasFisiologicas.put('/:id/parametros', updateParametros);
routerEtapasFisiologicas.delete('/:id/parametros/:parametroId', removeParametro);

module.exports = routerEtapasFisiologicas;