const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const SubcategoriasProductos = sequelize.define('subcategoriasProductos', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  timestamps: false
});

module.exports = SubcategoriasProductos;
