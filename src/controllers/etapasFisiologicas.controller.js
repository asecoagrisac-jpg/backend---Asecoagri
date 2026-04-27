const catchError = require('../utils/catchError');
const EtapasFisiologicasCultivos = require('../models/EtapasFisiologicasCultivos');
const ParametroSuelo = require('../models/ParametroSuelo');
const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');
const EtapaParametro = require('../models/EtapaParametro');
const sequelize = require('../utils/connection');

// Importar las asociaciones
require('../models/Index');

const getAll = catchError(async(req, res) => {
    const results = await EtapasFisiologicasCultivos.findAll();
    
    // Obtener parámetros para cada etapa manualmente ya que no hay relación directa
    for (const etapa of results) {
        const etapaParametros = await EtapaParametro.findAll({
            where: { etapaId: etapa.id }
        });
        
        const parametros = [];
        
        for (const ep of etapaParametros) {
            // Buscar primero en parámetros de suelo
            let parametro = await ParametroSuelo.findByPk(ep.parametroId);
            if (parametro) {
                parametros.push({
                    ...parametro.toJSON(),
                    etapaParametro: { min: ep.min, max: ep.max }
                });
            } else {
                // Si no está en suelo, buscar en arquitectura
                parametro = await ParametroArquitecturaPlanta.findByPk(ep.parametroId);
                if (parametro) {
                    const paramData = parametro.toJSON();
                    parametros.push({
                        ...paramData,
                        // Normalizar campos para que coincidan con frontend
                        optimoMin: paramData.valor_min,
                        optimoMax: paramData.valor_max,
                        tipo: 'arquitectura', // Identificar como arquitectura
                        categoria: null, // No tiene categoría
                        subcategoria: 'estructura',
                        etapaParametro: { min: ep.min, max: ep.max }
                    });
                }
            }
        }
        
        etapa.dataValues.parametros = parametros;
    }
    
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;

    // Si es un array, usa bulkCreate
    if (Array.isArray(data)) {
        const result = await EtapasFisiologicasCultivos.bulkCreate(data);
        return res.status(201).json(result);
    }

    // Si es un solo objeto, auto-calcular orden si no se proporciona o si ya existe
    if (data.tipoCultivoId) {
        // Buscar el orden máximo para este tipoCultivoId
        const maxOrdenResult = await EtapasFisiologicasCultivos.findOne({
            where: { tipoCultivoId: data.tipoCultivoId },
            attributes: [[sequelize.fn('MAX', sequelize.col('orden')), 'maxOrden']]
        });

        const maxOrden = maxOrdenResult?.dataValues?.maxOrden || 0;
        
        // Si no se proporciona orden o si ya existe, usar el siguiente disponible
        if (!data.orden || data.orden <= maxOrden) {
            data.orden = maxOrden + 1;
            console.log(`🔄 Orden auto-calculado para tipoCultivoId ${data.tipoCultivoId}: ${data.orden}`);
        }
    }

    const result = await EtapasFisiologicasCultivos.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await EtapasFisiologicasCultivos.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await EtapasFisiologicasCultivos.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await EtapasFisiologicasCultivos.update(
        req.body,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

// Obtener parámetros de una etapa específica
const getParametros = catchError(async(req, res) => {
    const { id } = req.params;
    const etapa = await EtapasFisiologicasCultivos.findByPk(id);
    if(!etapa) return res.sendStatus(404);
    
    // Obtener parámetros manualmente
    const etapaParametros = await EtapaParametro.findAll({
        where: { etapaId: id }
    });
    
    const parametros = [];
    
    for (const ep of etapaParametros) {
        // Buscar primero en parámetros de suelo
        let parametro = await ParametroSuelo.findByPk(ep.parametroId);
        if (parametro) {
            parametros.push({
                ...parametro.toJSON(),
                etapaParametro: { min: ep.min, max: ep.max }
            });
        } else {
            // Si no está en suelo, buscar en arquitectura
            parametro = await ParametroArquitecturaPlanta.findByPk(ep.parametroId);
            if (parametro) {
                const paramData = parametro.toJSON();
                parametros.push({
                    ...paramData,
                    // Normalizar campos para que coincidan con frontend
                    optimoMin: paramData.valor_min,
                    optimoMax: paramData.valor_max,
                    tipo: 'arquitectura', // Identificar como arquitectura
                    categoria: null, // No tiene categoría
                    subcategoria: 'estructura',
                    etapaParametro: { min: ep.min, max: ep.max }
                });
            }
        }
    }
    
    const etapaWithParametros = {
        ...etapa.toJSON(),
        parametros: parametros
    };
    
    return res.json(etapaWithParametros);
});

// Asociar parámetros a una etapa
const addParametros = catchError(async(req, res) => {
    console.log('🔵 [BACKEND] addParametros - INICIO');
    const { id } = req.params;
    const { parametros } = req.body; // Array de {parametroId, min, max}
    
    console.log('📥 [BACKEND] Datos recibidos:');
    console.log('  - ID de etapa:', id);
    console.log('  - Body completo:', JSON.stringify(req.body, null, 2));
    console.log('  - Parámetros array:', parametros);
    console.log('  - Número de parámetros:', parametros?.length || 0);
    
    const etapa = await EtapasFisiologicasCultivos.findByPk(id);
    if(!etapa) {
        console.log('❌ [BACKEND] Etapa no encontrada con ID:', id);
        return res.sendStatus(404);
    }
    
    console.log('✅ [BACKEND] Etapa encontrada:', etapa.nombre);
    
    const associations = [];
    for (const param of parametros) {
        console.log('🔸 [BACKEND] Procesando parámetro:', {
            parametroId: param.parametroId,
            min: param.min,
            max: param.max,
            minType: typeof param.min,
            maxType: typeof param.max
        });
        
        // Validación
        if (param.min === null || param.min === undefined || param.max === null || param.max === undefined) {
            console.log('⚠️ [BACKEND] ADVERTENCIA: Valores null detectados');
        }
        
        // Verificar si es parámetro de arquitectura (solo para logging)
        const esArquitectura = await ParametroArquitecturaPlanta.findByPk(param.parametroId);
        
        if (esArquitectura) {
            console.log('🏗️ [BACKEND] Parámetro de ARQUITECTURA detectado:', param.parametroId);
        } else {
            console.log('🌱 [BACKEND] Parámetro de SUELO/CULTIVO:', param.parametroId);
        }
        
        // Usar solo parametroId para ambos tipos
        associations.push({
            etapaId: parseInt(id),
            parametroId: param.parametroId,
            min: param.min,
            max: param.max
        });
    }
    
    console.log('📊 [BACKEND] Asociaciones a crear:', associations);
    
    try {
        // Primero eliminar los existentes para evitar conflictos
        await EtapaParametro.destroy({
            where: { etapaId: parseInt(id) }
        });
        
        console.log('🧹 [BACKEND] Parámetros existentes eliminados para etapa:', id);
        
        // Crear los nuevos parámetros
        const result = await EtapaParametro.bulkCreate(associations);
        
        console.log('✅ [BACKEND] Parámetros creados exitosamente:', result.length);
        return res.status(201).json({ 
            message: 'Parámetros asociados exitosamente',
            count: result.length 
        });
    } catch (error) {
        console.error('❌ [BACKEND] Error al crear parámetros:', error);
        console.error('  - Mensaje:', error.message);
        console.error('  - Stack:', error.stack);
        throw error;
    }
});

// Actualizar parámetros de una etapa (reemplaza todos)
const updateParametros = catchError(async(req, res) => {
    const { id } = req.params;
    const { parametros } = req.body; // Array de {parametroId, min, max}
    
    const etapa = await EtapasFisiologicasCultivos.findByPk(id);
    if(!etapa) return res.sendStatus(404);
    
    // Eliminar todos los parámetros existentes
    await EtapaParametro.destroy({
        where: { etapaId: id }
    });
    
    // Crear los nuevos parámetros
    if (parametros && parametros.length > 0) {
        const associations = parametros.map(param => ({
            etapaId: id,
            parametroId: param.parametroId,
            min: param.min,
            max: param.max
        }));
        
        await EtapaParametro.bulkCreate(associations);
    }
    
    return res.json({ message: 'Parámetros actualizados exitosamente' });
});

// Eliminar parámetro de una etapa
const removeParametro = catchError(async(req, res) => {
    const { id, parametroId } = req.params;
    
    await EtapaParametro.destroy({
        where: {
            etapaId: id,
            parametroId: parametroId
        }
    });
    
    return res.sendStatus(204);
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    getParametros,
    addParametros,
    updateParametros,
    removeParametro
}