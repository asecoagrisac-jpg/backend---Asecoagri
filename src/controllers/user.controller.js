const catchError = require('../utils/catchError');
const User = require('../models/User');
const Zona = require('../models/Zona');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const getAll = catchError(async(req, res) => {
    // NOTA: Ya no incluimos la relación 'zona' porque ahora usamos zonasIds (array)
    const results = await User.findAll({
        order: [['nombre', 'ASC']]
    });

    return res.json(results);
});

const create = catchError(async (req, res) => {
    const data = req.body;

    console.log('\n📝 ========== CREANDO NUEVO USUARIO ==========');
    console.log('📥 Datos recibidos:', {
        nombre: data.nombre,
        email: data.email,
        rol: data.rol,
        zonasIds: data.zonasIds,
        activo: data.activo,
        passwordRecibida: data.password ? '✅ Sí (longitud: ' + data.password.length + ')' : '❌ No'
    });

    // Hash password before creating user
    if (data.password) {
        data.passwordPlano = data.password; // Guardar contraseña en texto plano
        console.log('🔐 Procesando contraseña:');
        console.log('   - passwordPlano (texto plano):', data.passwordPlano);

        data.password = await bcrypt.hash(data.password, 10); // Hashear para seguridad
        console.log('   - password (hasheada):', data.password.substring(0, 30) + '...');
    }

    // Caso 1: es un array con al menos 1 objeto
    if (Array.isArray(data)) {
        if (data.length === 0) {
            console.log('❌ Error: Array vacío');
            return res.status(400).json({ message: 'El array está vacío' });
        }
        console.log('📦 Creación masiva de', data.length, 'usuarios');
        // Hash passwords for bulk create
        for (let user of data) {
            if (user.password) {
                user.passwordPlano = user.password; // Guardar contraseña en texto plano
                user.password = await bcrypt.hash(user.password, 10); // Hashear para seguridad
            }
        }
        const results = await User.bulkCreate(data, { validate: true });
        console.log('✅ Usuarios creados exitosamente:', results.length);
        console.log('=========================================\n');
        return res.status(201).json(results);
    }

    // Caso 2: es un solo objeto (no array)
    const result = await User.create(data);
    console.log('✅ Usuario creado exitosamente:');
    console.log('   - ID:', result.id);
    console.log('   - Nombre:', result.nombre);
    console.log('   - Email:', result.email);
    console.log('   - Rol:', result.rol);
    console.log('   - passwordPlano guardada:', result.passwordPlano ? '✅ Sí' : '❌ No');
    console.log('   - password hasheada:', result.password ? '✅ Sí' : '❌ No');
    console.log('=========================================\n');
    return res.status(201).json(result);
});


const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    // NOTA: Ya no incluimos la relación 'zona' porque ahora usamos zonasIds (array)
    const result = await User.findByPk(id);
    if(!result) return res.sendStatus(404);
    return res.json(result);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;

    console.log('\n🗑️ ========== ELIMINANDO USUARIO ==========');
    console.log('🔍 Usuario ID:', id);

    // Buscar usuario antes de eliminar para mostrar info
    const user = await User.findByPk(id);

    if (!user) {
        console.log('❌ Usuario no encontrado con ID:', id);
        console.log('=========================================\n');
        return res.sendStatus(404);
    }

    console.log('👤 Usuario encontrado:');
    console.log('   - Nombre:', user.nombre);
    console.log('   - Email:', user.email);
    console.log('   - Rol:', user.rol);

    await User.destroy({ where: {id} });

    console.log('✅ Usuario eliminado exitosamente');
    console.log('=========================================\n');

    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    const data = req.body;

    console.log('\n✏️ ========== ACTUALIZANDO USUARIO ==========');
    console.log('🔍 Usuario ID:', id);
    console.log('📥 Datos a actualizar:', {
        nombre: data.nombre || 'sin cambios',
        email: data.email || 'sin cambios',
        rol: data.rol || 'sin cambios',
        zonasIds: data.zonasIds || 'sin cambios',
        activo: data.activo !== undefined ? data.activo : 'sin cambios',
        passwordNueva: data.password ? '✅ Sí (se actualizará)' : '❌ No'
    });

    // Si se está actualizando la contraseña, hashearla y guardar en texto plano
    if (data.password) {
        data.passwordPlano = data.password; // Guardar contraseña en texto plano
        console.log('🔐 Actualizando contraseña:');
        console.log('   - passwordPlano (texto plano):', data.passwordPlano);

        data.password = await bcrypt.hash(data.password, 10); // Hashear para seguridad
        console.log('   - password (hasheada):', data.password.substring(0, 30) + '...');
    }

    const result = await User.update(
        data,
        { where: {id}, returning: true }
    );

    if(result[0] === 0) {
        console.log('❌ Usuario no encontrado con ID:', id);
        console.log('=========================================\n');
        return res.sendStatus(404);
    }

    console.log('✅ Usuario actualizado exitosamente');
    console.log('   - ID:', result[1][0].id);
    console.log('   - Nombre:', result[1][0].nombre);
    console.log('   - Email:', result[1][0].email);
    console.log('=========================================\n');
    return res.json(result[1][0]);
});

const login = catchError(async(req, res) => {
    const { email, password } = req.body;

    console.log('\n🔐 ========== INTENTO DE LOGIN ==========');
    console.log('📧 Email:', email);
    console.log('🔑 Password recibida:', password ? '✅ Sí (longitud: ' + password.length + ')' : '❌ No');

    if (!email || !password) {
        console.log('❌ Error: Faltan credenciales');
        console.log('=========================================\n');
        return res.status(400).json({ message: 'Email y contraseña son requeridos' });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
        console.log('❌ Login fallido: Usuario no encontrado');
        console.log('=========================================\n');
        return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    console.log('👤 Usuario encontrado:', user.nombre, '(ID:', user.id + ')');
    console.log('🔍 Comparando contraseñas...');
    console.log('   - Password ingresada:', password);
    console.log('   - Password hasheada en DB:', user.password.substring(0, 30) + '...');

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
        console.log('❌ Login fallido: Contraseña incorrecta');
        console.log('=========================================\n');
        return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    console.log('✅ Contraseña válida');

    const token = jwt.sign(
        { user: { id: user.id, email: user.email, rol: user.rol, zonasIds: user.zonasIds || [] } },
        process.env.TOKEN_SECRET,
        { expiresIn: '1d' }
    );

    console.log('✅ Login exitoso');
    console.log('   - Usuario:', user.nombre);
    console.log('   - Rol:', user.rol);
    console.log('   - Token generado:', token.substring(0, 30) + '...');
    console.log('=========================================\n');

    return res.json({
        message: 'Login exitoso',
        user,
        token
    });
});

const logout = catchError(async(req, res) => {
    return res.json({ message: 'Logout exitoso' });
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    login,
    logout
}