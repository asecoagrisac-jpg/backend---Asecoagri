const express = require('express');
const BackupService = require('../services/backupService');
const catchError = require('../utils/catchError');

const router = express.Router();
const backupService = new BackupService();

/**
 * Crear backup manual de la base de datos
 */
router.post('/database', catchError(async (req, res) => {
  console.log('📋 [BACKUP API] Backup manual solicitado por usuario');
  
  const result = await backupService.createDatabaseBackup();
  
  res.json({
    success: true,
    message: 'Backup creado exitosamente',
    backup: result
  });
}));

/**
 * Listar todos los backups disponibles
 */
router.get('/list', catchError(async (req, res) => {
  console.log('📋 [BACKUP API] Lista de backups solicitada');
  
  const backups = await backupService.listBackups();
  
  res.json({
    success: true,
    total: backups.length,
    backups: backups
  });
}));

/**
 * Obtener estado del sistema de backup
 */
router.get('/status', catchError(async (req, res) => {
  console.log('📋 [BACKUP API] Estado del sistema solicitado');
  
  const status = await backupService.getBackupStatus();
  
  res.json({
    success: true,
    status: status
  });
}));

/**
 * Limpiar backups antiguos manualmente
 */
router.delete('/clean', catchError(async (req, res) => {
  console.log('📋 [BACKUP API] Limpieza manual solicitada por usuario');
  
  const result = await backupService.cleanOldBackups();
  
  res.json({
    success: true,
    message: 'Limpieza completada',
    result: result
  });
}));

/**
 * Vista previa de backups que se eliminarían
 */
router.get('/clean-preview', catchError(async (req, res) => {
  console.log('📋 [BACKUP API] Vista previa de limpieza solicitada');
  
  const backups = await backupService.listBackups();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const toDelete = backups.filter(backup => 
    new Date(backup.lastModified) < thirtyDaysAgo
  );

  const totalSpaceToSave = toDelete.reduce((sum, backup) => sum + backup.size, 0);

  res.json({
    success: true,
    preview: {
      toDelete: toDelete.length,
      files: toDelete.map(b => ({
        fileName: b.fileName,
        size: b.sizeFormatted,
        age: Math.floor((new Date() - new Date(b.lastModified)) / (1000 * 60 * 60 * 24))
      })),
      totalSpaceToSave: backupService.formatBytes(totalSpaceToSave),
      currentTotal: backups.length,
      willRemain: backups.length - toDelete.length
    }
  });
}));

module.exports = router;