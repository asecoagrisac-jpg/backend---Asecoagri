const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const Parcela = sequelize.define('parcela', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: false
  },
  extension: {
    type: DataTypes.FLOAT, // extensión en hectáreas
    allowNull: false
  },
  fechaInicioCultivo: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  latitud: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Coordenada GPS latitud (opcional)'
  },
  longitud: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Coordenada GPS longitud (opcional)'
  },
  clienteId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'clientes',
      key: 'id'
    }
  },
  tipoSueloId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'tipoSuelos',
      key: 'id'
    }
  },
  historialCultivos: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  tratamientosPrevios: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  rendimientosHistoricos: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  problemasRecurrentes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  caracteristicasSuelo: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  infraestructura: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  manejoAnterior: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  fotoUrl: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  fotoPublicId: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  // Relación con Zona (sector)
  zonaId: {
    type: DataTypes.INTEGER,
    allowNull: true, // Inicialmente opcional para migración
    references: {
      model: 'zonas',
      key: 'id'
    },
    comment: 'Zona/Sector donde se ubica la parcela'
  }
}, {
  timestamps: false
});

module.exports = Parcela;
