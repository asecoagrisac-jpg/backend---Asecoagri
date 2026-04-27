const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const Cultivos = sequelize.define('cultivos', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Nombre del cultivo (ej. Plátano, Maíz, Trigo)'
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Descripción del cultivo'
  },
  ciclo: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Tipo de ciclo del cultivo (anual, perenne, semi-perenne)'
  },
  duracionCiclo: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Duración del ciclo de cultivo'
  },
  color: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Color identificativo del cultivo en formato hex'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Estado activo/inactivo del cultivo'
  },
  calculoRendimiento: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: 'Indica si este tipo de cultivo requiere cálculo de rendimiento teórico en evaluaciones'
  }
}, {
  timestamps: false // si no usas createdAt/updatedAt
});

module.exports = Cultivos;
