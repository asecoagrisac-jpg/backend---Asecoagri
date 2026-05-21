const sequelize = require('../utils/connection');
const bcrypt = require('bcrypt');

require('../models/Index');
const User = require('../models/User');
const TipoVisita = require('../models/TipoVisita');

const clearAndSeed = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión establecida');

    console.log('\n🔄 Sincronizando estructura (sync force:false, no toca tablas existentes)...');
    await sequelize.sync({ force: false });
    console.log('✅ Estructura verificada');

    console.log('\n🧹 Vaciando todas las tablas del schema public (TRUNCATE CASCADE RESTART IDENTITY)...');

    const [tables] = await sequelize.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename NOT IN ('SequelizeMeta', 'spatial_ref_sys')
    `);

    if (tables.length === 0) {
      console.log('⚠️  No se encontraron tablas en el schema public');
    } else {
      const quotedNames = tables.map(t => `"${t.tablename}"`).join(', ');
      console.log(`   Tablas a vaciar (${tables.length}): ${tables.map(t => t.tablename).join(', ')}`);

      await sequelize.query(`TRUNCATE TABLE ${quotedNames} RESTART IDENTITY CASCADE;`);
      console.log('✅ Todas las tablas vaciadas y secuencias reiniciadas');
    }

    console.log('\n🔄 Insertando datos mínimos...');

    const adminEmail = 'admin@agronomia.com';
    await User.create({
      nombre: 'Administrador',
      email: adminEmail,
      password: await bcrypt.hash('admin123', 10),
      passwordPlano: 'admin123',
      rol: 'administrador',
      activo: true
    });
    console.log(`✅ Usuario administrador creado: ${adminEmail}`);

    const tiposVisita = [
      { id: 1, nombre: 'Evaluación' },
      { id: 2, nombre: 'Seguimiento' },
      { id: 3, nombre: 'Fertilización' },
      { id: 4, nombre: 'Tratamiento' },
      { id: 5, nombre: 'Prospecto' }
    ];

    for (const tipo of tiposVisita) {
      await TipoVisita.create(tipo);
      console.log(`✅ Tipo de visita creado: ${tipo.id} - ${tipo.nombre}`);
    }

    await sequelize.query(`SELECT setval('"tipoVisita_id_seq"', 5, true)`);
    console.log('✅ Secuencia tipoVisita ajustada a 5');

    console.log('\n🎉 BD vaciada y poblada con mínimos.');
    console.log('\n📧 Credenciales:');
    console.log('   Email:    admin@agronomia.com');
    console.log('   Password: admin123');
  } catch (error) {
    console.error('\n❌ Error:', error);
    throw error;
  }
};

if (require.main === module) {
  clearAndSeed()
    .then(() => {
      console.log('\n✅ Proceso completado');
      process.exit(0);
    })
    .catch(() => {
      process.exit(1);
    });
}

module.exports = { clearAndSeed };
