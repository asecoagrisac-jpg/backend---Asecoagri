const catchError = require('../utils/catchError');
const DetalleComposicionProducto = require('../models/DetalleComposicionProducto');

const getAll = catchError(async(req, res) => {
    const results = await DetalleComposicionProducto.findAll();
    return res.json(results);
});

const create = catchError(async(req, res) => {
    const data = req.body;

    // Si es un array, usa bulkCreate
    if (Array.isArray(data)) {
        const result = await DetalleComposicionProducto.bulkCreate(data);
        return res.status(201).json(result);
    }

    // Si es un solo objeto, usa create
    const result = await DetalleComposicionProducto.create(data);
    return res.status(201).json(result);
});

const getOne = catchError(async(req, res) => {
    const { productoId, composicionId } = req.params;
    const result = await DetalleComposicionProducto.findOne({
        where: { productoId, composicionId }
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { productoId, composicionId } = req.params;
    await DetalleComposicionProducto.destroy({ 
        where: { productoId, composicionId } 
    });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { productoId, composicionId } = req.params;
    const result = await DetalleComposicionProducto.update(
        req.body,
        { 
            where: { productoId, composicionId }, 
            returning: true 
        }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

// Actualizar todas las composiciones de un producto
const updateProductCompositions = catchError(async(req, res) => {
    const { productoId } = req.params;
    const { composiciones } = req.body; // Array de {composicionId, pureza, compuestoTotal}
    
    // Eliminar todas las composiciones existentes del producto
    await DetalleComposicionProducto.destroy({
        where: { productoId }
    });
    
    // Crear las nuevas composiciones
    if (composiciones && composiciones.length > 0) {
        const associations = composiciones.map(comp => ({
            productoId: productoId,
            composicionId: comp.composicionId,
            pureza: comp.pureza,
            compuestoTotal: comp.compuestoTotal
        }));
        
        await DetalleComposicionProducto.bulkCreate(associations);
    }
    
    return res.json({ message: 'Composiciones del producto actualizadas exitosamente' });
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    updateProductCompositions
}