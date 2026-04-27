const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const TipoVisita = sequelize.define('tipoVisita', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
});

module.exports = TipoVisita;