const { getAll, create, getOne, remove, update, login, logout } = require('../controllers/user.controller');
const express = require('express');
const verifyJWT = require('../utils/verifyJWT');

const routerUser = express.Router();

routerUser.route('/')
    .get(verifyJWT, getAll)
    .post(create);

routerUser.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

routerUser.post('/login', login);
routerUser.post('/logout', verifyJWT, logout);

module.exports = routerUser;