const { getAll, create, getOne, remove, update } = require('../controllers/parcela.controller');
const { upload } = require('../middlewares/upload');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routeParcela = express.Router();

routeParcela.route('/')
    .get(verifyJWT, getAll)
    .post(verifyJWT, upload.single('foto'), create);

routeParcela.route('/:id')
    .get(verifyJWT, getOne)
    .delete(verifyJWT, remove)
    .put(verifyJWT, upload.single('foto'), update);

module.exports = routeParcela;