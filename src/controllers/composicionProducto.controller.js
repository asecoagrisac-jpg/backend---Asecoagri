const catchError = require('../utils/catchError');
const ComposicionProducto = require('../models/ComposicionProducto');

const getAll = catchError(async(req, res) => {
    const results = await ComposicionProducto.findAll();
    return res.json(results);
});

const create = catchError(async (req, res) => {
  const data = req.body;

  // Si recibes un array, usa bulkCreate
  if (Array.isArray(data)) {
    const result = await ComposicionProducto.bulkCreate(data);
    return res.status(201).json(result);
  }

  // Si es un solo objeto
  const result = await ComposicionProducto.create(data);
  return res.status(201).json(result);
});


const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ComposicionProducto.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await ComposicionProducto.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ComposicionProducto.update(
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