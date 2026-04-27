const catchError = require('../utils/catchError');
const ParametrosFitosanitarios = require('../models/ParametrosFitosanitarios');
const Productos = require('../models/Productos');
const Cultivos = require('../models/Cultivos');
const TipoProblemaFitosanitario = require('../models/TipoProblemasFilosanitarios');

// Importar las asociaciones
require('../models/Index');

const getAll = catchError(async(req, res) => {
    const results = await ParametrosFitosanitarios.findAll({
        include: [
            { model: Cultivos, as: 'cultivos' },
            { model: Productos, as: 'productosRecomendados' },
            { model: TipoProblemaFitosanitario, as: 'tipoProblema' }
        ]
    });
    return res.json(results);
});

const getAllIncludingDeleted = catchError(async(req, res) => {
    const results = await ParametrosFitosanitarios.findAll({
        paranoid: false,
        include: [
            { model: Cultivos, as: 'cultivos' },
            { model: Productos, as: 'productosRecomendados' },
            { model: TipoProblemaFitosanitario, as: 'tipoProblema' }
        ]
    });
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const { cultivoId, productoId, ...parametroData } = req.body;
    
    // Crear el parámetro fitosanitario
    const parametro = await ParametrosFitosanitarios.create(parametroData);
    
    // Asociar cultivos si se proporcionan
    if (cultivoId) {
        if (Array.isArray(cultivoId)) {
            await parametro.setCultivos(cultivoId);
        } else {
            await parametro.setCultivos([cultivoId]);
        }
    }
    
    // Asociar productos si se proporcionan
    if (productoId) {
        if (Array.isArray(productoId)) {
            await parametro.setProductosRecomendados(productoId);
        } else {
            await parametro.setProductosRecomendados([productoId]);
        }
    }
    
    // Obtener el parámetro con sus relaciones
    const result = await ParametrosFitosanitarios.findByPk(parametro.id, {
        include: [
            { model: Cultivos, as: 'cultivos' },
            { model: Productos, as: 'productosRecomendados' },
            { model: TipoProblemaFitosanitario, as: 'tipoProblema' }
        ]
    });

    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ParametrosFitosanitarios.findByPk(id, {
        include: [
            { model: Cultivos, as: 'cultivos' },
            { model: Productos, as: 'productosRecomendados' },
            { model: TipoProblemaFitosanitario, as: 'tipoProblema' }
        ]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await ParametrosFitosanitarios.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ParametrosFitosanitarios.update(
        req.body,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

// Actualizar parámetro con nuevas asociaciones
const updateWithAssociations = catchError(async(req, res) => {
    const { id } = req.params;
    const { cultivoId, productoId, ...parametroData } = req.body;
    
    // Actualizar datos del parámetro
    const [updatedRows] = await ParametrosFitosanitarios.update(
        parametroData,
        { where: { id } }
    );
    
    if (updatedRows === 0) return res.sendStatus(404);
    
    const parametro = await ParametrosFitosanitarios.findByPk(id);
    
    // Actualizar asociaciones con cultivos
    if (cultivoId) {
        if (Array.isArray(cultivoId)) {
            await parametro.setCultivos(cultivoId);
        } else {
            await parametro.setCultivos([cultivoId]);
        }
    }
    
    // Actualizar asociaciones con productos
    if (productoId) {
        if (Array.isArray(productoId)) {
            await parametro.setProductosRecomendados(productoId);
        } else {
            await parametro.setProductosRecomendados([productoId]);
        }
    }
    
    // Obtener el resultado con relaciones
    const result = await ParametrosFitosanitarios.findByPk(id, {
        include: [
            { model: Cultivos, as: 'cultivos' },
            { model: Productos, as: 'productosRecomendados' },
            { model: TipoProblemaFitosanitario, as: 'tipoProblema' }
        ]
    });

    return res.json(result);
});

module.exports = {
    getAll,
    getAllIncludingDeleted,
    create,
    getOne,
    remove,
    update,
    updateWithAssociations
}