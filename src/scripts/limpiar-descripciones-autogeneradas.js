// ===========================================================================
//  Script ONE-SHOT: limpia descripciones autogeneradas en parámetros y grupos.
//
//  Antes de este parche, el frontend guardaba descripciones tipo
//  "Parámetro {nombre}" y "Grupo de parámetros: {nombre}" cuando el usuario
//  no ingresaba una descripción manual. Esto generaba duplicidad visual.
//
//  Este script normaliza esos registros a NULL para que la UI muestre
//  únicamente descripciones reales escritas por el usuario.
//
//  Uso (una sola vez, luego se puede eliminar el archivo):
//      node src/scripts/limpiar-descripciones-autogeneradas.js
// ===========================================================================

const sequelize = require('../utils/connection');
require('../models/Index');
const ParametroSuelo = require('../models/ParametroSuelo');
const GrupoParametrosSuelo = require('../models/GrupoParametrosSuelo');

const limpiar = async () => {
    try {
        console.log('🔄 Limpiando descripciones autogeneradas...');

        const [paramsActualizados] = await sequelize.query(`
            UPDATE "parametroSuelos"
            SET descripcion = NULL
            WHERE descripcion = 'Parámetro ' || nombre
               OR descripcion = ''
        `);
        console.log(`✅ Parámetros actualizados: ${paramsActualizados.rowCount ?? '(driver no devolvió contador)'}`);

        const [gruposActualizados] = await sequelize.query(`
            UPDATE "grupoParametrosSuelos"
            SET descripcion = NULL
            WHERE descripcion = 'Grupo de parámetros: ' || nombre
               OR descripcion = ''
        `);
        console.log(`✅ Grupos actualizados: ${gruposActualizados.rowCount ?? '(driver no devolvió contador)'}`);

        console.log('🎉 Limpieza completada. Podés borrar este archivo.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error al limpiar descripciones:', error);
        process.exit(1);
    }
};

limpiar();
