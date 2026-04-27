const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const Cliente = sequelize.define('cliente', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: true, // Permitir null para prospectos vacíos
  },
  dni: {
    type: DataTypes.STRING(9),
    allowNull: true, // Permitir null para prospectos
    unique: true,
    validate: {
      // Solo validar si no está vacío (para prospectos)
      customDni(value) {
        if (value && value.trim() !== '') {
          const dniRegex = /^[0-9]{8,9}$/i;
          if (!dniRegex.test(value)) {
            throw new Error('El DNI solo puede contener números de 8-9 dígitos');
          }
          if (value.length < 8 || value.length > 9) {
            throw new Error('El DNI debe tener entre 8 y 9 dígitos');
          }
        }
      }
    }
  },
  telefono: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      // Solo validar si no está vacío
      customTelefono(value) {
        if (value && value.trim() !== '') {
          const telefonoRegex = /^[0-9+\s-]+$/i;
          if (!telefonoRegex.test(value)) {
            throw new Error('El teléfono solo puede contener números, +, espacios y guiones');
          }
        }
      }
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
    validate: {
      // Solo validar email si no está vacío
      customEmail(value) {
        if (value && value.trim() !== '') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            throw new Error('Debe ser un email válido');
          }
        }
      }
    }
  },
  direccion: {
    type: DataTypes.STRING,
    allowNull: true, // Ahora es opcional ya que se puede formar con los campos geográficos
  },
  // Campos de ubicación geográfica
  region: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Región geográfica del cliente'
  },
  provincia: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Provincia del cliente'
  },
  distrito: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Distrito del cliente'
  },
  centro_poblado: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Centro poblado del cliente'
  },
  // Campos de identificación nuevos (DNI o RUC)
  tipoDocumento: {
    type: DataTypes.ENUM('DNI', 'RUC'),
    allowNull: true,
    defaultValue: 'DNI',
    comment: 'Tipo de documento: DNI (8 dígitos) o RUC (11 dígitos)'
  },
  numeroDocumento: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true,
    comment: 'Número del documento según tipo (DNI: 8 dígitos, RUC: 11 dígitos)',
    validate: {
      validarDocumento(value) {
        if (value && value.trim() !== '') {
          const tipo = this.tipoDocumento;

          if (tipo === 'DNI') {
            if (!/^\d{8}$/.test(value)) {
              throw new Error('DNI debe tener exactamente 8 dígitos numéricos');
            }
          } else if (tipo === 'RUC') {
            if (!/^\d{11}$/.test(value)) {
              throw new Error('RUC debe tener exactamente 11 dígitos numéricos');
            }
          }
        }
      }
    }
  },
  // Tipo de cliente según actividad
  tipoCliente: {
    type: DataTypes.ENUM('productor', 'empresa'),
    allowNull: true,
    defaultValue: 'productor',
    comment: 'Tipo de cliente: productor (persona natural), empresa (persona jurídica)'
  },
  // Relación con User (usuario que creó el cliente)
  userId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'users',
      key: 'id'
    },
    allowNull: true
  },
  // Estado del cliente
  estado: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'regular',
    validate: {
      isIn: [['regular', 'prospecto', 'no_grato']]
    }
  }
}, {
  timestamps: true,
});

module.exports = Cliente;
