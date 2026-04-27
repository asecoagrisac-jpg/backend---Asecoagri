const catchError = require('../utils/catchError');
const ProblemasFitosanitariasEvaluacion = require('../models/ProblemasFitosanitariasEvaluacion');
const TipoProblemaFilosanitarios = require('../models/TipoProblemasFilosanitarios');
const Productos = require('../models/Productos');
const EvaluacionCampo = require('../models/EvaluacionCampo');
const { generarRecomendacionesFitosanitario } = require('../services/recomendacionGenerator');

const getAll = catchError(async(req, res) => {
    const results = await ProblemasFitosanitariasEvaluacion.findAll({
        include: [
            {
                model: TipoProblemaFilosanitarios,
                as: 'tipoProblema',
                attributes: ['id', 'nombre']
            },
            {
                model: Productos,
                as: 'productosRecomendados',
                attributes: ['id', 'nombre', 'descripcion'],
                through: { attributes: ['dosis'] }
            },
            {
                model: EvaluacionCampo,
                as: 'evaluacionesCampo',
                attributes: ['id', 'fechaEvaluacion', 'observaciones'],
                through: { attributes: [] }
            }
        ]
    });
    return res.json(results);
});

const create = catchError(async(req, res) => {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔵 BACKEND - CREAR PROBLEMA FITOSANITARIO');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📦 Body recibido:', JSON.stringify(req.body, null, 2));

    const { productosRecomendados, evaluacionesCampo, ...problemaData } = req.body;

    // Normalizar severidad a minúsculas
    if (problemaData.severidad) {
        problemaData.severidad = problemaData.severidad.toLowerCase();
    }

    console.log('\n✅ CAMPOS EXTRAÍDOS:');
    console.log('  - tipoProblemaId:', problemaData.tipoProblemaId);
    console.log('  - nombre:', problemaData.nombre);
    console.log('  - severidad:', problemaData.severidad);
    console.log('  - nivelIncidencia:', problemaData.nivelIncidencia);
    console.log('  - productosRecomendados:', productosRecomendados?.length || 0);

    if (productosRecomendados && productosRecomendados.length > 0) {
        console.log('\n📦 DETALLE DE PRODUCTOS RECIBIDOS:');
        productosRecomendados.forEach((prod, idx) => {
            if (typeof prod === 'object' && prod.productoId) {
                console.log(`   ${idx + 1}. Producto ID: ${prod.productoId}`);
                console.log(`      - Dosis: "${prod.dosis || 'SIN DOSIS'}"`);
            } else {
                console.log(`   ${idx + 1}. Producto ID: ${prod} (formato antiguo sin dosis)`);
            }
        });
    }

    console.log('\n💾 Guardando problema en BD...');
    const result = await ProblemasFitosanitariasEvaluacion.create(problemaData);
    console.log('✅ Problema creado con ID:', result.id);

    // Asociar productos CON DOSIS si se proporcionan
    if (productosRecomendados && productosRecomendados.length > 0) {
        console.log('\n🔗 Asociando productos al problema...');
        try {
            // Si es array de objetos {productoId, dosis}, usar formato con through
            if (typeof productosRecomendados[0] === 'object' && productosRecomendados[0].productoId) {
                console.log('📋 Productos a asociar con dosis:');
                productosRecomendados.forEach((p, idx) => {
                    console.log(`   ${idx + 1}. ID: ${p.productoId}, Dosis: "${p.dosis}"`);
                });

                console.log('⏳ Ejecutando setProductosRecomendados...');

                // Asociar cada producto individualmente con su dosis
                for (const prod of productosRecomendados) {
                    await result.addProductosRecomendado(prod.productoId, {
                        through: { dosis: prod.dosis || '' }
                    });
                }

                console.log('✅ Productos con dosis asociados exitosamente');
            } else {
                // Si es array de IDs (compatibilidad con código antiguo)
                console.log('⚠️  Formato antiguo detectado (solo IDs, sin dosis)');
                await result.setProductosRecomendados(productosRecomendados);
                console.log('✅ Productos asociados (sin dosis):', productosRecomendados.length);
            }
        } catch (error) {
            console.error('❌ ERROR al asociar productos:', error.message);
            console.error('📝 Detalle del error:', error);
            console.error('🔍 Stack:', error.stack);
            throw error;
        }
    }

    // Asociar evaluaciones de campo si se proporcionan
    if (evaluacionesCampo && evaluacionesCampo.length > 0) {
        await result.setEvaluacionesCampo(evaluacionesCampo);
        console.log('✅ Evaluaciones de campo asociadas:', evaluacionesCampo.length);
    }

    // Devolver el resultado con las relaciones incluidas
    console.log('\n🔍 Obteniendo resultado final con relaciones...');
    let finalResult;
    try {
        finalResult = await ProblemasFitosanitariasEvaluacion.findByPk(result.id, {
            include: [
                {
                    model: TipoProblemaFilosanitarios,
                    as: 'tipoProblema',
                    attributes: ['id', 'nombre']
                },
                {
                    model: Productos,
                    as: 'productosRecomendados',
                    attributes: ['id', 'nombre', 'descripcion'],
                    through: { attributes: ['dosis'] }
                },
                {
                    model: EvaluacionCampo,
                    as: 'evaluacionesCampo',
                    attributes: ['id', 'fechaEvaluacion', 'observaciones'],
                    through: { attributes: [] }
                }
            ]
        });
        console.log('✅ Resultado obtenido correctamente');
    } catch (error) {
        console.error('❌ ERROR en findByPk:', error.message);
        console.error('Stack:', error.stack);
        throw error;
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ PROBLEMA CREADO Y ASOCIADO EXITOSAMENTE');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('ID del problema:', finalResult.id);
    console.log('Nombre:', finalResult.nombre);
    console.log('Productos asociados:', finalResult.productosRecomendados?.length || 0);

    if (finalResult.productosRecomendados && finalResult.productosRecomendados.length > 0) {
        console.log('\n📦 VERIFICACIÓN FINAL - Productos con dosis guardados:');
        finalResult.productosRecomendados.forEach((prod, idx) => {
            console.log(`   ${idx + 1}. ${prod.nombre}`);
            console.log(`      - ID: ${prod.id}`);
            console.log(`      - Dosis guardada: "${prod.ProblemaProducto?.dosis || 'SIN DOSIS'}"`);
        });
    }
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Auto-generar recomendaciones fitosanitarias si hay evaluaciones asociadas
    if (evaluacionesCampo && evaluacionesCampo.length > 0) {
        try {
            for (const evalId of evaluacionesCampo) {
                await generarRecomendacionesFitosanitario(finalResult, evalId);
            }
        } catch (err) {
            console.error('Error al generar recomendaciones fitosanitarias:', err.message);
        }
    }

    return res.status(201).json(finalResult);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await ProblemasFitosanitariasEvaluacion.findByPk(id, {
        include: [
            {
                model: TipoProblemaFilosanitarios,
                as: 'tipoProblema',
                attributes: ['id', 'nombre']
            },
            {
                model: Productos,
                as: 'productosRecomendados',
                attributes: ['id', 'nombre', 'descripcion'],
                through: { attributes: ['dosis'] }
            },
            {
                model: EvaluacionCampo,
                as: 'evaluacionesCampo',
                attributes: ['id', 'fechaEvaluacion', 'observaciones'],
                through: { attributes: [] }
            }
        ]
    });
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await ProblemasFitosanitariasEvaluacion.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const updateData = { ...req.body };
    if (updateData.severidad) {
        updateData.severidad = updateData.severidad.toLowerCase();
    }
    const result = await ProblemasFitosanitariasEvaluacion.update(
        updateData,
        { where: {id}, returning: true }
    );
    if(result[0] === 0) return res.sendStatus(404);
    return res.json(result[1][0]);
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update
}