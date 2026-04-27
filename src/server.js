const app = require('./app');
const sequelize = require('./utils/connection');

const PORT = process.env.PORT;

if (!PORT) {
    console.error('❌ ERROR: PORT environment variable is required');
    process.exit(1);
}

const main = async () => {
    try {
        console.log('🚀 Iniciando servidor...');
        console.log('📍 Puerto configurado:', PORT);
        console.log('🌍 Entorno:', process.env.NODE_ENV);

        // Eliminar FK problemática si existe (parametroId es polimórfico)
        try {
            await sequelize.query(`
                ALTER TABLE "parametros_historial_etapa"
                DROP CONSTRAINT IF EXISTS "parametros_historial_etapa_parametroId_fkey"
            `);
            console.log('🔧 FK parametros_historial_etapa_parametroId_fkey eliminada o no existía');
        } catch (fkError) {
            console.log('⚠️ No se pudo eliminar FK (puede no existir):', fkError.message);
        }

        // Sincronizar modelos con la base de datos
        await sequelize.sync({ alter: false });
        console.log("✅ DB connected and models synchronized");
        
        app.listen(PORT);
        console.log(`✅ Server running on port ${PORT}`);
        console.log(`🔗 API disponible en: http://localhost:${PORT}`);
        
        // Inicializar sistema de backup en producción
        if (process.env.NODE_ENV === 'production') {
            try {
                console.log('🔧 [BACKUP] Inicializando sistema de backup...');
                const BackupService = require('./services/backupService');
                const backupService = new BackupService();
                backupService.scheduleAutoBackup();
                console.log('✅ [BACKUP] Sistema de backup inicializado');
            } catch (error) {
                console.error('❌ [BACKUP] Error inicializando backup:', error.message);
                // No detenemos el servidor si falla el backup
            }
        } else {
            console.log('⚠️ [BACKUP] Sistema de backup deshabilitado (desarrollo)');
        }
    } catch (error) {
        console.log(error)
    }
}

main();
