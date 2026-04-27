const catchError = require('../utils/catchError');
const Productos = require('../models/Productos');
const Categorias = require('../models/CategoriasProductos');
const Subcategorias = require('../models/SubcategoriasProductos');
const Composicion = require('../models/ComposicionProducto');

// Importar las asociaciones
require('../models/Index');

const getAll = catchError(async(req, res) => {
    const results = await Productos.findAll({
        include: [
            {
                model: Categorias,
                attributes: ['id', 'nombre']
            },
            {
                model: Subcategorias,
                attributes: ['id', 'nombre']
            },
            {
                model: Composicion,
                as: 'composicionProductos',
                through: {
                    attributes: ['pureza', 'compuestoTotal']
                }
            }
        ]
    });
    return res.json(results);
});

const create = catchError(async (req, res) => {
  const data = req.body;

  // Si es un array, usa bulkCreate
  if (Array.isArray(data)) {
    const result = await Productos.bulkCreate(data);
    return res.status(201).json(result);
  }

  // Si es un solo objeto, usa create
  const result = await Productos.create(data);
  return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Productos.findByPk(id, {
        include: [
            {
                model: Categorias,
                attributes: ['id', 'nombre']
            },
            {
                model: Subcategorias,
                attributes: ['id', 'nombre']
            },
            {
                model: Composicion,
                as: 'composicionProductos',
                through: {
                    attributes: ['pureza', 'compuestoTotal']
                }
            }
        ]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await Productos.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Productos.update(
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