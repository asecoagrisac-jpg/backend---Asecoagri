const catchError = require('../utils/catchError');
const Cliente = require('../models/Cliente');
const Parcela = require('../models/Parcela');
const { Op } = require('sequelize');

const getAll = catchError(async(req, res) => {
    console.log('=== OBTENIENDO CLIENTES ===');
    const { id: userId, rol, zonasIds } = req.user;

    let results;

    // Administrador ve todos los clientes
    if (rol === 'administrador') {
        results = await Cliente.findAll();
        console.log(`✅ [ADMIN] Total clientes: ${results.length}`);
    } else {
        // Supervisor y promotor ven:
        //   1) Clientes con parcelas en sus zonas asignadas, y
        //   2) Clientes que ellos mismos registraron (userId), aunque todavía no
        //      tengan ninguna parcela. Esto incluye prospectos y clientes recién
        //      creados pendientes de asignarles su primera parcela.
        //
        // Sin la condición (2) un cliente recién creado por el promotor desaparecía
        // de la lista y del selector de "Nueva Parcela" (no tenía parcela aún),
        // impidiéndole crear la parcela: círculo vicioso.
        const orConditions = [{ userId }];

        if (zonasIds && zonasIds.length > 0) {
            // Obtener IDs de clientes que tienen parcelas en las zonas del usuario
            const parcelasEnZonas = await Parcela.findAll({
                where: { zonaId: zonasIds },
                attributes: ['clienteId'],
                group: ['clienteId']
            });

            const clienteIds = parcelasEnZonas
                .map(p => p.clienteId)
                .filter(id => id !== null);

            if (clienteIds.length > 0) {
                orConditions.push({ id: clienteIds });
            }
        }

        results = await Cliente.findAll({
            where: { [Op.or]: orConditions }
        });
        console.log(`✅ [${rol.toUpperCase()}] Clientes visibles (zonas ${JSON.stringify(zonasIds)} + propios userId=${userId}): ${results.length}`);
    }

    return res.json(results);
});

// Helper: Convertir strings vacíos a null para campos opcionales con unique constraint
const sanitizeEmptyStrings = (data) => {
    const camposOpcionales = ['email', 'telefono', 'direccion', 'region', 'provincia', 'distrito', 'centro_poblado', 'dni'];
    camposOpcionales.forEach(campo => {
        if (data[campo] !== undefined && (data[campo] === '' || (typeof data[campo] === 'string' && data[campo].trim() === ''))) {
            data[campo] = null;
        }
    });
    return data;
};

const create = catchError(async(req, res) => {
    let data = req.body;

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🆕 CREAR NUEVO CLIENTE');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📥 Datos recibidos del frontend:');
    console.log(JSON.stringify(data, null, 2));

    // Sanitizar strings vacíos a null para evitar errores de unicidad
    data = sanitizeEmptyStrings(data);
    console.log('📥 Datos sanitizados (strings vacíos → null):');
    console.log(JSON.stringify(data, null, 2));
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Determinar si es prospecto
    const esProspecto = data.esProspecto || data.estado === 'prospecto';

    console.log(`🔍 Tipo de cliente detectado: ${esProspecto ? '🟡 PROSPECTO' : '🟢 REGULAR'}`);

    if (esProspecto) {
        // ===== CASO: PROSPECTO =====
        console.log('\n📋 Procesando como PROSPECTO:');
        console.log('   - Estado: prospecto');
        console.log('   - tipoCliente: null (no requerido)');
        console.log('   - tipoDocumento: null (no requerido)');
        console.log('   - numeroDocumento: null (no requerido)');
        console.log('   - nombre: opcional');

        data.estado = 'prospecto';
        data.tipoCliente = null;
        data.tipoDocumento = null;
        data.numeroDocumento = null;
        data.dni = null; // Campo viejo deprecated

        console.log('✅ Datos preparados para prospecto');

    } else {
        // ===== CASO: CLIENTE REGULAR (Productor o Empresa) =====
        console.log('\n📋 Procesando como CLIENTE REGULAR:');

        data.estado = 'regular';

        // 1. Validar tipoCliente
        console.log(`   1️⃣ Validando tipoCliente: ${data.tipoCliente || '❌ NO PROPORCIONADO'}`);
        if (!data.tipoCliente) {
            console.log('❌ ERROR: tipoCliente es obligatorio para clientes regulares');
            return res.status(400).json({
                message: 'El tipo de cliente es obligatorio'
            });
        }

        // 2. Setear tipoDocumento automáticamente según tipoCliente
        if (data.tipoCliente === 'productor') {
            data.tipoDocumento = 'DNI';
            console.log('   2️⃣ Tipo Cliente: PRODUCTOR → tipoDocumento seteado a: DNI');
        } else if (data.tipoCliente === 'empresa') {
            data.tipoDocumento = 'RUC';
            console.log('   2️⃣ Tipo Cliente: EMPRESA → tipoDocumento seteado a: RUC');
        } else {
            console.log(`❌ ERROR: tipoCliente inválido: ${data.tipoCliente}`);
            return res.status(400).json({
                message: 'Tipo de cliente inválido. Debe ser "productor" o "empresa"'
            });
        }

        // 3. Validar numeroDocumento
        console.log(`   3️⃣ Validando numeroDocumento: ${data.numeroDocumento || '❌ NO PROPORCIONADO'}`);
        if (!data.numeroDocumento || data.numeroDocumento.trim() === '') {
            console.log('❌ ERROR: numeroDocumento es obligatorio');
            return res.status(400).json({
                message: `El número de ${data.tipoDocumento} es obligatorio`
            });
        }

        // 4. Validar formato según tipo
        if (data.tipoDocumento === 'DNI') {
            console.log(`   4️⃣ Validando formato DNI (debe ser 8 dígitos): ${data.numeroDocumento}`);
            if (!/^\d{8}$/.test(data.numeroDocumento)) {
                console.log(`❌ ERROR: DNI inválido. Recibido: "${data.numeroDocumento}"`);
                return res.status(400).json({
                    message: 'El DNI debe tener exactamente 8 dígitos numéricos'
                });
            }
            console.log('   ✅ DNI válido');

        } else if (data.tipoDocumento === 'RUC') {
            console.log(`   4️⃣ Validando formato RUC (debe ser 11 dígitos): ${data.numeroDocumento}`);
            if (!/^\d{11}$/.test(data.numeroDocumento)) {
                console.log(`❌ ERROR: RUC inválido. Recibido: "${data.numeroDocumento}"`);
                return res.status(400).json({
                    message: 'El RUC debe tener exactamente 11 dígitos numéricos'
                });
            }
            console.log('   ✅ RUC válido');
        }

        // 5. Validar nombre obligatorio
        console.log(`   5️⃣ Validando nombre: "${data.nombre || '❌ NO PROPORCIONADO'}"`);
        if (!data.nombre || data.nombre.trim() === '') {
            console.log('❌ ERROR: nombre es obligatorio para clientes regulares');
            return res.status(400).json({
                message: data.tipoDocumento === 'DNI'
                    ? 'El nombre completo es obligatorio'
                    : 'La razón social es obligatoria'
            });
        }
        console.log('   ✅ Nombre válido');

        // Limpiar campo dni viejo (deprecated)
        data.dni = null;

        console.log('\n✅ Todas las validaciones pasadas para cliente regular');
    }

    // Preparar datos finales
    console.log('\n📦 Datos finales a guardar en BD:');
    console.log('   - nombre:', data.nombre || 'null');
    console.log('   - tipoCliente:', data.tipoCliente || 'null');
    console.log('   - tipoDocumento:', data.tipoDocumento || 'null');
    console.log('   - numeroDocumento:', data.numeroDocumento || 'null');
    console.log('   - estado:', data.estado);
    console.log('   - telefono:', data.telefono || 'null');
    console.log('   - email:', data.email || 'null');
    console.log('   - dni (deprecated):', data.dni || 'null');

    try {
        console.log('\n💾 Guardando en base de datos...');
        const result = await Cliente.create(data);

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ CLIENTE CREADO EXITOSAMENTE');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('ID:', result.id);
        console.log('Nombre:', result.nombre);
        console.log('Tipo Cliente:', result.tipoCliente);
        console.log('Tipo Documento:', result.tipoDocumento);
        console.log('Número Documento:', result.numeroDocumento);
        console.log('Estado:', result.estado);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        return res.status(201).json(result);

    } catch (error) {
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('❌ ERROR AL GUARDAR EN BASE DE DATOS');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('Mensaje:', error.message);
        console.log('Nombre del error:', error.name);

        if (error.errors) {
            console.log('Errores de validación:');
            error.errors.forEach((err, index) => {
                console.log(`  ${index + 1}. Campo: ${err.path}`);
                console.log(`     Tipo: ${err.type}`);
                console.log(`     Mensaje: ${err.message}`);
            });
        }

        if (error.parent) {
            console.log('Error de base de datos:');
            console.log('  Código:', error.parent.code);
            console.log('  Detalle:', error.parent.detail);
        }

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        throw error;
    }
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    const result = await Cliente.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    console.log(`🗑️  Eliminando cliente ID: ${id}`);
    await Cliente.destroy({ where: {id} });
    console.log(`✅ Cliente ${id} eliminado`);
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    let data = req.body;

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✏️  ACTUALIZAR CLIENTE');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('ID:', id);
    console.log('📥 Datos recibidos:');
    console.log(JSON.stringify(data, null, 2));

    // Sanitizar strings vacíos a null para evitar errores de unicidad
    data = sanitizeEmptyStrings(data);
    console.log('📥 Datos sanitizados (strings vacíos → null):');
    console.log(JSON.stringify(data, null, 2));
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Determinar si es prospecto
    const esProspecto = data.esProspecto || data.estado === 'prospecto';

    console.log(`🔍 Tipo de cliente: ${esProspecto ? '🟡 PROSPECTO' : '🟢 REGULAR'}`);

    if (esProspecto) {
        // ===== CASO: PROSPECTO =====
        console.log('\n📋 Actualizando como PROSPECTO');

        data.estado = 'prospecto';
        // IMPORTANTE: NO borrar los campos de documento para poder recuperarlos después
        // Se preservan: tipoCliente, tipoDocumento, numeroDocumento, dni
        console.log('✅ Estado cambiado a prospecto (datos de documento preservados)');

    } else {
        // ===== CASO: CLIENTE NO PROSPECTO =====
        console.log('\n📋 Actualizando como CLIENTE NO PROSPECTO');

        // Mantener el estado enviado si es válido, sino usar 'regular' por defecto
        const estadosValidos = ['regular', 'no_grato', 'inactivo'];
        if (!data.estado || !estadosValidos.includes(data.estado)) {
            data.estado = 'regular';
        }
        console.log(`   → Estado: ${data.estado}`);

        // Validaciones (mismas que en create)
        if (!data.tipoCliente) {
            console.log('❌ ERROR: tipoCliente obligatorio');
            return res.status(400).json({
                message: 'El tipo de cliente es obligatorio'
            });
        }

        // Setear tipoDocumento automáticamente
        if (data.tipoCliente === 'productor') {
            data.tipoDocumento = 'DNI';
            console.log('   → tipoDocumento: DNI (automático)');
        } else if (data.tipoCliente === 'empresa') {
            data.tipoDocumento = 'RUC';
            console.log('   → tipoDocumento: RUC (automático)');
        }

        // Validar numeroDocumento
        if (!data.numeroDocumento || data.numeroDocumento.trim() === '') {
            console.log('❌ ERROR: numeroDocumento obligatorio');
            return res.status(400).json({
                message: `El número de ${data.tipoDocumento} es obligatorio`
            });
        }

        // Validar formato
        if (data.tipoDocumento === 'DNI' && !/^\d{8}$/.test(data.numeroDocumento)) {
            console.log('❌ ERROR: DNI inválido');
            return res.status(400).json({
                message: 'El DNI debe tener exactamente 8 dígitos numéricos'
            });
        }

        if (data.tipoDocumento === 'RUC' && !/^\d{11}$/.test(data.numeroDocumento)) {
            console.log('❌ ERROR: RUC inválido');
            return res.status(400).json({
                message: 'El RUC debe tener exactamente 11 dígitos numéricos'
            });
        }

        // Validar nombre
        if (!data.nombre || data.nombre.trim() === '') {
            console.log('❌ ERROR: nombre obligatorio');
            return res.status(400).json({
                message: data.tipoDocumento === 'DNI'
                    ? 'El nombre completo es obligatorio'
                    : 'La razón social es obligatoria'
            });
        }

        data.dni = null;

        console.log('✅ Todas las validaciones pasadas');
    }

    try {
        console.log('\n💾 Actualizando en base de datos...');
        const result = await Cliente.update(
            data,
            { where: {id}, returning: true }
        );

        if(result[0] === 0) {
            console.log('❌ Cliente no encontrado');
            return res.sendStatus(404);
        }

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ CLIENTE ACTUALIZADO EXITOSAMENTE');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // Obtener cliente actualizado para retornar datos completos
        const clienteActualizado = await Cliente.findByPk(id);

        return res.json(clienteActualizado);

    } catch (error) {
        console.log('\n❌ ERROR AL ACTUALIZAR:', error.message);
        if (error.errors) {
            error.errors.forEach(err => {
                console.log(`  - ${err.path}: ${err.message}`);
            });
        }
        console.log('');
        throw error;
    }
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update
}
