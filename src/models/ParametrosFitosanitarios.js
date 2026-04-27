const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ParametrosFitosanitarios = sequelize.define('parametrosFitosanitario', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
    nombreCientifico: {
        type: DataTypes.STRING,
        allowNull: true
    },
    descripcion: {
        type: DataTypes.STRING(1000),
        allowNull: false
    },
    severidad: {
        type: DataTypes.ENUM('baja', 'media', 'alta'),
        allowNull: false
    },
    umbralDeteccion: {
        type: DataTypes.STRING,
        allowNull: false
    },
    metodoDeteccion: {
        type: DataTypes.STRING,
        allowNull: false
    },
    frecuenciaMonitoreo: {
        type: DataTypes.STRING,
        allowNull: false
    },
    tipoProblemaId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'tipoProblemaFilosanitarios',
            key: 'id'
        },
        onDelete: 'SET NULL'
    },
    deletedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    paranoid: true,
    indexes: [
        { fields: ['tipoProblemaId'] }
    ]
});

module.exports = ParametrosFitosanitarios;