const catchError = require('../utils/catchError');
const ParametroSuelo = require('../models/ParametroSuelo');
const GrupoParametrosSuelo = require('../models/GrupoParametrosSuelo');

const getAll = catchError(async(req, res) => {
    const results = await ParametroSuelo.findAll({
        include: [{
            model: GrupoParametrosSuelo,
            as: 'grupo',
            attributes: ['id', 'nombre', 'codigo']
        }]
    });
    return res.json(results);
});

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

const create = catchError(async(req, res) => {
    const data = req.body;

    // Si es un array, insertar varios registros
    if (Array.isArray(data)) {
        if (data.length === 0) {
            return res.status(400).json({ message: 'El array de ParametroSuelo está vacío' });
        }

        // Validar rangos obligatorios para cada parámetro
        for (let i = 0; i < data.length; i++) {
            const errores = validarRangosObligatorios(data[i]);
            if (errores.length > 0) {
                return res.status(400).json({
                    message: `Error en parámetro "${data[i].nombre || i + 1}": ${errores.join(', ')}`,
                    errores
                });
            }
        }

        const results = await ParametroSuelo.bulkCreate(data, { validate: true });
        return res.status(201).json(results);
    }

    // Si es un solo objeto, validar rangos
    const errores = validarRangosObligatorios(data);
    if (errores.length > 0) {
        return res.status(400).json({
            message: `Los rangos son obligatorios: ${errores.join(', ')}`,
            errores
        });
    }

    const result = await ParametroSuelo.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ParametroSuelo.findByPk(id, {
        include: [{
            model: GrupoParametrosSuelo,
            as: 'grupo',
            attributes: ['id', 'nombre', 'codigo']
        }]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    
    // Obtener el parámetro antes de eliminarlo
    const parametro = await ParametroSuelo.findByPk(id);
    if(!parametro) return res.sendStatus(404);
    
    const grupoId = parametro.grupoId;
    
    // Si tiene grupo, verificar cuántos parámetros tiene ese grupo
    let esUltimoParametro = false;
    let nombreGrupo = null;
    
    if(grupoId) {
        // Contar parámetros del grupo
        const totalParametros = await ParametroSuelo.count({
            where: { grupoId }
        });

        esUltimoParametro = totalParametros === 1;

        // Obtener nombre del grupo
        const grupo = await GrupoParametrosSuelo.findByPk(grupoId);
        nombreGrupo = grupo ? grupo.nombre : null;
    }

    // Eliminar el parámetro
    await ParametroSuelo.destroy({ where: {id} });

    // Si era el último parámetro, eliminar también el grupo
    if(esUltimoParametro && grupoId) {
        await GrupoParametrosSuelo.destroy({ where: {id: grupoId} });
        
        return res.json({
            message: 'Parámetro eliminado',
            grupoEliminado: true,
            grupoNombre: nombreGrupo
        });
    }
    
    return res.json({
        message: 'Parámetro eliminado',
        grupoEliminado: false
    });
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const data = req.body;

    // Validar rangos obligatorios
    const errores = validarRangosObligatorios(data);
    if (errores.length > 0) {
        return res.status(400).json({
            message: `Los rangos son obligatorios: ${errores.join(', ')}`,
            errores
        });
    }

    const result = await ParametroSuelo.update(
        data,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    const updated = await ParametroSuelo.findByPk(id, {
        include: [{
            model: GrupoParametrosSuelo,
            as: 'grupo',
            attributes: ['id', 'nombre', 'codigo']
        }]
    });
    return res.json(updated);
});

// Verificar si es el último parámetro del grupo
const checkLastParameter = catchError(async(req, res) => {
    const { id } = req.params;
    
    // Obtener el parámetro
    const parametro = await ParametroSuelo.findByPk(id);
    if(!parametro) return res.sendStatus(404);
    
    const grupoId = parametro.grupoId;
    
    if(!grupoId) {
        return res.json({
            esUltimoParametro: false,
            totalParametros: 0,
            nombreGrupo: null
        });
    }
    
    // Contar parámetros del grupo
    const totalParametros = await ParametroSuelo.count({
        where: { grupoId }
    });

    // Obtener info del grupo
    const grupo = await GrupoParametrosSuelo.findByPk(grupoId);
    
    return res.json({
        esUltimoParametro: totalParametros === 1,
        totalParametros,
        nombreGrupo: grupo ? grupo.nombre : null,
        codigoGrupo: grupo ? grupo.codigo : null
    });
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    checkLastParameter
}