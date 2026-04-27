const { Sequelize } = require('sequelize');
const path = require('path');

// ===========================================================================
//  🔧 CONFIGURACIÓN DE CONEXIÓN A BASE DE DATOS
// ===========================================================================
//
//  MODOS DISPONIBLES:
//  ┌─────────────────┬──────────────────────────────────────────────────────┐
//  │ NODE_ENV        │ Descripción                                          │
//  ├─────────────────┼──────────────────────────────────────────────────────┤
//  │ development     │ BD local (localhost), logs SQL habilitados           │
//  │ local           │ ⚠️ BD RAILWAY desde localhost, logs habilitados      │
//  │ production      │ BD Railway, SSL habilitado, logs deshabilitados      │
//  └─────────────────┴──────────────────────────────────────────────────────┘
//
//  ARCHIVOS .env:
//  - .env.development  → Para desarrollo con BD local
//  - .env.local        → Para desarrollo LOCAL con BD de Railway
//  - .env.production   → Para producción en Railway
//
// ===========================================================================

// Determinar qué archivo .env cargar según NODE_ENV
let envFile;
switch (process.env.NODE_ENV) {
    case 'production':
        envFile = '.env.production';
        break;
    case 'local':
        // ⚠️ MODO LOCAL: Desarrollo en tu máquina pero conectado a BD de Railway
        envFile = '.env.local';
        break;
    case 'development':
    default:
        envFile = '.env.development';
        break;
}

// Cargar primero el archivo específico del entorno, luego .env como fallback
require('dotenv').config({ path: path.resolve(__dirname, '../../', envFile) });
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// ===========================================================================
//  🔍 VALIDACIONES DE VARIABLES DE ENTORNO
// ===========================================================================

if (!process.env.DATABASE_URL) {
    console.error('❌ ERROR: DATABASE_URL environment variable is required');
    console.error(`   Buscando en: ${envFile} o .env`);
    process.exit(1);
}

if (!process.env.NODE_ENV) {
    console.error('❌ ERROR: NODE_ENV environment variable is required');
    process.exit(1);
}

// ===========================================================================
//  🌍 CONFIGURACIÓN SEGÚN ENTORNO
// ===========================================================================

const isProduction = process.env.NODE_ENV === 'production';
const isLocal = process.env.NODE_ENV === 'local';
const isDevelopment = process.env.NODE_ENV === 'development';

// SSL es necesario para Railway (tanto en producción como en modo local)
const requireSSL = isProduction || isLocal;

// Logs SQL solo en desarrollo y local
const enableLogs = !isProduction;

// ===========================================================================
//  📋 LOGS DE CONFIGURACIÓN
// ===========================================================================

console.log('\n' + '='.repeat(60));
console.log('🔧 CONFIGURACIÓN DE BASE DE DATOS');
console.log('='.repeat(60));
console.log(`📍 Entorno (NODE_ENV): ${process.env.NODE_ENV}`);
console.log(`📁 Archivo .env: ${envFile}`);
console.log(`🔒 SSL: ${requireSSL ? 'HABILITADO (Railway)' : 'deshabilitado (local)'}`);
console.log(`📝 Logs SQL: ${enableLogs ? 'habilitados' : 'deshabilitados'}`);

// ⚠️ Advertencia especial para modo LOCAL
if (isLocal) {
    console.log('');
    console.log('⚠️'.repeat(30));
    console.log('⚠️  MODO LOCAL - CONECTADO A BD DE RAILWAY (PRODUCCIÓN)  ⚠️');
    console.log('⚠️  Los cambios en la BD afectan a TODOS los usuarios    ⚠️');
    console.log('⚠️'.repeat(30));
}

console.log('='.repeat(60) + '\n');

// ===========================================================================
//  🗄️ INSTANCIA DE SEQUELIZE
// ===========================================================================

const sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    dialectOptions: {
        // SSL requerido para conexiones a Railway (producción y local)
        ssl: requireSSL ? {
            require: true,
            rejectUnauthorized: false
        } : false
    },
    // Logs SQL en desarrollo y local para debugging
    logging: enableLogs ? console.log : false,
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    }
});

module.exports = sequelize;
