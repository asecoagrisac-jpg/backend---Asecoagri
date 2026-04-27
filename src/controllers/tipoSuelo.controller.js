const catchError = require('../utils/catchError');
const TipoSuelo = require('../models/TipoSuelo');

const getAll = catchError(async(req, res) => {
    const results = await TipoSuelo.findAll();
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;
    const result = Array.isArray(data)
        ? await TipoSuelo.bulkCreate(data)
        : await TipoSuelo.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await TipoSuelo.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await TipoSuelo.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await TipoSuelo.update(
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