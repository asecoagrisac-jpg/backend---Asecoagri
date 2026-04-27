const catchError = require('../utils/catchError');
const Recomendacion = require('../models/Recomendacion');
const Productos = require('../models/Productos');
const PlanFertilizacion = require('../models/PlanFertilizacion');
const FaseFertilizacion = require('../models/FaseFertilizacion');
const AplicacionProducto = require('../models/AplicacionProducto');
const EvaluacionCampo = require('../models/EvaluacionCampo');
const EvaluacionParametros = require('../models/EvaluacionParametros');
const ProblemasFitosanitariasEvaluacion = require('../models/ProblemasFitosanitariasEvaluacion');
const ParametroSuelo = require('../models/ParametroSuelo');
const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');
const ComposicionProducto = require('../models/ComposicionProducto');
const {
    generarRecomendacionesFertilizacion,
    generarRecomendacionesFitosanitario,
    generarRecomendacionesParametrosCriticos,
    regenerarPorTipo
} = require('../services/recomendacionGenerator');

// Obtener recomendaciones por evaluación, agrupadas por fase
const getByEvaluacionId = catchError(async (req, res) => {
    const { evaluacionId } = req.params;

    // Auto-marcar vencidas: pendientes con fechaLimiteFin < hoy
    const hoy = new Date().toISOString().split('T')[0];
    await Recomendacion.update(
        { estado: 'vencida' },
        {
            where: {
                evaluacionId,
                estado: 'pendiente',
                fechaLimiteFin: { [require('sequelize').Op.lt]: hoy }
            }
        }
    );

    const recomendaciones = await Recomendacion.findAll({
        where: { evaluacionId },
        include: [{
            model: Productos,
            as: 'producto',
            attributes: ['id', 'nombre', 'presentacion', 'pesoKg', 'tipoUnidad']
        }],
        order: [['faseOrden', 'ASC'], ['prioridad', 'DESC'], ['createdAt', 'ASC']]
    });

    return res.json(recomendaciones);
});

// Obtener resumen de recomendaciones
const getResumen = catchError(async (req, res) => {
    const { evaluacionId } = req.params;
    const { Op } = require('sequelize');

    // Auto-marcar vencidas
    const hoy = new Date().toISOString().split('T')[0];
    await Recomendacion.update(
        { estado: 'vencida' },
        {
            where: {
                evaluacionId,
                estado: 'pendiente',
                fechaLimiteFin: { [Op.lt]: hoy }
            }
        }
    );

    const todas = await Recomendacion.findAll({ where: { evaluacionId } });

    const resumen = {
        total: todas.length,
        porTipo: {
            fertilizacion: todas.filter(r => r.tipo === 'fertilizacion').length,
            fitosanitario: todas.filter(r => r.tipo === 'fitosanitario').length,
            parametro_critico: todas.filter(r => r.tipo === 'parametro_critico').length
        },
        porEstado: {
            pendiente: todas.filter(r => r.estado === 'pendiente').length,
            completada: todas.filter(r => r.estado === 'completada').length,
            completada_con_cambios: todas.filter(r => r.estado === 'completada_con_cambios').length,
            omitida: todas.filter(r => r.estado === 'omitida').length,
            vencida: todas.filter(r => r.estado === 'vencida').length
        }
    };

    return res.json(resumen);
});

// Generar todas las recomendaciones para una evaluación
const generarRecomendaciones = catchError(async (req, res) => {
    const { evaluacionId } = req.params;
    const resultados = { fertilizacion: 0, fitosanitario: 0, parametro_critico: 0 };

    // 1. Recomendaciones de fertilización (planes activos, en ejecución o completados)
    const { Op } = require('sequelize');
    const plan = await PlanFertilizacion.findOne({
        where: { evaluacionId, estado: { [Op.in]: ['activo', 'en_ejecucion', 'completado'] } },
        include: [{
            model: FaseFertilizacion,
            as: 'fases',
            include: [{
                model: AplicacionProducto,
                as: 'aplicaciones',
                include: [{
                    model: Productos,
                    as: 'producto',
                    attributes: ['id', 'nombre']
                }]
            }]
        }]
    });

    if (plan) {
        await regenerarPorTipo(evaluacionId, 'fertilizacion');
        const recsFert = await generarRecomendacionesFertilizacion(plan, evaluacionId);
        resultados.fertilizacion = recsFert.length;
    }

    // 2. Recomendaciones fitosanitarias
    const evaluacion = await EvaluacionCampo.findByPk(evaluacionId);
    if (evaluacion) {
        const problemas = await evaluacion.getProblemasFitosanitarios({
            include: [{
                model: Productos,
                as: 'productosRecomendados',
                through: { attributes: ['dosis'] }
            }]
        });

        if (problemas && problemas.length > 0) {
            await regenerarPorTipo(evaluacionId, 'fitosanitario');
            for (const problema of problemas) {
                const recs = await generarRecomendacionesFitosanitario(problema, evaluacionId);
                resultados.fitosanitario += recs.length;
            }
        }
    }

    // 3. Recomendaciones de parámetros críticos
    const parametros = await EvaluacionParametros.findAll({
        where: { evaluacionId }
    });

    if (parametros && parametros.length > 0) {
        // Obtener nombres de los parámetros
        const nombresParametros = {};
        const paramIds = parametros.map(p => p.parametroId);

        const paramSuelo = await ParametroSuelo.findAll({
            where: { id: paramIds },
            attributes: ['id', 'nombre']
        });
        paramSuelo.forEach(p => { nombresParametros[p.id] = p.nombre; });

        const paramArq = await ParametroArquitecturaPlanta.findAll({
            where: { id: paramIds },
            attributes: ['id', 'nombre']
        });
        paramArq.forEach(p => { nombresParametros[p.id] = p.nombre; });

        await regenerarPorTipo(evaluacionId, 'parametro_critico');
        const recsParam = await generarRecomendacionesParametrosCriticos(evaluacionId, parametros, nombresParametros);
        resultados.parametro_critico = recsParam.length;
    }

    return res.json({
        message: 'Recomendaciones generadas exitosamente',
        resultados,
        total: resultados.fertilizacion + resultados.fitosanitario + resultados.parametro_critico
    });
});

// Registrar ejecución de una recomendación
const registrarEjecucion = catchError(async (req, res) => {
    const { recomendacionId } = req.params;
    const { dosisEjecutada, metodoEjecutado, fechaEjecucion, observacionesEjecucion, justificacion } = req.body;

    const recomendacion = await Recomendacion.findByPk(recomendacionId);
    if (!recomendacion) {
        return res.status(404).json({ message: 'Recomendación no encontrada' });
    }

    // Determinar si hubo cambios respecto a lo recomendado
    const huboCambios =
        (dosisEjecutada && dosisEjecutada !== recomendacion.dosisRecomendada) ||
        (metodoEjecutado && metodoEjecutado !== recomendacion.metodoRecomendado) ||
        justificacion;

    // Verificar si hubo demora (ejecución después de la fecha límite)
    const huboRetraso = recomendacion.fechaLimiteFin && fechaEjecucion &&
        new Date(fechaEjecucion) > new Date(recomendacion.fechaLimiteFin);

    const estado = (huboCambios || huboRetraso) ? 'completada_con_cambios' : 'completada';

    await recomendacion.update({
        estado,
        dosisEjecutada: dosisEjecutada || null,
        metodoEjecutado: metodoEjecutado || null,
        fechaEjecucion: fechaEjecucion || new Date(),
        observacionesEjecucion: observacionesEjecucion || null,
        justificacion: justificacion || null
    });

    const actualizada = await Recomendacion.findByPk(recomendacionId, {
        include: [{
            model: Productos,
            as: 'producto',
            attributes: ['id', 'nombre', 'presentacion', 'pesoKg', 'tipoUnidad']
        }]
    });

    return res.json(actualizada);
});

// Omitir una recomendación con justificación obligatoria
const omitirRecomendacion = catchError(async (req, res) => {
    const { recomendacionId } = req.params;
    const { justificacion } = req.body;

    if (!justificacion || !justificacion.trim()) {
        return res.status(400).json({ message: 'La justificación es obligatoria para omitir una recomendación' });
    }

    const recomendacion = await Recomendacion.findByPk(recomendacionId);
    if (!recomendacion) {
        return res.status(404).json({ message: 'Recomendación no encontrada' });
    }

    await recomendacion.update({
        estado: 'omitida',
        justificacion: justificacion.trim()
    });

    const actualizada = await Recomendacion.findByPk(recomendacionId, {
        include: [{
            model: Productos,
            as: 'producto',
            attributes: ['id', 'nombre', 'presentacion', 'pesoKg', 'tipoUnidad']
        }]
    });

    return res.json(actualizada);
});

module.exports = {
    getByEvaluacionId,
    getResumen,
    generarRecomendaciones,
    registrarEjecucion,
    omitirRecomendacion
};
