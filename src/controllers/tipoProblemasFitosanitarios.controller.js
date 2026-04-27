const catchError = require('../utils/catchError');
const TipoProblemaFilosanitarios = require('../models/TipoProblemasFilosanitarios');

const getAll = catchError(async(req, res) => {
    const results = await TipoProblemaFilosanitarios.findAll();
    return res.json(results);
});

const create = catchError(async (req, res) => {
    const data = req.body;

    // Si se recibe un array de objetos
    if (Array.isArray(data)) {
        const results = await TipoProblemaFilosanitarios.bulkCreate(data);
        return res.status(201).json(results);
    }

    // Si se recibe un solo objeto
    const result = await TipoProblemaFilosanitarios.create(data);
    return res.status(201).json(result);
});


const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await TipoProblemaFilosanitarios.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await TipoProblemaFilosanitarios.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await TipoProblemaFilosanitarios.update(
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