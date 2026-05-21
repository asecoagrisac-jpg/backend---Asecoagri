const sequelize = require('../utils/connection');

(async () => {
  try {
    const [tables] = await sequelize.query(`
      SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;
    `);

    console.log('\n📊 Conteo por tabla:');
    let totalRows = 0;
    for (const { tablename } of tables) {
      const [[{ count }]] = await sequelize.query(`SELECT COUNT(*)::int AS count FROM "${tablename}";`);
      totalRows += count;
      const flag = count > 0 ? '✓' : ' ';
      console.log(`  ${flag} ${tablename.padEnd(45)} ${count}`);
    }
    console.log(`\n   TOTAL filas: ${totalRows}`);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
