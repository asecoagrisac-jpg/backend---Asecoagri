const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const EvaluacionParametros = sequelize.define('evaluacionParametros', {
  evaluacionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'evaluacionCampos',
      key: 'id'
    }
  },
  parametroId: {
    type: DataTypes.INTEGER,
    allowNull: false
    // Sin references - permite IDs de parametroSuelos Y parametroArquitecturaPlanta  
  },
  valor: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  estado: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'OPTIMO, ACEPTABLE_BAJO, ACEPTABLE_ALTO, CRITICO_BAJO, CRITICO_ALTO'
  }
}, {
  timestamps: true
});

module.exports = EvaluacionParametros;