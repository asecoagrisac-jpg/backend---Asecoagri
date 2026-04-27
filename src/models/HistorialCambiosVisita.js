const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const HistorialCambiosVisita = sequelize.define('historialCambiosVisita', {
  visitaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'programarVisita',
      key: 'id'
    },
    comment: 'ID de la visita asociada'
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'ID del usuario que realizó el cambio'
  },
  accion: {
    type: DataTypes.ENUM('creacion', 'cambio_estado', 'reprogramacion', 'asignacion'),
    allowNull: false,
    comment: 'Tipo de acción realizada'
  },
  estadoAnterior: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Estado antes del cambio'
  },
  estadoNuevo: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Estado después del cambio'
  },
  comentario: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Comentario auto-generado con nombre usuario + fecha/hora'
  },
  fechaCambio: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: 'Fecha y hora del cambio (timezone Lima)'
  },
  datosAdicionales: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Datos adicionales del cambio (fecha/hora original si reprogramación)'
  }
}, {
  timestamps: false,
  tableName: 'historialCambiosVisitas'
});

module.exports = HistorialCambiosVisita;
