const { getAll, create, getOne, remove, update } = require('../controllers/zona.controller');
const express = require('express');

const routerZona = express.Router();

routerZona.route('/')
    .get(getAll)
    .post(create);

routerZona.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = routerZona;