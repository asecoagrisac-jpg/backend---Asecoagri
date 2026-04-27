const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const router = require('./routes');
const errorHandler = require('./utils/errorHandler');
require('dotenv').config();

// ===========================================================================
//  🚀 APLICACIÓN EXPRESS - Sistema Agronomía Sr. Stuard
// ===========================================================================
//
//  MODOS DE EJECUCIÓN:
//  ┌─────────────────┬────────────────────────────────────────────────────┐
//  │ NODE_ENV        │ CORS                                               │
//  ├─────────────────┼────────────────────────────────────────────────────┤
//  │ production      │ Solo dominios Railway permitidos                   │
//  │ local           │ localhost:11000 (frontend) + Railway               │
//  │ development     │ Todos los orígenes permitidos                      │
//  └─────────────────┴────────────────────────────────────────────────────┘
//
// ===========================================================================

const app = express();

// ===========================================================================
//  🔒 CONFIGURACIÓN DE CORS SEGÚN ENTORNO
// ===========================================================================

const isProduction = process.env.NODE_ENV === 'production';
const isLocal = process.env.NODE_ENV === 'local';
const isDevelopment = process.env.NODE_ENV === 'development';

let corsOptions;

if (isProduction) {
    // 🔴 PRODUCCIÓN: Solo dominios Railway
    corsOptions = {
        origin: [
            process.env.FRONTEND_URL,
            /\.railway\.app$/,
            /\.up\.railway\.app$/
        ].filter(Boolean),
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    };
    console.log('🔒 CORS: Modo PRODUCCIÓN - Solo dominios Railway permitidos');

} else if (isLocal) {
    // 🟡 LOCAL: localhost + Railway (para desarrollo híbrido)
    corsOptions = {
        origin: [
            'http://localhost:11000',   // Frontend local
            'http://127.0.0.1:11000',   // Frontend local alternativo
            'http://localhost:5173',    // Vite default port
            process.env.FRONTEND_URL,   // Por si acaso
            /\.railway\.app$/,          // Railway (por si accedes desde ahí)
        ].filter(Boolean),
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    };
    console.log('🟡 CORS: Modo LOCAL - localhost:11000 + Railway permitidos');
    console.log('   ⚠️ Recuerda: Estás conectado a la BD de Railway (producción)');

} else {
    // 🟢 DEVELOPMENT: Todos los orígenes (BD local)
    corsOptions = {
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    };
    console.log('🟢 CORS: Modo DESARROLLO - Todos los orígenes permitidos');
}

// ===========================================================================
//  ⚙️ MIDDLEWARES
// ===========================================================================

app.use(express.json());
app.use(helmet({
    crossOriginResourcePolicy: false,
}));
app.use(cors(corsOptions));

// Servir archivos estáticos (fotos subidas temporalmente en desarrollo)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ===========================================================================
//  🛣️ RUTAS
// ===========================================================================

app.use('/api', router);

app.get('/', (req, res) => {
    const modoInfo = isProduction ? '🔴 PRODUCCIÓN' :
                     isLocal ? '🟡 LOCAL (BD Railway)' :
                     '🟢 DESARROLLO';
    return res.send(`
        <h1>🌾 API Agronomía - Sr. Stuard</h1>
        <p>Modo: ${modoInfo}</p>
        <p>Servidor funcionando correctamente</p>
        <p><a href="/api">Ver rutas API</a></p>
    `);
});

// ===========================================================================
//  ❌ MANEJO DE ERRORES
// ===========================================================================

app.use(errorHandler);

module.exports = app;
