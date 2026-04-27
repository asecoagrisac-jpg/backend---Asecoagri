const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ProblemaProducto = sequelize.define('ProblemaProducto', {
  problemaEvaluacionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: {
      model: 'problemasFitosanitariasEvaluacions',
      key: 'id'
    }
  },
  productoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: {
      model: 'productos',
      key: 'id'
    }
  },
  dosis: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Dosis recomendada del producto (ej: 500ml/ha, 2kg/ha, 1L/ha)'
  }
}, {
  tableName: 'ProblemaProducto',
  timestamps: true
});

module.exports = ProblemaProducto;
