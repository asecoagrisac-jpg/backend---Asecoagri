const catchError = require('../utils/catchError');
const TipoVisita = require('../models/TipoVisita');

const getAll = catchError(async(req, res) => {
    const results = await TipoVisita.findAll();
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;
    const result = Array.isArray(data)
        ? await TipoVisita.bulkCreate(data)
        : await TipoVisita.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await TipoVisita.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await TipoVisita.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await TipoVisita.update(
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