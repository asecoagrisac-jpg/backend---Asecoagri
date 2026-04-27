const catchError = require('../utils/catchError');
const Zona = require('../models/Zona');

const getAll = catchError(async(req, res) => {
    const results = await Zona.findAll();
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;
    const result = Array.isArray(data)
        ? await Zona.bulkCreate(data)
        : await Zona.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Zona.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await Zona.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Zona.update(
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