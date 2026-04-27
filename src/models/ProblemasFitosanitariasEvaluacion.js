const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ProblemasFitosanitariasEvaluacion = sequelize.define('problemasFitosanitariasEvaluacion', {
  tipoProblemaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'tipoProblemaFilosanitarios',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  parametroFitosanitarioId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'parametrosFitosanitarios',
      key: 'id'
    },
    onDelete: 'SET NULL'
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: true
  },
  nombreCientifico: {
    type: DataTypes.STRING,
    allowNull: true
  },
  metodoDeteccion: {
    type: DataTypes.STRING,
    allowNull: true
  },
  umbralDeteccion: {
    type: DataTypes.STRING,
    allowNull: true
  },
  severidad: {
    type: DataTypes.ENUM('baja', 'media', 'alta'),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  nivelIncidencia: {
    type: DataTypes.STRING,
    allowNull: true
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  deletedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  paranoid: true,
  indexes: [
    { fields: ['tipoProblemaId'] },
    { fields: ['parametroFitosanitarioId'] }
  ]
});

module.exports = ProblemasFitosanitariasEvaluacion;
