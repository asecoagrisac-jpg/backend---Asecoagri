const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const Productos = sequelize.define('productos', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
    tipoUnidad: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    presentacion: {
        type: DataTypes.STRING
    },
    pesoKg: {
        type: DataTypes.FLOAT,
        allowNull: false
    },
    precio: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    stock: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0
    },
    activo: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    descripcion: {
        type: DataTypes.TEXT
    }
}, {
    timestamps: false
});

module.exports = Productos;
