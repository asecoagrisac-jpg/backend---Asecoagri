require('dotenv').config();
const sequelize = require('./src/utils/connection');

// Importar todos los modelos y sus relaciones
require('./src/models/Index');

// Función para generar SQL de creación de columna
function generateAddColumnSQL(tableName, fieldName, fieldDef) {
  try {
    // Obtener el tipo de dato
    const typeKey = fieldDef.type.key || fieldDef.type.constructor.key;

    // Manejar ENUMs
    if (typeKey === 'ENUM') {
      const enumName = `enum_${tableName}_${fieldName}`;
      const values = fieldDef.type.values.map(v => `'${v}'`).join(', ');
      const defaultValue = fieldDef.defaultValue ? `DEFAULT '${fieldDef.defaultValue}'` : '';
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';

      return `
        DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '${enumName}') THEN
            CREATE TYPE "${enumName}" AS ENUM (${values});
          END IF;
        END $$;

        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" "${enumName}" ${defaultValue} ${nullable};
      `;
    }

    // Manejar STRING
    if (typeKey === 'STRING' || typeKey === 'VARCHAR') {
      const length = fieldDef.type._length || 255;
      const defaultValue = fieldDef.defaultValue ? `DEFAULT '${fieldDef.defaultValue}'` : '';
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';
      const unique = fieldDef.unique ? 'UNIQUE' : '';

      return `
        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" VARCHAR(${length}) ${defaultValue} ${nullable} ${unique};
      `;
    }

    // Manejar INTEGER
    if (typeKey === 'INTEGER') {
      const defaultValue = fieldDef.defaultValue ? `DEFAULT ${fieldDef.defaultValue}` : '';
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';
      const unique = fieldDef.unique ? 'UNIQUE' : '';

      return `
        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" INTEGER ${defaultValue} ${nullable} ${unique};
      `;
    }

    // Manejar FLOAT/DECIMAL
    if (typeKey === 'FLOAT' || typeKey === 'DECIMAL' || typeKey === 'REAL') {
      const defaultValue = fieldDef.defaultValue ? `DEFAULT ${fieldDef.defaultValue}` : '';
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';

      return `
        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" FLOAT ${defaultValue} ${nullable};
      `;
    }

    // Manejar BOOLEAN
    if (typeKey === 'BOOLEAN') {
      const defaultValue = fieldDef.defaultValue !== undefined ? `DEFAULT ${fieldDef.defaultValue}` : '';
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';

      return `
        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" BOOLEAN ${defaultValue} ${nullable};
      `;
    }

    // Manejar DATE/DATEONLY
    if (typeKey === 'DATE' || typeKey === 'DATEONLY') {
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';
      const type = typeKey === 'DATEONLY' ? 'DATE' : 'TIMESTAMP WITH TIME ZONE';

      return `
        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" ${type} ${nullable};
      `;
    }

    // Manejar TEXT
    if (typeKey === 'TEXT') {
      const nullable = fieldDef.allowNull === false ? 'NOT NULL' : '';

      return `
        ALTER TABLE "${tableName}"
        ADD COLUMN "${fieldName}" TEXT ${nullable};
      `;
    }

    // Si no reconocemos el tipo, mostrar advertencia
    console.warn(`⚠️  Tipo no reconocido para ${fieldName}: ${typeKey}`);
    return null;

  } catch (error) {
    console.error(`❌ Error generando SQL para ${fieldName}:`, error.message);
    return null;
  }
}

async function pushModels() {
  try {
    console.log('🔄 Iniciando sincronización automática de modelos...\n');

    // Autenticar conexión
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida correctamente.\n');

    // Obtener todos los modelos
    const models = sequelize.models;
    let totalColumnsAdded = 0;
    let totalColumnsModified = 0;
    let totalModelsProcessed = 0;

    // Procesar cada modelo
    for (const [modelName, model] of Object.entries(models)) {
      const tableName = model.tableName;

      // Saltar tablas intermedias de relaciones muchos a muchos
      if (tableName.includes('_') && tableName !== 'centro_poblado') {
        continue;
      }

      console.log(`📦 Procesando modelo: ${modelName} (tabla: ${tableName})`);
      totalModelsProcessed++;

      try {
        // Obtener columnas actuales de la base de datos con más detalles
        const [columnsInDB] = await sequelize.query(`
          SELECT
            column_name,
            data_type,
            udt_name,
            is_nullable,
            column_default
          FROM information_schema.columns
          WHERE table_name = '${tableName}';
        `);

        const existingColumns = columnsInDB.map(col => col.column_name);
        const columnDetailsMap = {};
        columnsInDB.forEach(col => {
          columnDetailsMap[col.column_name] = {
            isNullable: col.is_nullable === 'YES',
            dataType: col.data_type,
            udtName: col.udt_name,
            columnDefault: col.column_default
          };
        });

        // Obtener atributos del modelo
        const attributes = model.rawAttributes;

        let columnsAddedForModel = 0;
        let columnsModifiedForModel = 0;

        // Revisar cada campo del modelo
        for (const [fieldName, fieldDef] of Object.entries(attributes)) {
          // Saltar campos especiales de Sequelize
          if (fieldName === 'id' && fieldDef.autoIncrement) {
            continue;
          }

          // Si la columna NO existe en la BD
          if (!existingColumns.includes(fieldName)) {
            console.log(`  ➕ Columna faltante detectada: ${fieldName}`);

            // Generar SQL para agregar columna
            const sql = generateAddColumnSQL(tableName, fieldName, fieldDef);

            if (sql) {
              try {
                await sequelize.query(sql);
                console.log(`  ✅ Columna "${fieldName}" agregada exitosamente`);
                columnsAddedForModel++;
                totalColumnsAdded++;
              } catch (error) {
                console.error(`  ❌ Error al agregar columna "${fieldName}":`, error.message);
              }
            }
          } else {
            // La columna YA existe - verificar si necesita modificaciones
            const dbColumn = columnDetailsMap[fieldName];
            const modelAllowsNull = fieldDef.allowNull !== false; // Por defecto true si no se especifica
            const dbAllowsNull = dbColumn.isNullable;

            // Detectar cambios en NULL/NOT NULL
            if (modelAllowsNull !== dbAllowsNull) {
              console.log(`  🔧 Modificación detectada en "${fieldName}":`);
              console.log(`     - En BD: ${dbAllowsNull ? 'NULL' : 'NOT NULL'}`);
              console.log(`     - En Modelo: ${modelAllowsNull ? 'NULL' : 'NOT NULL'}`);

              try {
                if (modelAllowsNull) {
                  // Cambiar a NULL
                  await sequelize.query(`ALTER TABLE "${tableName}" ALTER COLUMN "${fieldName}" DROP NOT NULL;`);
                  console.log(`  ✅ Columna "${fieldName}" modificada: ahora permite NULL`);
                } else {
                  // Cambiar a NOT NULL
                  await sequelize.query(`ALTER TABLE "${tableName}" ALTER COLUMN "${fieldName}" SET NOT NULL;`);
                  console.log(`  ✅ Columna "${fieldName}" modificada: ahora es NOT NULL`);
                }
                columnsModifiedForModel++;
                totalColumnsModified++;
              } catch (error) {
                console.error(`  ❌ Error al modificar columna "${fieldName}":`, error.message);
              }
            }
          }
        }

        if (columnsAddedForModel === 0 && columnsModifiedForModel === 0) {
          console.log(`  ✅ Todas las columnas están sincronizadas`);
        }

        console.log(''); // Línea en blanco para separar modelos

      } catch (error) {
        console.error(`❌ Error procesando modelo ${modelName}:`, error.message);
      }
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Sincronización completada exitosamente!');
    console.log(`📊 ${totalModelsProcessed} modelos procesados`);
    console.log(`📊 ${totalColumnsAdded} columnas nuevas agregadas`);
    console.log(`📊 ${totalColumnsModified} columnas modificadas`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n💡 Nota: Este script AGREGA columnas nuevas y MODIFICA restricciones NULL/NOT NULL.');
    console.log('   No elimina columnas por seguridad.\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error fatal al sincronizar modelos:', error.message);
    console.error('Detalles:', error);
    process.exit(1);
  }
}

pushModels();
