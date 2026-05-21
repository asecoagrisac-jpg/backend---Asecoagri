// Migración + back-fill del campo `requerido`.
//
// Aplica de forma idempotente:
//   1. Agrega la columna `requerido` a parametroArquitecturaPlanta (si falta).
//   2. Permite NULL en evaluacionParametros.valor (si todavía es NOT NULL).
//   3. Marca como requerido = true los registros existentes de ParametroSuelo
//      y ParametroArquitecturaPlanta que estuvieran en false.
//
// Uso:
//   node src/scripts/backfill-requerido-parametros.js
//
// En Railway:
//   - Ejecutar localmente apuntando DATABASE_URL al Postgres de Railway, o
//   - Usar Railway CLI: `railway run node src/scripts/backfill-requerido-parametros.js`
//
// Idempotente: ejecuciones sucesivas no rompen ni duplican nada.

const sequelize = require('../utils/connection');
const ParametroSuelo = require('../models/ParametroSuelo');
const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');
const EvaluacionParametros = require('../models/EvaluacionParametros');

const ensureColumn = async (queryInterface, model, columnName, definition) => {
  const tableName = model.getTableName();
  const description = await queryInterface.describeTable(tableName);
  if (description[columnName]) {
    console.log(`  > Columna ${columnName} ya existe en ${tableName}.`);
    return false;
  }
  await queryInterface.addColumn(tableName, columnName, definition);
  console.log(`  + Columna ${columnName} agregada a ${tableName}.`);
  return true;
};

const ensureColumnNullable = async (queryInterface, model, columnName, type) => {
  const tableName = model.getTableName();
  const description = await queryInterface.describeTable(tableName);
  const col = description[columnName];
  if (!col) {
    console.log(`  ! Columna ${columnName} no existe en ${tableName} (saltado).`);
    return false;
  }
  if (col.allowNull === true) {
    console.log(`  > Columna ${columnName} de ${tableName} ya admite NULL.`);
    return false;
  }
  await queryInterface.changeColumn(tableName, columnName, { type, allowNull: true });
  console.log(`  + Columna ${columnName} de ${tableName} ahora admite NULL.`);
  return true;
};

(async () => {
  const { DataTypes } = require('sequelize');
  try {
    await sequelize.authenticate();
    console.log('Conexion establecida.\n');

    const queryInterface = sequelize.getQueryInterface();

    console.log('[1/3] Schema: columna requerido en parametroArquitecturaPlanta');
    await ensureColumn(queryInterface, ParametroArquitecturaPlanta, 'requerido', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });

    console.log('\n[2/3] Schema: evaluacionParametros.valor admite NULL');
    await ensureColumnNullable(
      queryInterface,
      EvaluacionParametros,
      'valor',
      DataTypes.DECIMAL(10, 2),
    );

    console.log('\n[3/3] Back-fill: requerido = true para registros existentes');
    const [sueloCount] = await ParametroSuelo.update(
      { requerido: true },
      { where: { requerido: false } },
    );
    console.log(`  + ParametroSuelo: ${sueloCount} fila(s) marcadas como requeridas.`);

    const [arqCount] = await ParametroArquitecturaPlanta.update(
      { requerido: true },
      { where: { requerido: false } },
    );
    console.log(`  + ParametroArquitecturaPlanta: ${arqCount} fila(s) marcadas como requeridas.`);

    console.log('\nMigracion + back-fill terminados.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
