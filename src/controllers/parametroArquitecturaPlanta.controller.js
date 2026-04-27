const catchError = require('../utils/catchError');
const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');

const getAll = catchError(async(req, res) => {
    const results = await ParametroArquitecturaPlanta.findAll({
        // Mostrar todos los parámetros (activos e inactivos)
        // Ordenar: primero activos, luego inactivos, después por nombre
        order: [
            ['activo', 'DESC'], // activos primero (true > false)
            ['nombre', 'ASC']   // luego alfabéticamente
        ]
    });
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;
    
    console.log('=== CREANDO PARÁMETRO ARQUITECTURA PLANTA ===');
    console.log('Datos recibidos:', JSON.stringify(data, null, 2));
    
    // Asegurar que la secuencia esté configurada correctamente para IDs >= 1000
    const sequelize = ParametroArquitecturaPlanta.sequelize;
    
    // Verificar ID más alto actual
    const maxId = await ParametroArquitecturaPlanta.max('id');
    const nextId = Math.max(1000, (maxId || 0) + 1);
    
    console.log('🔍 ID más alto actual:', maxId);
    console.log('🎯 Próximo ID será:', nextId);
    
    // Configurar la secuencia si es necesario
    if (nextId >= 1000) {
        await sequelize.query(`SELECT setval('"parametroArquitecturaPlanta_id_seq"', ${nextId - 1})`);
    }
    
    const result = await ParametroArquitecturaPlanta.create(data);
    console.log('✅ Parámetro creado con ID:', result.id);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ParametroArquitecturaPlanta.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const data = req.body;
    
    console.log('=== ACTUALIZANDO PARÁMETRO ARQUITECTURA PLANTA ===');
    console.log('ID:', id);
    console.log('Datos:', JSON.stringify(data, null, 2));
    
    const result = await ParametroArquitecturaPlanta.update(
        data,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

const destroy = catchError(async(req, res) => {
    const { id } = req.params;

    // Hard delete: eliminación física
    const result = await ParametroArquitecturaPlanta.destroy({
        where: { id }
    });

    if(result === 0) return res.sendStatus(404);
    return res.sendStatus(204);
});

module.exports = {
    getAll,
    create,
    getOne,
    update,
    destroy
};