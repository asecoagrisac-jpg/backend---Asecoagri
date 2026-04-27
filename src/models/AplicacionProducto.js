const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

const AplicacionProducto = sequelize.define('aplicacionesProductos', {
    faseId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'fasesFertilizacion',
            key: 'id'
        }
    },
    productoId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'productos',
            key: 'id'
        }
    },
    dosis: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
            min: 0.01
        }
    },
    unidad: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
            isIn: [['kg/ha', 'L/ha', 'g/ha', 'mL/ha', 'kg', 'L', 'g', 'mL']]
        }
    },
    frecuencia: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: 'Una vez'
    },
    metodoAplicacion: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: 'Al voleo',
        validate: {
            isIn: [['Al voleo', 'Foliar', 'Goteo', 'Aspersión', 'Incorporado', 'Banda']]
        }
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    // === CAMPOS PARA CÁLCULO DE PRESENTACIONES ===
    areaCultivo: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Hectáreas del cultivo en la parcela (de ParcelaCultivo.area)'
    },
    nutrientes: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Detalle por nutriente: [{composicionId, nombre, pureza, dosisPorHa, totalNutriente, nutrienteRealEntregado}]'
    },
    presentacionesNecesarias: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Número de presentaciones (sacos/envases) necesarias'
    },
    pesoTotalProducto: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Peso total de producto = presentaciones × pesoKg del producto'
    }
}, {
    timestamps: true,
    tableName: 'aplicacionesProductos'
});

module.exports = AplicacionProducto;