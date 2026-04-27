const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const FaseFertilizacion = sequelize.define('fasesFertilizacion', {
    planId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'planesFertilizacion',
            key: 'id'
        }
    },
    nombre: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: true
        }
    },
    fechaInicio: {
        type: DataTypes.DATE,
        allowNull: false
    },
    fechaFin: {
        type: DataTypes.DATE,
        allowNull: true,
        validate: {
            isAfterFechaInicio(value) {
                if (value && value < this.fechaInicio) {
                    throw new Error('La fecha fin debe ser posterior a la fecha inicio');
                }
            }
        }
    },
    orden: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1
        }
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    timestamps: true,
    tableName: 'fasesFertilizacion'
});

module.exports = FaseFertilizacion;