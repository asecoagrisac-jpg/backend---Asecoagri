const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Solo validar variables de Wasabi en producción
if (process.env.NODE_ENV === 'production') {
    if (!process.env.WASABI_ACCESS_KEY) {
        console.error('❌ ERROR: WASABI_ACCESS_KEY environment variable is required in production');
        process.exit(1);
    }

    if (!process.env.WASABI_SECRET_KEY) {
        console.error('❌ ERROR: WASABI_SECRET_KEY environment variable is required in production');
        process.exit(1);
    }

    if (!process.env.WASABI_BUCKET_NAME) {
        console.error('❌ ERROR: WASABI_BUCKET_NAME environment variable is required in production');
        process.exit(1);
    }

    if (!process.env.WASABI_REGION) {
        console.error('❌ ERROR: WASABI_REGION environment variable is required in production');
        process.exit(1);
    }

    if (!process.env.WASABI_ENDPOINT) {
        console.error('❌ ERROR: WASABI_ENDPOINT environment variable is required in production');
        process.exit(1);
    }
}

// Solo crear cliente S3 en producción
const s3Client = process.env.NODE_ENV === 'production' ? new AWS.S3({
  accessKeyId: process.env.WASABI_ACCESS_KEY,
  secretAccessKey: process.env.WASABI_SECRET_KEY,
  endpoint: process.env.WASABI_ENDPOINT,
  region: process.env.WASABI_REGION,
  s3ForcePathStyle: true
}) : null;

// Función híbrida para subir archivos
const uploadFile = async (input, fileName) => {
  try {
    // Generar nombre con extensión .webp
    const webpFileName = `${path.parse(fileName).name}.webp`;
    
    // Convertir imagen a WebP usando Sharp
    let webpBuffer;
    if (typeof input === 'string') {
      // input es filePath (desarrollo)
      console.log('📁 [WASABI] Procesando desde archivo:', input);
      webpBuffer = await sharp(input)
        .webp({ quality: 85 })
        .toBuffer();
    } else {
      // input es buffer (producción)
      console.log('💾 [WASABI] Procesando desde buffer');
      webpBuffer = await sharp(input)
        .webp({ quality: 85 })
        .toBuffer();
    }
    
    if (process.env.NODE_ENV === 'production') {
      // PRODUCCIÓN: Subir a Wasabi
      const key = `agricola/parcelas/${webpFileName}`;
      
      const params = {
        Bucket: process.env.WASABI_BUCKET_NAME,
        Key: key,
        Body: webpBuffer,
        ContentType: 'image/webp',
        ACL: 'public-read'
      };

      await s3Client.upload(params).promise();
      // Generar URL de proxy a través del backend
      const backendUrl = process.env.BACKEND_URL || 'http://localhost:11001';
      const url = `${backendUrl}/api/files/key/${encodeURIComponent(key)}`;
      
      console.log('✅ Archivo convertido a WebP y subido a Wasabi (PRODUCCIÓN)');
      console.log('🔗 [WASABI] Key en S3:', key);
      console.log('🔗 [WASABI] URL de proxy generada:', url);
      console.log('🔗 [WASABI] URL encodedURIComponent:', encodeURIComponent(key));
      
      return {
        url: url,
        key: key
      };
    } else {
      // DESARROLLO: Guardar localmente como WebP
      const uploadsDir = path.join(__dirname, '../../uploads/parcelas');
      
      // Crear directorio si no existe
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      // Guardar archivo WebP local
      const localPath = path.join(uploadsDir, webpFileName);
      fs.writeFileSync(localPath, webpBuffer);
      
      const localUrl = `/uploads/parcelas/${webpFileName}`;
      
      console.log('✅ Archivo convertido a WebP y guardado localmente (DESARROLLO)');
      return {
        url: localUrl,
        key: webpFileName
      };
    }
  } catch (error) {
    console.error('Error procesando imagen:', error);
    throw error;
  }
};

// Función híbrida para eliminar archivos
const deleteFile = async (key) => {
  if (process.env.NODE_ENV === 'production') {
    // PRODUCCIÓN: Eliminar de Wasabi
    try {
      if (!key) return false;
      
      const params = {
        Bucket: process.env.WASABI_BUCKET_NAME,
        Key: key
      };

      const result = await s3Client.deleteObject(params).promise();
      console.log(`🗑️ Archivo eliminado de Wasabi (PRODUCCIÓN): ${key}`);
      return true;
    } catch (error) {
      console.error('Error eliminando de Wasabi:', error);
      return false;
    }
  } else {
    // DESARROLLO: Eliminar archivo local
    try {
      if (!key) return false;
      
      const uploadsDir = path.join(__dirname, '../../uploads/parcelas');
      const localPath = path.join(uploadsDir, key);
      
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
        console.log(`🗑️ Archivo eliminado localmente (DESARROLLO): ${key}`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error eliminando archivo local:', error);
      return false;
    }
  }
};

module.exports = { 
  s3Client, 
  uploadFile, 
  deleteFile,
  // Mantener nombres antiguos para compatibilidad
  uploadToWasabi: uploadFile,
  deleteFromWasabi: deleteFile
};