const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const EtapaParametro = sequelize.define('etapaParametro', {
  etapaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: {
      model: 'etapasFisiologicasCultivos',
      key: 'id'
    }
  },
  parametroId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    // Sin references - permite IDs de parametroSuelos Y parametroArquitecturaPlanta
  },
  min: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  max: {
    type: DataTypes.FLOAT,
    allowNull: false
  }
}, {
  timestamps: false,
  // Desactivar auto-incremento del ID ya que usamos clave primaria compuesta
  autoIncrement: false
});

module.exports = EtapaParametro;
