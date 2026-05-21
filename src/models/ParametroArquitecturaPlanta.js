const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ParametroArquitecturaPlanta = sequelize.define('parametroArquitecturaPlanta', {
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Nombre del parámetro (ej: N° de Macollos)'
  },

  // ========================================
  // MÉTODO DE EVALUACIÓN
  // ========================================
  metodo_evaluacion: {
    type: DataTypes.ENUM('simple', 'detallado'),
    allowNull: false,
    defaultValue: 'simple',
    comment: 'Método de evaluación: simple (3 zonas) o detallado (5 zonas)'
  },

  // ========================================
  // CAMPOS MÉTODO SIMPLE (3 ZONAS)
  // ========================================
  valor_min: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true, // Ahora es nullable porque depende del método
    comment: 'Valor mínimo aceptable (usado en método simple)'
  },
  valor_max: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true, // Ahora es nullable porque depende del método
    comment: 'Valor máximo aceptable (usado en método simple)'
  },

  // ========================================
  // CAMPOS MÉTODO DETALLADO (5 ZONAS - 8 PUNTOS)
  // ========================================
  criticoBajo: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite superior de la zona crítico bajo'
  },
  aceptableBajoMin: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite inferior de la zona aceptable bajo'
  },
  aceptableBajoMax: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite superior de la zona aceptable bajo'
  },
  optimoMin: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite inferior de la zona óptimo'
  },
  optimoMax: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite superior de la zona óptimo'
  },
  aceptableAltoMin: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite inferior de la zona aceptable alto'
  },
  aceptableAltoMax: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite superior de la zona aceptable alto'
  },
  criticoAlto: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Límite inferior de la zona crítico alto'
  },

  // ========================================
  // CAMPOS COMUNES
  // ========================================
  unidad: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: 'Unidad de medida (macollos, cm, espigas, etc.)'
  },
  requerido: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Si el parámetro debe llenarse obligatoriamente en cada evaluación'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Si el parámetro está activo'
  }
}, {
  timestamps: true,
  tableName: 'parametroArquitecturaPlanta'
});

module.exports = ParametroArquitecturaPlanta;