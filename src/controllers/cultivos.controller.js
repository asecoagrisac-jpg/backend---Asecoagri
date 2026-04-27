const catchError = require('../utils/catchError');
const Cultivos = require('../models/Cultivos');

const getAll = catchError(async(req, res) => {
    const results = await Cultivos.findAll();
    return res.json(results);
});

const create = catchError(async (req, res) => {
    const data = req.body;

    // Si es un array, insertar varios registros
    if (Array.isArray(data)) {
        if (data.length === 0) {
            return res.status(400).json({ message: 'El array de cultivos está vacío' });
        }
        const results = await Cultivos.bulkCreate(data, { validate: true });
        return res.status(201).json(results);
    }

    // Si es un solo objeto
    const result = await Cultivos.create(data);
    return res.status(201).json(result);
});


const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Cultivos.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await Cultivos.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Cultivos.update(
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