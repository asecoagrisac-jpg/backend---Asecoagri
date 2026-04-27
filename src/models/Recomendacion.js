const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const Recomendacion = sequelize.define('recomendaciones', {
    evaluacionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'evaluacionCampos',
            key: 'id'
        }
    },
    tipo: {
        type: DataTypes.STRING(30),
        allowNull: false,
        validate: {
            isIn: [['fertilizacion', 'fitosanitario', 'parametro_critico']]
        }
    },
    origenId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'ID polimórfico: aplicacionProducto, problemaEvaluacion, o evaluacionParametro'
    },
    origenTabla: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: 'Nombre de la tabla origen: aplicacionesProductos, problemasFitosanitariasEvaluacion, evaluacionParametros'
    },
    faseNombre: {
        type: DataTypes.STRING(200),
        allowNull: false,
        comment: 'Nombre de la fase para agrupación visual'
    },
    faseOrden: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Orden de display de la fase (0 = primero)'
    },
    descripcion: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    productoId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'productos',
            key: 'id'
        }
    },
    dosisRecomendada: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    metodoRecomendado: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    prioridad: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'media',
        validate: {
            isIn: [['baja', 'media', 'alta', 'urgente']]
        }
    },
    fechaLimiteInicio: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    fechaLimiteFin: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    estado: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'pendiente',
        validate: {
            isIn: [['pendiente', 'completada', 'completada_con_cambios', 'omitida', 'vencida']]
        }
    },
    fechaEjecucion: {
        type: DataTypes.DATE,
        allowNull: true
    },
    dosisEjecutada: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    metodoEjecutado: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    observacionesEjecucion: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    justificacion: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Justificación si se omitió, se hizo con cambios, o hubo demora'
    },
    contextoOriginal: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Snapshot de los datos al momento de generar la recomendación'
    }
}, {
    timestamps: true,
    tableName: 'recomendaciones'
});

module.exports = Recomendacion;
