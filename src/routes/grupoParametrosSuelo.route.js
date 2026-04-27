const { Router } = require('express');
const { 
    getAll, 
    create, 
    getOne, 
    remove, 
    update, 
    createGrupoConParametros,
    updateGrupoConParametros 
} = require('../controllers/grupoParametrosSuelo.controller');

const router = Router();

router.route('/')
    .get(getAll)
    .post(create);

// Endpoint especial para crear grupo + parámetros
router.route('/con-parametros')
    .post(createGrupoConParametros);

// Endpoint especial para actualizar grupo + parámetros
router.route('/:id/con-parametros')
    .put(updateGrupoConParametros);

router.route('/:id')
    .get(getOne)
    .delete(remove)
    .put(update);

module.exports = router;