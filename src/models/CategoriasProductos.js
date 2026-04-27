const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const CategoriasProductos = sequelize.define('categoriasProductos', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  }
}, {
  timestamps: false
});

module.exports = CategoriasProductos;
