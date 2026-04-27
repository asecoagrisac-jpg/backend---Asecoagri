const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const User = sequelize.define('user', {
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  passwordPlano: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  rol: {
    type: DataTypes.ENUM('administrador', 'supervisor', 'promotor'),
    allowNull: false,
  },
  zonasIds: { // 🔗 Array de zonas asignadas (múltiples sectores)
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    allowNull: true,
    defaultValue: []
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
}, {
  timestamps: false, // si no usas createdAt/updatedAt
});

User.prototype.toJSON = function(){
    const values = Object.assign({}, this.get());
    
    // Solo eliminar password si no es una petición de admin
    if (!this._includePassword) {
        delete values.password;
    }
    
    return values;
};

User.prototype.includePassword = function() {
    this._includePassword = true;
    return this;
};

module.exports = User;
