const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const EtapasFisiologicasCultivos = sequelize.define('etapasFisiologicasCultivos', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  orden: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  tipoCultivoId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  duracionDias: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  esFinal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
    comment: 'Indica si es la última etapa del cultivo'
  }
}, {
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['tipoCultivoId', 'orden'],
      name: 'unique_tipoCultivo_orden'
    },
    {
      unique: true,
      fields: ['tipoCultivoId', 'nombre'],
      name: 'unique_tipoCultivo_nombre'
    }
  ]
});

module.exports = EtapasFisiologicasCultivos;
