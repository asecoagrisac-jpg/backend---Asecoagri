const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ProgramarVisita = sequelize.define('programarVisita', {
  fecha: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    comment: 'Fecha programada para la visita'
  },
  hora: {
    type: DataTypes.TIME,
    allowNull: false,
    comment: 'Hora de inicio de la visita'
  },
  duracion: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Duración estimada en minutos'
  },
  objetivo: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Objetivo principal de la visita'
  },
  clientePotencial: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: '¿La visita es para un cliente potencial?'
  },
  clienteId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'clientes',
      key: 'id'
    },
    comment: 'ID del cliente al que se visitará (NULL si es prospecto)'
  },
  tipoVisitaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'tipoVisita',
      key: 'id'
    },
    comment: 'ID del tipo de visita'
  },
  promotorId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'ID del promotor asignado a la visita'
  },
  estado: {
    type: DataTypes.ENUM('programada', 'realizada', 'reprogramada'),
    allowNull: false,
    defaultValue: 'programada',
    comment: 'Estado actual de la visita'
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Observaciones de la visita (obligatorio si realizada)'
  },
  fechaOriginal: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Fecha original antes de reprogramar'
  },
  horaOriginal: {
    type: DataTypes.TIME,
    allowNull: true,
    comment: 'Hora original antes de reprogramar'
  }
}, {
  timestamps: true
});

module.exports = ProgramarVisita;
