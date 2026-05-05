const catchError = require('../utils/catchError');
const GrupoParametrosSuelo = require('../models/GrupoParametrosSuelo');
const ParametroSuelo = require('../models/ParametroSuelo');

// Función auxiliar para validar rangos obligatorios
const validarRangosObligatorios = (param) => {
    const errores = [];
    const optimoMin = param.optimoMin;
    const optimoMax = param.optimoMax;

    if (optimoMin === null || optimoMin === undefined) {
        errores.push('El rango óptimo mínimo es obligatorio');
    }
    if (optimoMax === null || optimoMax === undefined) {
        errores.push('El rango óptimo máximo es obligatorio');
    }
    if (optimoMin !== null && optimoMax !== null && parseFloat(optimoMin) >= parseFloat(optimoMax)) {
        errores.push('El rango óptimo mínimo debe ser menor que el máximo');
    }

    return errores;
};

const getAll = catchError(async(req, res) => {
    const results = await GrupoParametrosSuelo.findAll({
        include: [{
            model: ParametroSuelo,
            as: 'parametros'
        }]
    });
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const result = await GrupoParametrosSuelo.create(req.body);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await GrupoParametrosSuelo.findByPk(id, {
        include: [{
            model: ParametroSuelo,
            as: 'parametros'
        }]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await GrupoParametrosSuelo.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await GrupoParametrosSuelo.update(
        req.body,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

// Endpoint especial para crear grupo + parámetros en una transacción
const createGrupoConParametros = catchError(async(req, res) => {
    const {
        grupoNombre,
        grupoCodigo,
        grupoDescripcion = null,
        parametros = []
    } = req.body;

    // Validar rangos obligatorios para cada parámetro
    const parametrosSinRangos = [];
    for (const param of parametros) {
        const errores = validarRangosObligatorios(param);
        if (errores.length > 0) {
            parametrosSinRangos.push({
                nombre: param.nombre,
                errores
            });
        }
    }

    if (parametrosSinRangos.length > 0) {
        const nombresParametros = parametrosSinRangos.map(p => p.nombre).join(', ');
        return res.status(400).json({
            message: `Los siguientes parámetros no tienen rangos configurados: ${nombresParametros}. Configure los rangos antes de guardar.`,
            parametrosSinRangos
        });
    }

    // Usar transacción para asegurar consistencia
    const sequelize = require('../utils/connection');
    const transaction = await sequelize.transaction();

    try {
        // 1. Crear el grupo
        const grupo = await GrupoParametrosSuelo.create({
            nombre: grupoNombre,
            codigo: grupoCodigo,
            descripcion: grupoDescripcion || null,
            activo: true
        }, { transaction });

        // 2. Crear los parámetros asociados
        const parametrosCreados = [];
        for (const param of parametros) {
            const parametroCreado = await ParametroSuelo.create({
                grupoId: grupo.id,
                nombre: param.nombre,
                unidad: param.unidad || '',
                categoria: param.categoria,
                tipo: param.tipo || 'suelo',
                subcategoria: param.subcategoria || null,
                orden: param.orden,
                descripcion: param.descripcion || null,
                // Rangos detallados
                criticoBajo: param.criticoBajo || null,
                aceptableBajoMin: param.aceptableBajoMin || null,
                aceptableBajoMax: param.aceptableBajoMax || null,
                optimoMin: param.optimoMin || null,
                optimoMax: param.optimoMax || null,
                aceptableAltoMin: param.aceptableAltoMin || null,
                aceptableAltoMax: param.aceptableAltoMax || null,
                criticoAlto: param.criticoAlto || null,
                requerido: param.requerido || false,
                activo: param.activo !== false
            }, { transaction });
            
            parametrosCreados.push(parametroCreado);
        }

        await transaction.commit();

        // Devolver el grupo con sus parámetros
        const resultado = await GrupoParametrosSuelo.findByPk(grupo.id, {
            include: [{
                model: ParametroSuelo,
                as: 'parametros'
            }]
        });

        return res.status(201).json(resultado);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
});

// Endpoint especial para actualizar grupo + parámetros en una transacción
const updateGrupoConParametros = catchError(async(req, res) => {
    const { id } = req.params;

    const {
        nombre,
        codigo,
        descripcion,
        parametros = []
    } = req.body;

    // Validar rangos obligatorios para cada parámetro
    const parametrosSinRangos = [];
    for (const param of parametros) {
        const errores = validarRangosObligatorios(param);
        if (errores.length > 0) {
            parametrosSinRangos.push({
                nombre: param.nombre,
                errores
            });
        }
    }

    if (parametrosSinRangos.length > 0) {
        const nombresParametros = parametrosSinRangos.map(p => p.nombre).join(', ');
        return res.status(400).json({
            message: `Los siguientes parámetros no tienen rangos configurados: ${nombresParametros}. Configure los rangos antes de guardar.`,
            parametrosSinRangos
        });
    }

    // Usar transacción para asegurar consistencia
    const sequelize = require('../utils/connection');
    const transaction = await sequelize.transaction();

    try {
        // 1. Actualizar el grupo
        await GrupoParametrosSuelo.update({
            nombre,
            codigo,
            descripcion: descripcion || null
        }, {
            where: { id },
            transaction
        });

        // 2. Actualizar los parámetros asociados
        for (const param of parametros) {
            await ParametroSuelo.update({
                nombre: param.nombre,
                unidad: param.unidad || '',
                categoria: param.categoria,
                tipo: param.tipo || 'suelo',
                subcategoria: param.subcategoria || null,
                orden: param.orden,
                descripcion: param.descripcion || null,
                // Rangos detallados
                criticoBajo: param.criticoBajo || null,
                aceptableBajoMin: param.aceptableBajoMin || null,
                aceptableBajoMax: param.aceptableBajoMax || null,
                optimoMin: param.optimoMin || null,
                optimoMax: param.optimoMax || null,
                aceptableAltoMin: param.aceptableAltoMin || null,
                aceptableAltoMax: param.aceptableAltoMax || null,
                criticoAlto: param.criticoAlto || null,
                requerido: param.requerido || false,
                activo: param.activo !== false
            }, { 
                where: { id: param.id },
                transaction 
            });
        }

        await transaction.commit();

        // Devolver el grupo actualizado con sus parámetros
        const resultado = await GrupoParametrosSuelo.findByPk(id, {
            include: [{
                model: ParametroSuelo,
                as: 'parametros'
            }]
        });

        return res.json(resultado);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    createGrupoConParametros,
    updateGrupoConParametros
};