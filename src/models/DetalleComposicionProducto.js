const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const DetalleComposicionProducto = sequelize.define('detalleComposicionProducto', {
    pureza: {
        type: DataTypes.FLOAT,
        allowNull: false
    },
    compuestoTotal: {
        type: DataTypes.FLOAT,
        allowNull: true // puedes calcularlo luego
    }
}, {
    timestamps: false
});

module.exports = DetalleComposicionProducto;
