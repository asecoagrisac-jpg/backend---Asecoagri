const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const PlanFertilizacion = sequelize.define('planesFertilizacion', {
    evaluacionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        references: {
            model: 'evaluacionCampos',
            key: 'id'
        }
    },
    nombre: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [3, 255]
        }
    },
    fechaCreacion: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    estado: {
        type: DataTypes.STRING(50),
        defaultValue: 'activo',
        validate: {
            isIn: [['activo', 'en_ejecucion', 'completado', 'cancelado']]
        },
        comment: 'activo: listo para ejecución | en_ejecucion: aplicándose | completado: terminado | cancelado: descartado'
    },
    observacionesGenerales: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    // === CAMPOS PARA VERSIONADO Y SNAPSHOT ===
    snapshotOriginal: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Copia JSON del plan completo al momento de crearlo/actualizarlo'
    },
    fechaFinalizacion: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Fecha cuando el plan fue creado/actualizado'
    },
    motivoCambiosGenerales: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Descripción general de por qué hubo cambios durante la ejecución'
    }
}, {
    timestamps: true,
    tableName: 'planesFertilizacion'
});

module.exports = PlanFertilizacion;