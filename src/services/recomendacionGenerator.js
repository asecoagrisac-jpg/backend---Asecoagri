const Recomendacion = require('../models/Recomendacion');
const Productos = require('../models/Productos');

/**
 * Genera recomendaciones de fertilización a partir de un plan activo.
 * Crea 1 recomendación por cada AplicacionProducto en cada fase del plan.
 */
const generarRecomendacionesFertilizacion = async (plan, evaluacionId, transaction = null) => {
    const opts = transaction ? { transaction } : {};
    const recomendaciones = [];

    if (!plan || !plan.fases || plan.fases.length === 0) return recomendaciones;

    for (const fase of plan.fases) {
        if (!fase.aplicaciones || fase.aplicaciones.length === 0) continue;

        for (const aplicacion of fase.aplicaciones) {
            // Saltar si ya existe una recomendación para este origen (completada, omitida, etc.)
            const existente = await Recomendacion.findOne({
                where: { evaluacionId, origenId: aplicacion.id, origenTabla: 'aplicacionesProductos' },
                ...opts
            });
            if (existente) continue;

            const producto = aplicacion.producto || await Productos.findByPk(aplicacion.productoId);
            const nombreProducto = producto ? producto.nombre : `Producto ID ${aplicacion.productoId}`;

            const recomendacion = await Recomendacion.create({
                evaluacionId,
                tipo: 'fertilizacion',
                origenId: aplicacion.id,
                origenTabla: 'aplicacionesProductos',
                faseNombre: fase.nombre,
                faseOrden: fase.orden || 1,
                descripcion: `Aplicar ${nombreProducto} - ${aplicacion.dosis} ${aplicacion.unidad}`,
                productoId: aplicacion.productoId,
                dosisRecomendada: `${aplicacion.dosis} ${aplicacion.unidad}`,
                metodoRecomendado: aplicacion.metodoAplicacion || 'Al voleo',
                prioridad: 'media',
                fechaLimiteInicio: fase.fechaInicio ? new Date(fase.fechaInicio).toISOString().split('T')[0] : null,
                fechaLimiteFin: fase.fechaFin ? new Date(fase.fechaFin).toISOString().split('T')[0] : null,
                estado: 'pendiente',
                contextoOriginal: {
                    dosis: aplicacion.dosis,
                    unidad: aplicacion.unidad,
                    frecuencia: aplicacion.frecuencia,
                    metodoAplicacion: aplicacion.metodoAplicacion,
                    nutrientes: aplicacion.nutrientes,
                    presentacionesNecesarias: aplicacion.presentacionesNecesarias,
                    pesoTotalProducto: aplicacion.pesoTotalProducto,
                    areaCultivo: aplicacion.areaCultivo
                }
            }, opts);

            recomendaciones.push(recomendacion);
        }
    }

    return recomendaciones;
};

/**
 * Genera recomendaciones fitosanitarias a partir de un problema detectado y sus productos.
 * Crea 1 recomendación por cada producto recomendado del problema.
 */
const generarRecomendacionesFitosanitario = async (problema, evaluacionId, transaction = null) => {
    const opts = transaction ? { transaction } : {};
    const recomendaciones = [];

    if (!problema) return recomendaciones;

    const productosRecomendados = problema.productosRecomendados || [];
    const severidad = (problema.severidad || 'media').toLowerCase();
    const ahora = new Date();

    // Mapeo de severidad a prioridad y días límite
    const config = {
        alta: { prioridad: 'urgente', diasLimite: 7, faseOrden: 1 },
        media: { prioridad: 'alta', diasLimite: 14, faseOrden: 2 },
        baja: { prioridad: 'media', diasLimite: 30, faseOrden: 3 }
    };
    const cfg = config[severidad] || config.media;

    const fechaLimiteFin = new Date(ahora);
    fechaLimiteFin.setDate(fechaLimiteFin.getDate() + cfg.diasLimite);

    const faseNombre = `Tratamiento: ${problema.nombre || 'Problema fitosanitario'}`;

    if (productosRecomendados.length === 0) {
        // Saltar si ya existe una recomendación genérica para este problema
        const existente = await Recomendacion.findOne({
            where: { evaluacionId, origenId: problema.id, origenTabla: 'problemasFitosanitariasEvaluacion', productoId: null },
            ...opts
        });
        if (!existente) {
            const recomendacion = await Recomendacion.create({
                evaluacionId,
                tipo: 'fitosanitario',
                origenId: problema.id,
                origenTabla: 'problemasFitosanitariasEvaluacion',
                faseNombre,
                faseOrden: cfg.faseOrden,
                descripcion: `Tratar problema: ${problema.nombre || 'Sin nombre'} (Severidad: ${severidad})`,
                productoId: null,
                dosisRecomendada: null,
                metodoRecomendado: null,
                prioridad: cfg.prioridad,
                fechaLimiteInicio: ahora.toISOString().split('T')[0],
                fechaLimiteFin: fechaLimiteFin.toISOString().split('T')[0],
                estado: 'pendiente',
                contextoOriginal: {
                    problemaNombre: problema.nombre,
                    nombreCientifico: problema.nombreCientifico,
                    severidad: problema.severidad,
                    nivelIncidencia: problema.nivelIncidencia,
                    descripcion: problema.descripcion
                }
            }, opts);
            recomendaciones.push(recomendacion);
        }
    } else {
        for (const prod of productosRecomendados) {
            const productoId = prod.id || prod.productoId;

            // Saltar si ya existe una recomendación para este problema+producto
            const existente = await Recomendacion.findOne({
                where: { evaluacionId, origenId: problema.id, origenTabla: 'problemasFitosanitariasEvaluacion', productoId },
                ...opts
            });
            if (existente) continue;

            const nombreProducto = prod.nombre || `Producto ID ${productoId}`;
            const dosis = prod.ProblemaProducto?.dosis || prod.dosis || null;

            const recomendacion = await Recomendacion.create({
                evaluacionId,
                tipo: 'fitosanitario',
                origenId: problema.id,
                origenTabla: 'problemasFitosanitariasEvaluacion',
                faseNombre,
                faseOrden: cfg.faseOrden,
                descripcion: `Aplicar ${nombreProducto} para tratar: ${problema.nombre || 'problema'} (Severidad: ${severidad})`,
                productoId,
                dosisRecomendada: dosis,
                metodoRecomendado: null,
                prioridad: cfg.prioridad,
                fechaLimiteInicio: ahora.toISOString().split('T')[0],
                fechaLimiteFin: fechaLimiteFin.toISOString().split('T')[0],
                estado: 'pendiente',
                contextoOriginal: {
                    problemaNombre: problema.nombre,
                    nombreCientifico: problema.nombreCientifico,
                    severidad: problema.severidad,
                    nivelIncidencia: problema.nivelIncidencia,
                    descripcion: problema.descripcion,
                    dosisOriginal: dosis
                }
            }, opts);
            recomendaciones.push(recomendacion);
        }
    }

    return recomendaciones;
};

/**
 * Genera recomendaciones para parámetros críticos de una evaluación.
 * Filtra parámetros con estado CRITICO_BAJO o CRITICO_ALTO y crea 1 recomendación por cada uno.
 */
const generarRecomendacionesParametrosCriticos = async (evaluacionId, parametros, nombresParametros = {}, transaction = null) => {
    const opts = transaction ? { transaction } : {};
    const recomendaciones = [];

    if (!parametros || parametros.length === 0) return recomendaciones;

    const ahora = new Date();
    const fechaLimiteFin = new Date(ahora);
    fechaLimiteFin.setDate(fechaLimiteFin.getDate() + 14);

    const parametrosCriticos = parametros.filter(p =>
        p.estado && (p.estado.includes('CRITICO'))
    );

    if (parametrosCriticos.length === 0) return recomendaciones;

    for (const param of parametrosCriticos) {
        // Saltar si ya existe una recomendación para este parámetro
        const existente = await Recomendacion.findOne({
            where: { evaluacionId, origenId: param.id, origenTabla: 'evaluacionParametros' },
            ...opts
        });
        if (existente) continue;

        const nombreParam = nombresParametros[param.parametroId] || `Parámetro ID ${param.parametroId}`;
        const esBajo = param.estado === 'CRITICO_BAJO';
        const accion = esBajo ? 'corregir nivel bajo' : 'corregir nivel alto';

        const recomendacion = await Recomendacion.create({
            evaluacionId,
            tipo: 'parametro_critico',
            origenId: param.id,
            origenTabla: 'evaluacionParametros',
            faseNombre: 'Correcciones de Parámetros Críticos',
            faseOrden: 0,
            descripcion: `${nombreParam}: ${accion} (valor actual: ${param.valor}, estado: ${param.estado})`,
            productoId: null,
            dosisRecomendada: null,
            metodoRecomendado: null,
            prioridad: 'alta',
            fechaLimiteInicio: ahora.toISOString().split('T')[0],
            fechaLimiteFin: fechaLimiteFin.toISOString().split('T')[0],
            estado: 'pendiente',
            contextoOriginal: {
                parametroId: param.parametroId,
                nombreParametro: nombreParam,
                valor: param.valor,
                estado: param.estado
            }
        }, opts);
        recomendaciones.push(recomendacion);
    }

    return recomendaciones;
};

/**
 * Regenera recomendaciones de un tipo específico para una evaluación.
 * Elimina las pendientes del tipo dado y las vuelve a generar.
 * Preserva las completadas/omitidas (trabajo ya realizado).
 */
const regenerarPorTipo = async (evaluacionId, tipo, transaction = null) => {
    const opts = transaction ? { transaction } : {};

    // Solo eliminar pendientes - preservar las que ya fueron ejecutadas
    await Recomendacion.destroy({
        where: {
            evaluacionId,
            tipo,
            estado: 'pendiente'
        },
        ...opts
    });
};

module.exports = {
    generarRecomendacionesFertilizacion,
    generarRecomendacionesFitosanitario,
    generarRecomendacionesParametrosCriticos,
    regenerarPorTipo
};
