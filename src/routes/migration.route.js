/**
 * ===========================================================================
 *  🔧 RUTA TEMPORAL DE MIGRACIÓN
 * ===========================================================================
 *
 *  ⚠️ IMPORTANTE: Esta ruta es TEMPORAL y debe eliminarse después de usar.
 *
 *  Ejecutar la migración visitando:
 *  http://localhost:11001/api/migration/fix-parcelas-nullable
 *
 * ===========================================================================
 */

const express = require('express');
const router = express.Router();
const sequelize = require('../utils/connection');

// Ruta para hacer las coordenadas opcionales
router.get('/fix-parcelas-nullable', async (req, res) => {
    try {
        console.log('\n' + '='.repeat(60));
        console.log('🔧 MIGRACIÓN: Coordenadas opcionales en parcelas');
        console.log('='.repeat(60));

        // Verificar estado actual
        const [columnsBefore] = await sequelize.query(`
            SELECT column_name, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'parcelas'
            AND column_name IN ('latitud', 'longitud')
            ORDER BY column_name;
        `);

        console.log('Estado ANTES:');
        columnsBefore.forEach(col => {
            console.log(`   ${col.column_name}: ${col.is_nullable === 'YES' ? 'NULL permitido' : 'NOT NULL'}`);
        });

        // Ejecutar migraciones
        console.log('\n🔄 Ejecutando ALTER TABLE...');

        await sequelize.query('ALTER TABLE parcelas ALTER COLUMN latitud DROP NOT NULL;');
        console.log('   ✅ latitud: DROP NOT NULL ejecutado');

        await sequelize.query('ALTER TABLE parcelas ALTER COLUMN longitud DROP NOT NULL;');
        console.log('   ✅ longitud: DROP NOT NULL ejecutado');

        // Verificar estado después
        const [columnsAfter] = await sequelize.query(`
            SELECT column_name, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'parcelas'
            AND column_name IN ('latitud', 'longitud')
            ORDER BY column_name;
        `);

        console.log('\nEstado DESPUÉS:');
        columnsAfter.forEach(col => {
            console.log(`   ${col.column_name}: ${col.is_nullable === 'YES' ? '✅ NULL permitido' : '❌ NOT NULL'}`);
        });

        console.log('\n' + '='.repeat(60));
        console.log('✅ MIGRACIÓN COMPLETADA');
        console.log('='.repeat(60) + '\n');

        res.json({
            success: true,
            message: 'Migración completada. Las coordenadas ahora son opcionales.',
            before: columnsBefore,
            after: columnsAfter
        });

    } catch (error) {
        console.error('❌ Error en migración:', error.message);

        // Si el error es que ya está en NULL, es OK
        if (error.message.includes('does not exist') || error.message.includes('no existe')) {
            res.json({
                success: true,
                message: 'Las columnas ya permiten NULL. No se requiere migración.'
            });
        } else {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
});

// Ruta para verificar el estado actual
router.get('/check-parcelas', async (req, res) => {
    try {
        const [columns] = await sequelize.query(`
            SELECT column_name, is_nullable, data_type
            FROM information_schema.columns
            WHERE table_name = 'parcelas'
            AND column_name IN ('latitud', 'longitud')
            ORDER BY column_name;
        `);

        res.json({
            success: true,
            columns: columns.map(col => ({
                name: col.column_name,
                nullable: col.is_nullable === 'YES',
                type: col.data_type
            }))
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;
