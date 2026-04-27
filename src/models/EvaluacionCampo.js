const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const EvaluacionCampo = sequelize.define('evaluacionCampo', {
  fechaEvaluacion: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  rendimientoEstimado: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  // Rendimiento Teórico calculado con fórmula (Kg/ha)
  rendimientoTeorico: {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: null,
    comment: 'Guarda: golpes, paniculas, granos, peso1000, resultado'
  },
  opinionesTecnica: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  recomendacionesAdicionales: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Relación con Cliente
  clienteId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'clientes',
      key: 'id'
    },
    allowNull: true
  },
  // Relación con Tipo de Evaluación
  tipoEvaluacionId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'tipoEvaluacions',
      key: 'id'
    },
    allowNull: true
  },
  // Relación con Parcela
  parcelaId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'parcelas',
      key: 'id'
    },
    allowNull: true
  },
  // Historial de etapas fisiológicas con parámetros
  historialEtapas: {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: []
  },
  // CAMPOS DE APROBACIÓN
  estado: {
    type: DataTypes.STRING(50),
    defaultValue: 'pendiente',
    allowNull: false,
    validate: {
      isIn: [['pendiente', 'aprobada', 'rechazada']]
    }
  },
  creadoPor: {
    type: DataTypes.INTEGER,
    references: {
      model: 'users',
      key: 'id'
    },
    allowNull: true
  },
  aprobadoPor: {
    type: DataTypes.INTEGER,
    references: {
      model: 'users',
      key: 'id'
    },
    allowNull: true
  },
  rechazadoPor: {
    type: DataTypes.INTEGER,
    references: {
      model: 'users',
      key: 'id'
    },
    allowNull: true
  },
  fechaAprobacion: {
    type: DataTypes.DATE,
    allowNull: true
  },
  fechaRechazo: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // CAMPOS PARA CIERRE DE PROCESO
  estadoProceso: {
    type: DataTypes.STRING(50),
    defaultValue: 'abierto',
    allowNull: false,
    validate: {
      isIn: [['abierto', 'cerrado']]
    },
    comment: 'Estado del proceso: abierto o cerrado'
  },
  fechaCierre: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Fecha de cierre del proceso'
  },
  cierrePor: {
    type: DataTypes.INTEGER,
    references: { model: 'users', key: 'id' },
    allowNull: true
  },
  motivoCierre: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  cierreAnticipado: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
    comment: 'Indica si el proceso fue cerrado anticipadamente sin completar todas las etapas'
  }
});

module.exports = EvaluacionCampo;
