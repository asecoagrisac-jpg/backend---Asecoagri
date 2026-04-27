const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ComposicionProducto = sequelize.define('composicionProducto', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    unidad: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    timestamps: false
});

module.exports = ComposicionProducto;
