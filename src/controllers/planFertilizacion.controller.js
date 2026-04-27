const catchError = require('../utils/catchError');
const sequelize = require('../utils/connection');
const {
  PlanFertilizacion,
  FaseFertilizacion,
  AplicacionProducto,
  Producto,
  EvaluacionCampo,
  ComposicionProducto
} = require('../models/Index');
const { generarRecomendacionesFertilizacion, regenerarPorTipo } = require('../services/recomendacionGenerator');

// Obtener plan completo con fases y productos por evaluacionId
const getPlanByEvaluacionId = catchError(async (req, res) => {
  const { evaluacionId } = req.params;

  const plan = await PlanFertilizacion.findOne({
    where: { evaluacionId },
    include: [{
      model: FaseFertilizacion,
      as: 'fases',
      include: [{
        model: AplicacionProducto,
        as: 'aplicaciones',
        include: [{
          model: Producto,
          as: 'producto',
          attributes: ['id', 'nombre', 'presentacion', 'categoriaId', 'pesoKg', 'tipoUnidad'],
          include: [{
            model: ComposicionProducto,
            as: 'composicionProductos',
            through: {
              attributes: ['pureza', 'compuestoTotal']
            }
          }]
        }]
      }]
    }],
    order: [
      ['fases', 'orden', 'ASC'],
      ['fases', 'aplicaciones', 'id', 'ASC']
    ]
  });

  return res.json(plan);
});

// Crear o actualizar plan completo
const createOrUpdatePlan = catchError(async (req, res) => {
  const { evaluacionId } = req.params;
  const { nombre, observacionesGenerales, fases } = req.body;
  
  try {
    const result = await sequelize.transaction(async (t) => {
    // Buscar o crear plan
    let plan = await PlanFertilizacion.findOne({
      where: { evaluacionId },
      transaction: t
    });
    
    if (plan) {
      // Actualizar plan existente
      await plan.update({
        nombre,
        observacionesGenerales
      }, { transaction: t });
      
      // Eliminar fases antiguas
      await FaseFertilizacion.destroy({
        where: { planId: plan.id },
        transaction: t
      });
    } else {
      // Crear nuevo plan
      plan = await PlanFertilizacion.create({
        evaluacionId,
        nombre,
        observacionesGenerales
      }, { transaction: t });
    }
    
    // Crear nuevas fases
    for (const [index, faseData] of fases.entries()) {
      const fase = await FaseFertilizacion.create({
        planId: plan.id,
        nombre: faseData.nombre,
        fechaInicio: faseData.fechaInicio,
        fechaFin: faseData.fechaFin,
        orden: index + 1,
        observaciones: faseData.observaciones
      }, { transaction: t });
      
      // Crear aplicaciones de productos
      for (const aplicacionData of (faseData.productos || [])) {
        await AplicacionProducto.create({
          faseId: fase.id,
          productoId: aplicacionData.productoId,
          dosis: aplicacionData.dosis,
          unidad: aplicacionData.unidad,
          frecuencia: aplicacionData.frecuencia || 'Una vez',
          metodoAplicacion: aplicacionData.metodoAplicacion || 'Al voleo',
          observaciones: aplicacionData.observaciones,
          areaCultivo: aplicacionData.areaCultivo || null,
          nutrientes: aplicacionData.nutrientes || null,
          presentacionesNecesarias: aplicacionData.presentacionesNecesarias || null,
          pesoTotalProducto: aplicacionData.pesoTotalProducto || null
        }, { transaction: t });
      }
    }
    
    return plan;
  });
  
  // Obtener plan completo con relaciones
  const planCompleto = await PlanFertilizacion.findByPk(result.id, {
    include: [{
      model: FaseFertilizacion,
      as: 'fases',
      include: [{
        model: AplicacionProducto,
        as: 'aplicaciones',
        include: [{
          model: Producto,
          as: 'producto',
          attributes: ['id', 'nombre', 'presentacion', 'categoriaId', 'pesoKg', 'tipoUnidad'],
          include: [{
            model: ComposicionProducto,
            as: 'composicionProductos',
            through: {
              attributes: ['pureza', 'compuestoTotal']
            }
          }]
        }]
      }]
    }]
  });

  // Crear snapshot automáticamente y generar recomendaciones
  if (planCompleto.estado === 'activo') {
    const snapshot = {
      nombre: planCompleto.nombre,
      observacionesGenerales: planCompleto.observacionesGenerales,
      fechaCreacion: planCompleto.fechaCreacion,
      fases: (planCompleto.fases || []).map(fase => ({
        id: fase.id,
        nombre: fase.nombre,
        fechaInicio: fase.fechaInicio,
        fechaFin: fase.fechaFin,
        orden: fase.orden,
        observaciones: fase.observaciones,
        aplicaciones: (fase.aplicaciones || []).map(app => ({
          id: app.id,
          productoId: app.productoId,
          productoNombre: app.producto?.nombre,
          dosis: app.dosis,
          unidad: app.unidad,
          frecuencia: app.frecuencia,
          metodoAplicacion: app.metodoAplicacion,
          observaciones: app.observaciones
        }))
      }))
    };

    await planCompleto.update({
      snapshotOriginal: snapshot,
      fechaFinalizacion: new Date()
    });

    // Auto-generar recomendaciones de fertilización
    try {
      await regenerarPorTipo(evaluacionId, 'fertilizacion');
      await generarRecomendacionesFertilizacion(planCompleto, evaluacionId);
    } catch (err) {
      console.error('Error al generar recomendaciones de fertilizacion:', err.message);
    }
  }

  return res.json(planCompleto);
  } catch (error) {
    throw error;
  }
});

// Agregar fase a plan existente
const addFase = catchError(async (req, res) => {
  const { planId } = req.params;
  const faseData = req.body;
  
  const result = await sequelize.transaction(async (t) => {
    // Verificar que el plan existe
    const planExiste = await PlanFertilizacion.findByPk(planId, { transaction: t });
    
    if (!planExiste) {
      throw new Error(`Plan con ID ${planId} no encontrado`);
    }
    
    // Obtener último orden
    const ultimaFase = await FaseFertilizacion.findOne({
      where: { planId },
      order: [['orden', 'DESC']],
      transaction: t
    });
    const nuevoOrden = ultimaFase ? ultimaFase.orden + 1 : 1;
    
    // Crear fase
    const datosFase = {
      planId,
      nombre: faseData.nombre,
      fechaInicio: faseData.fechaInicio,
      fechaFin: faseData.fechaFin,
      orden: nuevoOrden,
      observaciones: faseData.observaciones
    };
    const fase = await FaseFertilizacion.create(datosFase, { transaction: t });

    // Crear aplicaciones
    for (const [index, producto] of (faseData.productos || []).entries()) {
      const datosAplicacion = {
        faseId: fase.id,
        productoId: producto.productoId,
        dosis: producto.dosis,
        unidad: producto.unidad,
        frecuencia: producto.frecuencia || 'Una vez',
        metodoAplicacion: producto.metodoAplicacion || 'Al voleo',
        observaciones: producto.observaciones || '',
        areaCultivo: producto.areaCultivo || null,
        nutrientes: producto.nutrientes || null,
        presentacionesNecesarias: producto.presentacionesNecesarias || null,
        pesoTotalProducto: producto.pesoTotalProducto || null
      };
      await AplicacionProducto.create(datosAplicacion, { transaction: t });
    }
    
    return fase;
  });
  
  const faseCompleta = await FaseFertilizacion.findByPk(result.id, {
    include: [{
      model: AplicacionProducto,
      as: 'aplicaciones',
      include: [{
        model: Producto,
        as: 'producto',
        attributes: ['id', 'nombre', 'presentacion', 'categoriaId', 'pesoKg', 'tipoUnidad'],
        include: [{
          model: ComposicionProducto,
          as: 'composicionProductos',
          through: {
            attributes: ['pureza', 'compuestoTotal']
          }
        }]
      }]
    }]
  });

  return res.json(faseCompleta);
});

// Actualizar estado del plan
const updateEstadoPlan = catchError(async (req, res) => {
  const { planId } = req.params;
  const { estado } = req.body;

  const plan = await PlanFertilizacion.findByPk(planId, {
    include: [{
      model: FaseFertilizacion,
      as: 'fases',
      include: [{
        model: AplicacionProducto,
        as: 'aplicaciones',
        include: [{
          model: Producto,
          as: 'producto',
          attributes: ['id', 'nombre', 'presentacion', 'categoriaId', 'pesoKg', 'tipoUnidad'],
          include: [{
            model: ComposicionProducto,
            as: 'composicionProductos',
            through: {
              attributes: ['pureza', 'compuestoTotal']
            }
          }]
        }]
      }]
    }]
  });

  if (!plan) {
    return res.status(404).json({ message: 'Plan no encontrado' });
  }

  const updateData = { estado };
  await plan.update(updateData);

  // Retornar plan actualizado
  const planActualizado = await PlanFertilizacion.findByPk(planId, {
    include: [{
      model: FaseFertilizacion,
      as: 'fases',
      include: [{
        model: AplicacionProducto,
        as: 'aplicaciones',
        include: [{
          model: Producto,
          as: 'producto',
          attributes: ['id', 'nombre', 'presentacion', 'categoriaId', 'pesoKg', 'tipoUnidad'],
          include: [{
            model: ComposicionProducto,
            as: 'composicionProductos',
            through: {
              attributes: ['pureza', 'compuestoTotal']
            }
          }]
        }]
      }]
    }]
  });

  return res.json(planActualizado);
});

// Eliminar fase
const deleteFase = catchError(async (req, res) => {
  const { faseId } = req.params;
  
  await FaseFertilizacion.destroy({
    where: { id: faseId }
  });
  
  return res.json({ message: 'Fase eliminada exitosamente' });
});

// Actualizar aplicación de producto
const updateAplicacion = catchError(async (req, res) => {
  const { aplicacionId } = req.params;
  const updateData = req.body;
  
  const aplicacion = await AplicacionProducto.findByPk(aplicacionId);
  if (!aplicacion) {
    return res.status(404).json({ message: 'Aplicación no encontrada' });
  }
  
  await aplicacion.update(updateData);
  
  const aplicacionActualizada = await AplicacionProducto.findByPk(aplicacionId, {
    include: [{
      model: Producto,
      as: 'producto',
      attributes: ['id', 'nombre', 'presentacion', 'categoriaId', 'pesoKg', 'tipoUnidad'],
      include: [{
        model: ComposicionProducto,
        as: 'composicionProductos',
        through: {
          attributes: ['pureza', 'compuestoTotal']
        }
      }]
    }]
  });

  return res.json(aplicacionActualizada);
});

// Obtener todos los planes (para listado)
const getAllPlanes = catchError(async (req, res) => {
  const planes = await PlanFertilizacion.findAll({
    include: [{
      model: EvaluacionCampo,
      as: 'evaluacion',
      attributes: ['id', 'fechaEvaluacion', 'parcelaId']
    }],
    order: [['createdAt', 'DESC']]
  });

  return res.json(planes);
});

module.exports = {
  getPlanByEvaluacionId,
  createOrUpdatePlan,
  addFase,
  updateEstadoPlan,
  deleteFase,
  updateAplicacion,
  getAllPlanes
};