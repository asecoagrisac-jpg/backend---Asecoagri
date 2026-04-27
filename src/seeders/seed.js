const sequelize = require('../utils/connection');
const bcrypt = require('bcrypt');

// Cargar todos los modelos y sus relaciones
require('../models/Index');
const User = require('../models/User');
const TipoVisita = require('../models/TipoVisita');

const seed = async () => {
  try {
    console.log('🔄 Sincronizando estructura de base de datos...');

    // Mantiene tablas existentes y sus datos; solo crea las que falten
    await sequelize.sync({ force: false });
    console.log('✅ Estructura sincronizada');

    // 1) Usuario administrador (único registro indispensable para iniciar sesión)
    const adminEmail = 'admin@agronomia.com';
    const adminExistente = await User.findOne({ where: { email: adminEmail } });

    if (!adminExistente) {
      await User.create({
        nombre: 'Administrador',
        email: adminEmail,
        password: await bcrypt.hash('admin123', 10),
        rol: 'administrador',
        activo: true
      });
      console.log(`✅ Usuario administrador creado: ${adminEmail}`);
    } else {
      console.log(`⚠️  Usuario administrador ya existe: ${adminEmail}`);
    }

    // 2) Tipos de visita con IDs fijos (1-5)
    // Estos IDs están referenciados de forma explícita en:
    //   - Frontend: components/calendar/NuevaVisitaModal.jsx, CalendarioVisitas.jsx
    //   - Backend:  controllers/programarVisita.controller.js
    // Si los IDs no coinciden, el módulo de visitas deja de funcionar.
    const tiposVisita = [
      { id: 1, nombre: 'Evaluación' },
      { id: 2, nombre: 'Seguimiento' },
      { id: 3, nombre: 'Fertilización' },
      { id: 4, nombre: 'Tratamiento' },
      { id: 5, nombre: 'Prospecto' }
    ];

    console.log('\n🔄 Verificando tipos de visita fijos...');
    for (const tipo of tiposVisita) {
      const [, creado] = await TipoVisita.findOrCreate({
        where: { id: tipo.id },
        defaults: tipo
      });
      console.log(creado
        ? `✅ Tipo de visita creado: ${tipo.id} - ${tipo.nombre}`
        : `⚠️  Tipo de visita ya existe: ${tipo.id} - ${tipo.nombre}`);
    }

    // Alinear la secuencia de IDs con el último valor insertado
    await sequelize.query(`SELECT setval('"tipoVisita_id_seq"', 5, true)`);
    console.log('✅ Secuencia de tipoVisita ajustada a 5');

    console.log('\n🎉 Seed mínimo de producción completado.');
    console.log('\n📧 Credenciales iniciales:');
    console.log('   Email:    admin@agronomia.com');
    console.log('   Password: admin123');
    console.log('\n💡 Toda la configuración restante (zonas, usuarios adicionales, clientes,');
    console.log('   parcelas, cultivos, productos, parámetros, etc.) se gestiona desde el');
    console.log('   panel de administración una vez iniciada la sesión.');
  } catch (error) {
    console.error('❌ Error al ejecutar seed:', error);
    throw error;
  }
};

// Reset opcional: borra y recrea todas las tablas antes de seedear
const reset = async () => {
  try {
    console.log('⚠️  Reseteando base de datos (force: true)...');
    await sequelize.sync({ force: true });
    console.log('✅ Base de datos reseteada');
    await seed();
  } catch (error) {
    console.error('❌ Error en reset:', error);
    process.exit(1);
  }
};

module.exports = { seed, reset };

// Ejecución directa: seed normal
if (require.main === module) {
  seed()
    .then(() => {
      console.log('\n✅ Proceso completado');
      process.exit(0);
    })
    .catch((err) => {
      console.error('\n❌ Error:', err);
      process.exit(1);
    });
}
