const catchError = require('../utils/catchError');
const ProgramarVisita = require('../models/ProgramarVisita');
const Cliente = require('../models/Cliente');
const TipoVisita = require('../models/TipoVisita');
const User = require('../models/User');
const HistorialCambiosVisita = require('../models/HistorialCambiosVisita');
const Parcela = require('../models/Parcela');
const { generarComentarioAutomatico, getNowLima } = require('../utils/timezone');
const { Op } = require('sequelize');

const getAll = catchError(async(req, res) => {
    const usuarioActual = req.user;

    // Promotores solo ven las visitas asignadas a ellos
    const whereClause = {};
    if (usuarioActual?.rol === 'promotor') {
        whereClause.promotorId = usuarioActual.id;
    }

    const results = await ProgramarVisita.findAll({
        where: whereClause,
        include: [
            {
                model: Cliente,
                as: 'cliente',
                attributes: ['id', 'nombre', 'email', 'telefono'],
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre', 'email']
                }
            },
            {
                model: TipoVisita,
                as: 'tipoVisita',
                attributes: ['id', 'nombre']
            },
            {
                model: User,
                as: 'promotor',
                attributes: ['id', 'nombre', 'email']
            },
            {
                model: HistorialCambiosVisita,
                as: 'historialCambios',
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre']
                },
                separate: true,
                order: [['fechaCambio', 'DESC']]
            }
        ],
        order: [
            ['fecha', 'DESC'],
            ['hora', 'DESC']
        ]
    });
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;
    const usuarioActual = req.user;

    // Mapeo de IDs a nombres de tipos de visita (hardcoded del frontend)
    const TIPOS_VISITA_MAP = {
        1: 'Evaluación',
        2: 'Seguimiento',
        3: 'Fertilización',
        4: 'Tratamiento',
        5: 'Prospecto'
    };

    // Si no es array, verificar y crear tipo de visita si no existe
    if (!Array.isArray(data) && data.tipoVisitaId) {
        const tipoVisitaId = parseInt(data.tipoVisitaId);

        // Verificar si el tipo de visita existe
        let tipoVisita = await TipoVisita.findByPk(tipoVisitaId);

        // Si NO existe, crearlo automáticamente
        if (!tipoVisita && TIPOS_VISITA_MAP[tipoVisitaId]) {
            tipoVisita = await TipoVisita.create({
                id: tipoVisitaId,
                nombre: TIPOS_VISITA_MAP[tipoVisitaId]
            });
        }
    }

    // Auto-asignar promotorId si no viene y el usuario es promotor
    if (!Array.isArray(data)) {
        if (!data.promotorId && usuarioActual?.rol === 'promotor') {
            data.promotorId = usuarioActual.id;
        }
        // Asegurar estado inicial
        data.estado = 'programada';
    }

    const result = Array.isArray(data)
        ? await ProgramarVisita.bulkCreate(data)
        : await ProgramarVisita.create(data);

    // Si no es array, registrar en historial y devolver la visita completa
    if (!Array.isArray(data)) {
        // Registrar en historial de cambios
        await HistorialCambiosVisita.create({
            visitaId: result.id,
            usuarioId: usuarioActual?.id || 1,
            accion: 'creacion',
            estadoAnterior: null,
            estadoNuevo: 'programada',
            comentario: generarComentarioAutomatico('creacion', usuarioActual),
            fechaCambio: getNowLima()
        });

        const visitaCompleta = await ProgramarVisita.findByPk(result.id, {
            include: [
                {
                    model: Cliente,
                    as: 'cliente',
                    attributes: ['id', 'nombre', 'email', 'telefono'],
                    include: {
                        model: User,
                        as: 'usuario',
                        attributes: ['id', 'nombre', 'email']
                    }
                },
                {
                    model: TipoVisita,
                    as: 'tipoVisita',
                    attributes: ['id', 'nombre']
                },
                {
                    model: User,
                    as: 'promotor',
                    attributes: ['id', 'nombre', 'email']
                },
                {
                    model: HistorialCambiosVisita,
                    as: 'historialCambios',
                    include: {
                        model: User,
                        as: 'usuario',
                        attributes: ['id', 'nombre']
                    },
                    separate: true,
                    order: [['fechaCambio', 'DESC']]
                }
            ]
        });
        return res.status(201).json(visitaCompleta);
    }

    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ProgramarVisita.findByPk(id, {
        include: [
            {
                model: Cliente,
                as: 'cliente',
                attributes: ['id', 'nombre', 'email', 'telefono'],
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre', 'email']
                }
            },
            {
                model: TipoVisita,
                as: 'tipoVisita',
                attributes: ['id', 'nombre']
            },
            {
                model: User,
                as: 'promotor',
                attributes: ['id', 'nombre', 'email']
            },
            {
                model: HistorialCambiosVisita,
                as: 'historialCambios',
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre']
                },
                separate: true,
                order: [['fechaCambio', 'DESC']]
            }
        ]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await ProgramarVisita.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const data = req.body;

    // Mapeo de IDs a nombres de tipos de visita (hardcoded del frontend)
    const TIPOS_VISITA_MAP = {
        1: 'Evaluación',
        2: 'Seguimiento',
        3: 'Fertilización',
        4: 'Tratamiento',
        5: 'Prospecto'
    };

    // Verificar y crear tipo de visita si no existe
    if (data.tipoVisitaId) {
        const tipoVisitaId = parseInt(data.tipoVisitaId);

        // Verificar si el tipo de visita existe
        let tipoVisita = await TipoVisita.findByPk(tipoVisitaId);

        // Si NO existe, crearlo automáticamente
        if (!tipoVisita && TIPOS_VISITA_MAP[tipoVisitaId]) {
            tipoVisita = await TipoVisita.create({
                id: tipoVisitaId,
                nombre: TIPOS_VISITA_MAP[tipoVisitaId]
            });
        }
    }

    const result = await ProgramarVisita.update(
        data,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);

    // Devolver la visita actualizada con las relaciones incluidas
    const visitaCompleta = await ProgramarVisita.findByPk(id, {
        include: [
            {
                model: Cliente,
                as: 'cliente',
                attributes: ['id', 'nombre', 'email', 'telefono'],
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre', 'email']
                }
            },
            {
                model: TipoVisita,
                as: 'tipoVisita',
                attributes: ['id', 'nombre']
            }
        ]
    });

    return res.json(visitaCompleta);
});

// GET /programarVisita/promotores-disponibles
// Retorna promotores según el rol del usuario
const getPromotoresDisponibles = catchError(async(req, res) => {
    const usuarioActual = req.user;

    if (!usuarioActual) {
        return res.status(401).json({ message: 'No autorizado' });
    }

    let promotores = [];

    if (usuarioActual.rol === 'administrador') {
        // Admin: todos los promotores activos
        promotores = await User.findAll({
            where: {
                rol: 'promotor',
                activo: true
            },
            attributes: ['id', 'nombre', 'email', 'zonasIds']
        });
    } else if (usuarioActual.rol === 'supervisor') {
        // Supervisor: promotores con zonas en común
        const zonasUsuario = usuarioActual.zonasIds || [];

        if (zonasUsuario.length === 0) {
            return res.json([]);
        }

        promotores = await User.findAll({
            where: {
                rol: 'promotor',
                activo: true,
                zonasIds: {
                    [Op.overlap]: zonasUsuario
                }
            },
            attributes: ['id', 'nombre', 'email', 'zonasIds']
        });
    } else if (usuarioActual.rol === 'promotor') {
        // Promotor: solo él mismo
        promotores = [{
            id: usuarioActual.id,
            nombre: usuarioActual.nombre,
            email: usuarioActual.email,
            zonasIds: usuarioActual.zonasIds
        }];
    }

    return res.json(promotores);
});

// PATCH /programarVisita/:id/estado
// Cambiar estado de visita (realizada o reprogramada)
const cambiarEstado = catchError(async(req, res) => {
    const { id } = req.params;
    const { estado, observaciones, nuevaFecha, nuevaHora } = req.body;
    const usuarioActual = req.user;

    if (!usuarioActual) {
        return res.status(401).json({ message: 'No autorizado' });
    }

    const visita = await ProgramarVisita.findByPk(id);
    if (!visita) {
        return res.status(404).json({ message: 'Visita no encontrada' });
    }

    const estadoAnterior = visita.estado;

    // Validaciones según el estado
    if (estado === 'realizada') {
        // Observaciones obligatorias si se marca como realizada
        if (!observaciones || observaciones.trim() === '') {
            return res.status(400).json({
                message: 'Las observaciones son obligatorias cuando la visita se marca como realizada'
            });
        }

        // Actualizar visita
        await visita.update({
            estado: 'realizada',
            observaciones: observaciones.trim()
        });

        // Registrar en historial
        await HistorialCambiosVisita.create({
            visitaId: id,
            usuarioId: usuarioActual.id,
            accion: 'cambio_estado',
            estadoAnterior: estadoAnterior,
            estadoNuevo: 'realizada',
            comentario: generarComentarioAutomatico('cambio_estado', usuarioActual, { estadoNuevo: 'realizada' }),
            fechaCambio: getNowLima(),
            datosAdicionales: { observaciones }
        });

    } else if (estado === 'reprogramada') {
        // Nueva fecha y hora obligatorias para reprogramar
        if (!nuevaFecha || !nuevaHora) {
            return res.status(400).json({
                message: 'Debe especificar nueva fecha y hora para reprogramar'
            });
        }

        // Guardar fecha/hora original solo si no existen ya
        const updateData = {
            estado: 'reprogramada',
            fecha: nuevaFecha,
            hora: nuevaHora
        };

        if (!visita.fechaOriginal) {
            updateData.fechaOriginal = visita.fecha;
            updateData.horaOriginal = visita.hora;
        }

        await visita.update(updateData);

        // Registrar en historial
        await HistorialCambiosVisita.create({
            visitaId: id,
            usuarioId: usuarioActual.id,
            accion: 'reprogramacion',
            estadoAnterior: estadoAnterior,
            estadoNuevo: 'reprogramada',
            comentario: generarComentarioAutomatico('reprogramacion', usuarioActual, {
                nuevaFecha,
                nuevaHora
            }),
            fechaCambio: getNowLima(),
            datosAdicionales: {
                fechaAnterior: visita.fechaOriginal || visita.fecha,
                horaAnterior: visita.horaOriginal || visita.hora,
                nuevaFecha,
                nuevaHora
            }
        });
    } else {
        return res.status(400).json({ message: 'Estado no válido' });
    }

    // Devolver visita actualizada con relaciones
    const visitaActualizada = await ProgramarVisita.findByPk(id, {
        include: [
            {
                model: Cliente,
                as: 'cliente',
                attributes: ['id', 'nombre', 'email', 'telefono'],
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre', 'email']
                }
            },
            {
                model: TipoVisita,
                as: 'tipoVisita',
                attributes: ['id', 'nombre']
            },
            {
                model: User,
                as: 'promotor',
                attributes: ['id', 'nombre', 'email']
            },
            {
                model: HistorialCambiosVisita,
                as: 'historialCambios',
                include: {
                    model: User,
                    as: 'usuario',
                    attributes: ['id', 'nombre']
                },
                separate: true,
                order: [['fechaCambio', 'DESC']]
            }
        ]
    });

    return res.json(visitaActualizada);
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    getPromotoresDisponibles,
    cambiarEstado
}