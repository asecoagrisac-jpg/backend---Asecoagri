const catchError = require('../utils/catchError');
const CategoriasProductos = require('../models/CategoriasProductos');

const getAll = catchError(async(req, res) => {
    const results = await CategoriasProductos.findAll();
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;

    // Si es un array, usa bulkCreate
    if (Array.isArray(data)) {
        const result = await CategoriasProductos.bulkCreate(data);
        return res.status(201).json(result);
    }

    // Si es un solo objeto, usa create
    const result = await CategoriasProductos.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await CategoriasProductos.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await CategoriasProductos.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await CategoriasProductos.update(
        req.body,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update
}