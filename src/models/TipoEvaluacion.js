const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const TipoEvaluacion = sequelize.define('tipoEvaluacion', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: false
    },
    Descripcion: {
        type: DataTypes.STRING,
        allowNull: false
    },
});

module.exports = TipoEvaluacion;