const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

if (!process.env.TOKEN_SECRET) {
    console.error('❌ ERROR: TOKEN_SECRET environment variable is required');
    process.exit(1);
}

const verifyJWT = async (req, res, next) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader?.startsWith('Bearer ')) return res.sendStatus(401);
    const token = authHeader.split(' ')[1];

    jwt.verify(
        token,
        process.env.TOKEN_SECRET,
        async (err, decoded) => {
            if (err) return res.sendStatus(403);

            try {
                // Obtener usuario actualizado de la BD para tener zonasIds actualizadas
                const user = await User.findByPk(decoded.user.id, {
                    attributes: ['id', 'email', 'rol', 'zonasIds', 'activo', 'nombre']
                });

                if (!user || !user.activo) {
                    console.log('❌ [verifyJWT] Usuario no autorizado o inactivo:', decoded.user.id);
                    return res.status(403).json({ message: 'Usuario no autorizado o inactivo' });
                }

                console.log('\n🔐 [verifyJWT] Usuario autenticado:');
                console.log('   ID:', user.id);
                console.log('   Nombre:', user.nombre);
                console.log('   Rol:', user.rol);
                console.log('   zonasIds (desde BD):', JSON.stringify(user.zonasIds));
                console.log('   Tipo zonasIds:', typeof user.zonasIds, Array.isArray(user.zonasIds) ? '(array)' : '');

                req.user = {
                    id: user.id,
                    email: user.email,
                    rol: user.rol,
                    zonasIds: user.zonasIds || []
                };
                next();
            } catch (dbError) {
                console.error('❌ Error al verificar usuario en BD:', dbError);
                return res.sendStatus(500);
            }
        }
    );
}

module.exports = verifyJWT;