const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const TipoSuelo = sequelize.define('tipoSuelo', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
    descripcion: {
        type: DataTypes.STRING,
        allowNull: false
    },
}, {
    timestamps: true // Habilitar createdAt y updatedAt
});

module.exports = TipoSuelo;