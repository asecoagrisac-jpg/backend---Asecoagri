const AWS = require('aws-sdk');
const catchError = require('../utils/catchError');

// Configurar Wasabi S3
const s3 = new AWS.S3({
  accessKeyId: process.env.WASABI_ACCESS_KEY,
  secretAccessKey: process.env.WASABI_SECRET_KEY,
  region: process.env.WASABI_REGION || 'us-west-1',
  endpoint: process.env.WASABI_ENDPOINT || 'https://s3.us-west-1.wasabisys.com',
  s3ForcePathStyle: true,
});

// Proxy por cliente y filename
const serveFile = catchError(async (req, res) => {
  const { clientId, filename } = req.params;
  const key = `clients/${clientId}/${filename}`;
  
  try {
    // Verificar si el archivo existe
    const headParams = {
      Bucket: process.env.WASABI_BUCKET_NAME,
      Key: key
    };
    
    await s3.headObject(headParams).promise();
    
    // Obtener el archivo
    const getParams = {
      Bucket: process.env.WASABI_BUCKET_NAME,
      Key: key
    };
    
    const data = await s3.getObject(getParams).promise();
    
    // Configurar headers apropiados
    res.set({
      'Content-Type': data.ContentType || 'application/octet-stream',
      'Content-Length': data.ContentLength,
      'Cache-Control': 'public, max-age=31536000', // 1 año
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    
    // Enviar el archivo al cliente (AWS SDK v2)
    console.log('📤 [PROXY] Enviando archivo al cliente...');
    res.write(data.Body);
    res.end();
    
  } catch (error) {
    if (error.name === 'NoSuchKey' || error.name === 'NotFound') {
      return res.status(404).json({ message: 'File not found' });
    }
    console.error('Error serving file:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Proxy por key completa
const serveFileByKey = catchError(async (req, res) => {
  const key = req.params.key;
  console.log('🔍 [PROXY] Buscando archivo con key:', key);
  console.log('🪣 [PROXY] Bucket:', process.env.WASABI_BUCKET_NAME);
  
  try {
    // Verificar si el archivo existe
    const headParams = {
      Bucket: process.env.WASABI_BUCKET_NAME,
      Key: key
    };
    
    await s3.headObject(headParams).promise();
    
    // Obtener el archivo
    const getParams = {
      Bucket: process.env.WASABI_BUCKET_NAME,
      Key: key
    };
    
    const data = await s3.getObject(getParams).promise();
    
    // Configurar headers apropiados
    res.set({
      'Content-Type': data.ContentType || 'application/octet-stream',
      'Content-Length': data.ContentLength,
      'Cache-Control': 'public, max-age=31536000', // 1 año
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    
    // Enviar el archivo al cliente (AWS SDK v2)
    console.log('📤 [PROXY] Enviando archivo al cliente...');
    res.write(data.Body);
    res.end();
    
  } catch (error) {
    console.error('❌ [PROXY] Error serving file by key:', {
      key: key,
      bucket: process.env.WASABI_BUCKET_NAME,
      errorName: error.name,
      errorMessage: error.message
    });
    
    if (error.name === 'NoSuchKey' || error.name === 'NotFound') {
      return res.status(404).json({ message: 'File not found', key: key });
    }
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
});

module.exports = {
  serveFile,
  serveFileByKey
};