const AWS = require('aws-sdk');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const cron = require('node-cron');

class BackupService {
  constructor() {
    // Configurar cliente S3 para Wasabi
    this.s3 = new AWS.S3({
      accessKeyId: process.env.WASABI_ACCESS_KEY,
      secretAccessKey: process.env.WASABI_SECRET_KEY,
      endpoint: process.env.WASABI_ENDPOINT,
      region: process.env.WASABI_REGION,
      s3ForcePathStyle: true,
    });

    this.backupBucket = process.env.WASABI_BACKUP_BUCKET || 'agronomia-backups';
    this.databaseUrl = process.env.DATABASE_URL;
  }

  /**
   * Crear backup de la base de datos PostgreSQL
   */
  async createDatabaseBackup() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `agronomia-backup-${timestamp}.sql`;
      
      // Usar directorio temporal multiplataforma
      const backupPath = path.join(os.tmpdir(), backupFileName);

      console.log('🗄️ [BACKUP] Iniciando backup de base de datos...');
      console.log('📅 [BACKUP] Timestamp:', timestamp);

      // Ejecutar pg_dump
      await this.executeCommand(`pg_dump "${this.databaseUrl}" > "${backupPath}"`);
      
      // Verificar que el archivo se creó correctamente
      const stats = fs.statSync(backupPath);
      console.log('📊 [BACKUP] Tamaño del backup:', this.formatBytes(stats.size));

      // Subir a Wasabi S3
      const fileContent = fs.readFileSync(backupPath);
      const uploadParams = {
        Bucket: this.backupBucket,
        Key: `database-backups/${backupFileName}`,
        Body: fileContent,
        ContentType: 'application/sql',
      };

      const uploadResult = await this.s3.upload(uploadParams).promise();
      console.log('☁️ [BACKUP] Subido a Wasabi:', uploadResult.Location);

      // Limpiar archivo temporal
      fs.unlinkSync(backupPath);
      console.log('🗑️ [BACKUP] Archivo temporal eliminado');

      console.log('✅ [BACKUP] Backup completado exitosamente');

      return {
        success: true,
        fileName: backupFileName,
        size: stats.size,
        uploadLocation: uploadResult.Location,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('❌ [BACKUP] Error creando backup:', error.message);
      throw error;
    }
  }

  /**
   * Programar backup automático diario
   */
  scheduleAutoBackup() {
    // Backup diario a las 3:00 AM
    cron.schedule('0 3 * * *', async () => {
      console.log('⏰ [BACKUP] Iniciando backup automático diario...');
      try {
        await this.createDatabaseBackup();
        console.log('✅ [BACKUP] Backup automático completado');
      } catch (error) {
        console.error('❌ [BACKUP] Error en backup automático:', error.message);
      }
    });

    // Limpieza automática semanal (domingos a las 2:00 AM)
    cron.schedule('0 2 * * 0', async () => {
      console.log('🧹 [BACKUP] Iniciando limpieza automática...');
      try {
        await this.cleanOldBackups();
        console.log('✅ [BACKUP] Limpieza automática completada');
      } catch (error) {
        console.error('❌ [BACKUP] Error en limpieza automática:', error.message);
      }
    });

    console.log('⏰ [BACKUP] Backup automático programado:');
    console.log('   📅 Backup diario: 3:00 AM');
    console.log('   🧹 Limpieza: Domingos 2:00 AM');
  }

  /**
   * Listar todos los backups disponibles
   */
  async listBackups() {
    try {
      const params = {
        Bucket: this.backupBucket,
        Prefix: 'database-backups/'
      };

      const result = await this.s3.listObjectsV2(params).promise();
      
      const backups = result.Contents.map(item => ({
        fileName: path.basename(item.Key),
        key: item.Key,
        size: item.Size,
        lastModified: item.LastModified,
        sizeFormatted: this.formatBytes(item.Size)
      })).sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));

      return backups;
    } catch (error) {
      console.error('❌ [BACKUP] Error listando backups:', error.message);
      throw error;
    }
  }

  /**
   * Limpiar backups antiguos (mantener solo 30 días)
   */
  async cleanOldBackups() {
    try {
      console.log('🧹 [BACKUP] Iniciando limpieza de backups antiguos...');
      
      const backups = await this.listBackups();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      let deletedCount = 0;
      let savedSpace = 0;

      for (const backup of backups) {
        if (new Date(backup.lastModified) < thirtyDaysAgo) {
          console.log(`🗑️ [BACKUP] Eliminando backup antiguo: ${backup.fileName}`);
          
          await this.s3.deleteObject({
            Bucket: this.backupBucket,
            Key: backup.key
          }).promise();

          deletedCount++;
          savedSpace += backup.size;
        }
      }

      console.log(`✅ [BACKUP] Limpieza completada:`);
      console.log(`   📁 Backups eliminados: ${deletedCount}`);
      console.log(`   💾 Espacio liberado: ${this.formatBytes(savedSpace)}`);
      console.log(`   📊 Backups restantes: ${backups.length - deletedCount}`);

      return {
        deleted: deletedCount,
        spaceSaved: savedSpace,
        remaining: backups.length - deletedCount
      };

    } catch (error) {
      console.error('❌ [BACKUP] Error limpiando backups:', error.message);
      throw error;
    }
  }

  /**
   * Obtener estado del sistema de backup
   */
  async getBackupStatus() {
    try {
      const backups = await this.listBackups();
      const latestBackup = backups[0];
      
      const now = new Date();
      const lastBackupAge = latestBackup 
        ? Math.floor((now - new Date(latestBackup.lastModified)) / (1000 * 60 * 60)) 
        : null;

      const totalSize = backups.reduce((sum, backup) => sum + backup.size, 0);

      return {
        totalBackups: backups.length,
        latestBackup: latestBackup || null,
        lastBackupAgeHours: lastBackupAge,
        totalSizeBytes: totalSize,
        totalSizeFormatted: this.formatBytes(totalSize),
        systemHealth: lastBackupAge && lastBackupAge > 26 ? 'needs_backup' : 'healthy'
      };
    } catch (error) {
      console.error('❌ [BACKUP] Error obteniendo estado:', error.message);
      return {
        systemHealth: 'error',
        error: error.message
      };
    }
  }

  /**
   * Ejecutar comando de sistema
   */
  executeCommand(command) {
    return new Promise((resolve, reject) => {
      exec(command, (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`Command failed: ${error.message}`));
        } else {
          resolve({ stdout, stderr });
        }
      });
    });
  }

  /**
   * Formatear bytes en formato legible
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

module.exports = BackupService;