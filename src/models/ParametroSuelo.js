const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const ParametroSuelo = sequelize.define('parametroSuelo', {
  grupoId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'grupoParametrosSuelos',
      key: 'id'
    }
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  unidad: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  categoria: {
    type: DataTypes.ENUM('fisicos', 'quimicos', 'biologicos', 'macronutrientes', 'micronutrientes', 'salinidad'),
    allowNull: false,
  },
  tipo: {
    type: DataTypes.ENUM('suelo', 'cultivo'),
    allowNull: false,
    defaultValue: 'suelo',
  },
  subcategoria: {
    type: DataTypes.STRING(50),
    allowNull: true,
    validate: {
      isValidSubcategoria(value) {
        // Si es tipo cultivo, debe tener subcategoría
        if (this.tipo === 'cultivo' && !value) {
          throw new Error('Los parámetros de cultivo requieren subcategoría');
        }
        // Si es tipo suelo, no debe tener subcategoría
        if (this.tipo === 'suelo' && value) {
          throw new Error('Los parámetros de suelo no deben tener subcategoría');
        }
        // Validar valores permitidos para subcategoría
        if (value && !['fenologia', 'desarrollo', 'produccion', 'sanidad'].includes(value)) {
          throw new Error('Subcategoría inválida. Valores permitidos: fenologia, desarrollo, produccion, sanidad');
        }
      }
    }
  },
  orden: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // Rangos detallados
  criticoBajo: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  aceptableBajoMin: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  aceptableBajoMax: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  optimoMin: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  optimoMax: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  aceptableAltoMin: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  aceptableAltoMax: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  criticoAlto: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  requerido: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  }
}, {
  timestamps: false
});

module.exports = ParametroSuelo;
