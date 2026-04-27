const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ParametrosHistorialEtapa = sequelize.define('ParametrosHistorialEtapa', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    historialEtapaId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'historial_etapas_evaluacion',
            key: 'id'
        }
    },
    parametroId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        // Sin referencias FK - permite parámetros de cualquier tabla
        // (parametroSuelos, parametroArquitecturaPlanta, parametrosFitosanitarios)
    },
    valor: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    estado: {
        type: DataTypes.STRING(50),
        allowNull: true,
    },
}, {
    tableName: 'parametros_historial_etapa',
    timestamps: true,
    updatedAt: false,
    indexes: [
        {
            name: 'idx_parametros_historial',
            fields: ['historialEtapaId']
        }
    ]
});

module.exports = ParametrosHistorialEtapa;