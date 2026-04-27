const catchError = require('../utils/catchError');
const Parcela = require('../models/Parcela');
const Cliente = require('../models/Cliente');
const TipoSuelo = require('../models/TipoSuelo');
const Cultivos = require('../models/Cultivos');
const Zona = require('../models/Zona');
const sequelize = require('../utils/connection');
const fs = require('fs');
const path = require('path');

// Sistema híbrido de archivos
const { uploadFile, deleteFile } = require('../config/wasabi');
console.log(`✅ Sistema de archivos configurado para: ${process.env.NODE_ENV === 'production' ? 'PRODUCCIÓN (Wasabi)' : 'DESARROLLO (Local)'}`);

// Importar las asociaciones
require('../models/Index');

// Helper para manejar subida de fotos
const handlePhotoUpload = async (file, oldFotoUrl = null, oldPublicId = null) => {
  try {
    // 1. Eliminar foto anterior si existe
    if (oldPublicId) {
      console.log(`🗑️ Eliminando foto anterior: ${oldPublicId}`);
      await deleteFile(oldPublicId);
    }
    
    // 2. Subir nueva foto (híbrido: local en desarrollo, Wasabi en producción)
    let input, fileName;
    if (process.env.NODE_ENV === 'production') {
      // Producción: usar buffer (memory storage)
      console.log(`📤 Subiendo nueva foto: ${file.originalname}`);
      input = file.buffer;
      fileName = file.originalname;
    } else {
      // Desarrollo: usar path (disk storage)
      console.log(`📤 Subiendo nueva foto: ${file.path}`);
      input = file.path;
      fileName = file.filename;
    }
    
    const result = await uploadFile(input, fileName);
    
    // 3. Limpiar archivo temporal solo en desarrollo
    if (process.env.NODE_ENV === 'development' && file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
      console.log(`🗑️ Archivo temporal eliminado: ${file.path}`);
    }
    
    return {
      url: result.url,
      publicId: result.key
    };
  } catch (error) {
    console.error('❌ Error en handlePhotoUpload:', error);
    
    // Limpiar archivo temporal si hay error (solo desarrollo)
    if (process.env.NODE_ENV === 'development' && file && file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    
    throw error;
  }
};

const getAll = catchError(async(req, res) => {
    const { id: userId, rol, zonasIds } = req.user;

    console.log('\n🌾 ========== PARCELAS - getAll ==========');
    console.log('👤 Usuario ID:', userId);
    console.log('🎭 Rol:', rol);
    console.log('🗺️  zonasIds del usuario:', JSON.stringify(zonasIds));
    console.log('📊 Tipo de zonasIds:', typeof zonasIds, Array.isArray(zonasIds) ? '(es array)' : '(NO es array)');

    // Construir condición WHERE según el rol del usuario
    let whereCondition = {};

    // Solo administrador ve todas las parcelas
    // Supervisor y promotor solo ven parcelas de sus zonas asignadas
    if (rol !== 'administrador') {
        if (!zonasIds || zonasIds.length === 0) {
            console.log('⚠️  Usuario sin zonas asignadas - retornando array vacío');
            console.log('==========================================\n');
            return res.json([]);
        }
        whereCondition.zonaId = zonasIds;
        console.log('🔍 WHERE condition:', JSON.stringify(whereCondition));
    } else {
        console.log('👑 Administrador - sin filtro de zonas');
    }

    const results = await Parcela.findAll({
        where: whereCondition,
        include: [
            {
                model: Cliente,
                as: 'cliente',
                attributes: ['id', 'nombre', 'email']
            },
            {
                model: TipoSuelo,
                as: 'tipoSuelo',
                attributes: ['id', 'nombre']
            },
            {
                model: Cultivos,
                as: 'cultivos',
                attributes: ['id', 'nombre'],
                through: { attributes: ['area'] }
            },
            {
                model: Zona,
                as: 'zona',
                attributes: ['id', 'nombre', 'Zona']
            }
        ]
    });

    console.log('✅ Parcelas encontradas:', results.length);
    if (results.length > 0) {
        console.log('📋 Zonas de las parcelas:', [...new Set(results.map(p => p.zonaId))]);
    }
    console.log('==========================================\n');

    return res.json(results);
});

const create = catchError(async(req, res) => {
    let data = req.body;

    // Si viene FormData, parsear campos numéricos y JSON
    if (typeof data.extension === 'string') data.extension = parseFloat(data.extension);
    if (typeof data.clienteId === 'string') data.clienteId = parseInt(data.clienteId);
    if (typeof data.tipoSueloId === 'string') data.tipoSueloId = parseInt(data.tipoSueloId);
    if (typeof data.zonaId === 'string') data.zonaId = parseInt(data.zonaId);
    if (typeof data.latitud === 'string') data.latitud = data.latitud === 'null' ? null : parseFloat(data.latitud);
    if (typeof data.longitud === 'string') data.longitud = data.longitud === 'null' ? null : parseFloat(data.longitud);
    
    if (typeof data.cultivosConArea === 'string') {
        try {
            data.cultivosConArea = JSON.parse(data.cultivosConArea);
        } catch (e) {
            console.error('Error parsing cultivosConArea:', e);
        }
    }
    
    if (Array.isArray(data)) {
        const result = await Parcela.bulkCreate(data);
        return res.status(201).json(result);
    }

    // Extraer datos de relaciones muchos-a-muchos
    const { cultivos, cultivosConArea, ...parcelaData } = data;
    
    // Manejar subida de foto si existe
    if (req.file) {
        const photoResult = await handlePhotoUpload(req.file);
        parcelaData.fotoUrl = photoResult.url;
        parcelaData.fotoPublicId = photoResult.publicId;
    }
    
    // Crear la parcela
    const parcela = await Parcela.create(parcelaData);
    
    // Asociar cultivos con área si se proporcionaron
    if (cultivosConArea && Array.isArray(cultivosConArea)) {
        // cultivosConArea es un array de objetos: [{id: 1, area: 8.0}, {id: 2, area: 4.0}]
        
        // Método alternativo: usar setCultivos con through data
        const cultivosIds = cultivosConArea.map(c => c.id);
        await parcela.setCultivos(cultivosIds);
        
        // Luego actualizar las áreas manualmente
        for (const cultivo of cultivosConArea) {
            await sequelize.query(
                `UPDATE "ParcelaCultivo" SET "area" = :area WHERE "parcelaId" = :parcelaId AND "cultivoId" = :cultivoId`,
                {
                    replacements: {
                        area: cultivo.area,
                        parcelaId: parcela.id,
                        cultivoId: cultivo.id
                    }
                }
            );
        }
    } else if (cultivos && Array.isArray(cultivos)) {
        // Compatibilidad con formato anterior (sin área específica)
        await parcela.setCultivos(cultivos);
    }
    
    
    // Retornar parcela con relaciones
    const result = await Parcela.findByPk(parcela.id, {
        include: [
            { model: Cliente, as: 'cliente', attributes: ['id', 'nombre', 'email'] },
            { model: TipoSuelo, as: 'tipoSuelo', attributes: ['id', 'nombre'] },
            { model: Cultivos, as: 'cultivos', attributes: ['id', 'nombre'], through: { attributes: ['area'] } },
            { model: Zona, as: 'zona', attributes: ['id', 'nombre', 'Zona'] }
        ]
    });

    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Parcela.findByPk(id, {
        include: [
            {
                model: Cliente,
                as: 'cliente',
                attributes: ['id', 'nombre', 'email']
            },
            {
                model: TipoSuelo,
                as: 'tipoSuelo',
                attributes: ['id', 'nombre']
            },
            {
                model: Cultivos,
                as: 'cultivos',
                attributes: ['id', 'nombre'],
                through: { attributes: ['area'] }
            },
            {
                model: Zona,
                as: 'zona',
                attributes: ['id', 'nombre', 'Zona']
            }
        ]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    
    // Obtener parcela antes de eliminarla
    const parcela = await Parcela.findByPk(id);
    if (!parcela) return res.sendStatus(404);
    
    // Eliminar foto asociada si existe
    if (parcela.fotoPublicId) {
        console.log(`🗑️ Eliminando foto de parcela: ${parcela.fotoPublicId}`);
        await deleteFile(parcela.fotoPublicId);
    }
    
    // Eliminar parcela de BD
    await Parcela.destroy({ where: {id} });
    console.log(`✅ Parcela ${id} y su foto eliminadas`);
    
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    let data = req.body;
    
    // Si viene FormData, parsear campos numéricos y JSON
    if (typeof data.extension === 'string') data.extension = parseFloat(data.extension);
    if (typeof data.clienteId === 'string') data.clienteId = parseInt(data.clienteId);
    if (typeof data.tipoSueloId === 'string') data.tipoSueloId = parseInt(data.tipoSueloId);
    if (typeof data.zonaId === 'string') data.zonaId = parseInt(data.zonaId);
    if (typeof data.latitud === 'string') data.latitud = data.latitud === 'null' ? null : parseFloat(data.latitud);
    if (typeof data.longitud === 'string') data.longitud = data.longitud === 'null' ? null : parseFloat(data.longitud);
    
    if (typeof data.cultivosConArea === 'string') {
        try {
            data.cultivosConArea = JSON.parse(data.cultivosConArea);
        } catch (e) {
            console.error('Error parsing cultivosConArea:', e);
        }
    }
    
    // Verificar que la parcela existe
    const parcela = await Parcela.findByPk(id);
    if (!parcela) return res.sendStatus(404);
    
    // Extraer datos de relaciones muchos-a-muchos
    const { cultivos, cultivosConArea, ...parcelaData } = data;
    
    // Manejar subida de foto si existe - Reemplazo Inteligente
    if (req.file) {
        const photoResult = await handlePhotoUpload(req.file, parcela.fotoUrl, parcela.fotoPublicId);
        parcelaData.fotoUrl = photoResult.url;
        parcelaData.fotoPublicId = photoResult.publicId;
    }
    
    // Actualizar datos básicos de la parcela
    await parcela.update(parcelaData);
    
    // Actualizar cultivos con área si se proporcionaron
    if (cultivosConArea && Array.isArray(cultivosConArea)) {
        
        // Primero establecer los cultivos
        const cultivosIds = cultivosConArea.map(c => c.id);
        await parcela.setCultivos(cultivosIds);
        
        // Luego actualizar las áreas manualmente
        for (const cultivo of cultivosConArea) {
            await sequelize.query(
                `UPDATE "ParcelaCultivo" SET "area" = :area WHERE "parcelaId" = :parcelaId AND "cultivoId" = :cultivoId`,
                {
                    replacements: {
                        area: cultivo.area,
                        parcelaId: parcela.id,
                        cultivoId: cultivo.id
                    }
                }
            );
        }
    } else if (cultivos && Array.isArray(cultivos)) {
        // Compatibilidad con formato anterior
        await parcela.setCultivos(cultivos);
    }
    
    
    // Retornar parcela actualizada con relaciones
    const result = await Parcela.findByPk(id, {
        include: [
            { model: Cliente, as: 'cliente', attributes: ['id', 'nombre', 'email'] },
            { model: TipoSuelo, as: 'tipoSuelo', attributes: ['id', 'nombre'] },
            { model: Cultivos, as: 'cultivos', attributes: ['id', 'nombre'], through: { attributes: ['area'] } },
            { model: Zona, as: 'zona', attributes: ['id', 'nombre', 'Zona'] }
        ]
    });

    return res.json(result);
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update
}