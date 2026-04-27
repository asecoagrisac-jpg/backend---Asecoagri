const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const Zona = sequelize.define('zona', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
    Zona: {
        type: DataTypes.STRING,
        allowNull: false
    },
    Descripcion: {
        type: DataTypes.STRING,
        allowNull: false
    },
});

module.exports = Zona;