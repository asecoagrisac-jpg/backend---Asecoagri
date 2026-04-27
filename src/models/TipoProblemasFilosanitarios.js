const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const TipoProblemaFilosanitarios = sequelize.define('tipoProblemaFilosanitario', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
    deletedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    paranoid: true
});

module.exports = TipoProblemaFilosanitarios;