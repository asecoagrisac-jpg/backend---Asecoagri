const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const HistorialEtapasEvaluacion = sequelize.define('HistorialEtapasEvaluacion', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    evaluacionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'evaluacionCampos',
            key: 'id'
        }
    },
    etapaId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'etapasFisiologicasCultivos',
            key: 'id'
        }
    },
    fechaInicio: {
        type: DataTypes.DATEONLY,
        allowNull: false,
    },
    fechaCambio: {
        type: DataTypes.DATEONLY,
        allowNull: true,
    },
    diasEnEtapa: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    diasEsperados: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    retraso: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    motivoCambio: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    usuarioCambioId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'id'
        }
    },
}, {
    tableName: 'historial_etapas_evaluacion',
    timestamps: true,
    indexes: [
        {
            name: 'idx_historial_evaluacion',
            fields: ['evaluacionId']
        },
        {
            name: 'idx_historial_etapa',
            fields: ['etapaId']
        }
    ]
});

module.exports = HistorialEtapasEvaluacion;