const catchError = require('../utils/catchError');
require('../models/Index'); // Carga asociaciones de Sequelize
const sequelize = require('../utils/connection');
const EvaluacionCampo = require('../models/EvaluacionCampo');
const Cliente = require('../models/Cliente');
const TipoEvaluacion = require('../models/TipoEvaluacion');
const Cultivos = require('../models/Cultivos');
const EtapasFisiologicasCultivos = require('../models/EtapasFisiologicasCultivos');
const ProblemasFitosanitariasEvaluacion = require('../models/ProblemasFitosanitariasEvaluacion');
const TipoProblemaFilosanitarios = require('../models/TipoProblemasFilosanitarios');
const Productos = require('../models/Productos');
const Parcela = require('../models/Parcela');
const HistorialEtapasEvaluacion = require('../models/HistorialEtapasEvaluacion');
const ParametrosHistorialEtapa = require('../models/ParametrosHistorialEtapa');
const User = require('../models/User');
const { generarRecomendacionesParametrosCriticos, regenerarPorTipo } = require('../services/recomendacionGenerator');
const ParametroSueloModel = require('../models/ParametroSuelo');
const ParametroArquitecturaPlantaModel = require('../models/ParametroArquitecturaPlanta');

const getAll = catchError(async(req, res) => {
    const { id: userId, rol, zonasIds } = req.user;

    console.log('\n📊 ========== EVALUACIONES - getAll ==========');
    console.log('👤 Usuario ID:', userId);
    console.log('🎭 Rol:', rol);
    console.log('🗺️  zonasIds del usuario:', JSON.stringify(zonasIds));
    console.log('📊 Tipo de zonasIds:', typeof zonasIds, Array.isArray(zonasIds) ? '(es array)' : '(NO es array)');

    // Construir condición de include para filtrar por zonas
    let parcelaInclude = {
        model: Parcela,
        as: 'parcela',
        attributes: ['id', 'nombre', 'extension', 'zonaId']
    };

    // Si no es administrador, filtrar por zonas
    if (rol !== 'administrador') {
        if (!zonasIds || zonasIds.length === 0) {
            console.log('⚠️  Usuario sin zonas asignadas - retornando array vacío');
            console.log('==============================================\n');
            return res.json([]);
        }
        parcelaInclude.where = { zonaId: zonasIds };
        parcelaInclude.required = true; // Solo evaluaciones con parcelas en las zonas
        console.log('🔍 Filtro de parcela:', JSON.stringify({ zonaId: zonasIds }));
    } else {
        console.log('👑 Administrador - sin filtro de zonas');
    }

    const results = await EvaluacionCampo.findAll({
        include: [
            {
                model: Cliente,
                attributes: ['id', 'nombre', 'email', 'telefono', 'userId']
            },
            parcelaInclude,
            {
                model: TipoEvaluacion,
                attributes: ['id', 'nombre']
            },
            {
                model: User,
                as: 'creador',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: User,
                as: 'aprobador',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: User,
                as: 'rechazador',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: User,
                as: 'usuarioCierre',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: Cultivos,
                attributes: ['id', 'nombre'],
                through: { attributes: [] }
            },
            {
                model: EtapasFisiologicasCultivos,
                attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias', 'esFinal'],
                through: { attributes: [] }
            },
            {
                model: require('../models/EvaluacionParametros'),
                as: 'parametrosEvaluacion',
                attributes: ['id', 'parametroId', 'valor', 'estado']
                // NO incluir 'parametro' - se enriquece manualmente después
            },
            {
                model: ProblemasFitosanitariasEvaluacion,
                as: 'problemasFitosanitarios',
                attributes: [
                    'id',
                    'tipoProblemaId',
                    'parametroFitosanitarioId',
                    'nombre',
                    'nombreCientifico',
                    'metodoDeteccion',
                    'umbralDeteccion',
                    'severidad',
                    'descripcion',
                    'nivelIncidencia',
                    'observaciones'
                ],
                through: { attributes: [] },
                include: [
                    {
                        model: TipoProblemaFilosanitarios,
                        as: 'tipoProblema',
                        attributes: ['id', 'nombre']
                    },
                    {
                        model: Productos,
                        as: 'productosRecomendados',
                        attributes: ['id', 'nombre', 'descripcion'],
                        through: { attributes: ['dosis'] }
                    }
                ]
            },
            {
                model: HistorialEtapasEvaluacion,
                as: 'historialEtapasRelacional',
                include: [
                    {
                        model: EtapasFisiologicasCultivos,
                        as: 'etapa',
                        attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias']
                    },
                    {
                        model: ParametrosHistorialEtapa,
                        as: 'parametros',
                        attributes: ['id', 'parametroId', 'valor', 'estado']
                        // NO incluir 'parametro' - es polimórfico (suelo O arquitectura), se enriquece después
                    }
                ]
            }
        ]
    });

    // Enriquecer parámetros de evaluación con información de suelo y arquitectura
    const ParametroSuelo = require('../models/ParametroSuelo');
    const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');

    const parametrosSuelo = await ParametroSuelo.findAll();
    const parametrosArquitectura = await ParametroArquitecturaPlanta.findAll();

    // Crear mapa combinado
    const parametrosMap = {};
    parametrosSuelo.forEach(p => {
        parametrosMap[p.id] = { ...p.toJSON(), tipo: 'suelo' };
    });
    parametrosArquitectura.forEach(p => {
        parametrosMap[p.id] = { ...p.toJSON(), tipo: 'arquitectura' };
    });

    // SOLUCIÓN: Cargar dosis de ProblemaProducto por separado (bug de Sequelize con through anidados)
    const [dosisData] = await sequelize.query(`
        SELECT "problemaEvaluacionId", "productoId", "dosis"
        FROM "ProblemaProducto"
        WHERE "dosis" IS NOT NULL
    `);

    // Crear mapa de dosis: "problemaId-productoId" -> dosis
    const dosisMap = {};
    dosisData.forEach(d => {
        dosisMap[`${d.problemaEvaluacionId}-${d.productoId}`] = d.dosis;
    });

    // Enriquecer cada evaluación
    const resultsEnriquecidos = results.map(evaluacion => {
        const evaluacionJSON = evaluacion.toJSON();

        // Enriquecer parámetros de evaluación
        if (evaluacionJSON.parametrosEvaluacion && evaluacionJSON.parametrosEvaluacion.length > 0) {
            evaluacionJSON.parametrosEvaluacion = evaluacionJSON.parametrosEvaluacion.map(paramEval => ({
                ...paramEval,
                parametro: parametrosMap[paramEval.parametroId] || null
            }));
        }

        // SOLUCIÓN: Agregar dosis desde el mapa (evita bug de Sequelize con through anidados)
        if (evaluacionJSON.problemasFitosanitarios && evaluacionJSON.problemasFitosanitarios.length > 0) {
            evaluacionJSON.problemasFitosanitarios = evaluacionJSON.problemasFitosanitarios.map(problema => {
                if (problema.productosRecomendados && problema.productosRecomendados.length > 0) {
                    problema.productosRecomendados = problema.productosRecomendados.map(producto => {
                        const key = `${problema.id}-${producto.id}`;
                        const dosis = dosisMap[key] || null;

                        return {
                            ...producto,
                            ProblemaProducto: { dosis }
                        };
                    });
                }
                return problema;
            });
        }

        return evaluacionJSON;
    });

    console.log('✅ Evaluaciones encontradas:', resultsEnriquecidos.length);
    if (resultsEnriquecidos.length > 0) {
        const zonasEvaluaciones = [...new Set(resultsEnriquecidos.map(e => e.parcela?.zonaId).filter(Boolean))];
        console.log('📋 Zonas de las evaluaciones:', zonasEvaluaciones);

    }
    console.log('==============================================\n');

    return res.json(resultsEnriquecidos);
});

const create = catchError(async(req, res) => {
    console.log('🚀 BACKEND: Recibiendo datos de evaluación');
    console.log('📦 BODY COMPLETO:', JSON.stringify(req.body, null, 2));
    console.log('🔍 DATOS ESPERADOS BASADO EN FRONTEND:');
    console.log('  - Cliente: Patricia del Carmen Huamán Cruz');
    console.log('  - Parcela: Sol de Oro Norte');  
    console.log('  - Cultivo: Maíz Amarillo Duro');
    console.log('  - Etapa: Germinación');
    console.log('  - Fecha: 05/09/2025');
    console.log('  - Observaciones: rgberbe');
    console.log('  - Parámetros Suelo: pH=4, MO=34, P=34, CE=43');
    console.log('  - Parámetros Arquitectura: Altura=180, Ancho=2, Hojas=12');
    console.log('  - Problemas: Malezas Ciperáceas (54%, Alta)');
    
    // Validar campos requeridos
    console.log('🔍 VALIDANDO CAMPOS REQUERIDOS...');
    const camposRequeridos = ['fechaEvaluacion', 'clienteId', 'parcelaId', 'tipoEvaluacionId'];
    const camposFaltantes = [];
    
    for (const campo of camposRequeridos) {
        if (!req.body[campo]) {
            camposFaltantes.push(campo);
            console.log(`❌ Campo faltante: ${campo}`);
        } else {
            console.log(`✅ Campo presente: ${campo} = ${req.body[campo]}`);
        }
    }
    
    if (camposFaltantes.length > 0) {
        console.log('🚨 ERROR: Faltan campos requeridos:', camposFaltantes);
        return res.status(400).json({ 
            error: 'Faltan campos requeridos', 
            campos: camposFaltantes 
        });
    }
    
    const { cultivos, etapasFisiologicasCultivos, problemasFitosanitarios, parametrosDinamicos, ...evaluacionData } = req.body;
    
    // Agregar el usuario que crea la evaluación
    const usuarioCreador = req.user ? req.user.id : 1;
    const rolUsuario = req.user ? req.user.rol : 'administrador';
    
    evaluacionData.creadoPor = usuarioCreador;
    
    // Lógica de auto-aprobación para administradores y supervisores
    const rolesAutoAprobacion = ['administrador', 'supervisor'];
    const esAutoAprobable = rolesAutoAprobacion.includes(rolUsuario);
    
    if (esAutoAprobable) {
        evaluacionData.estado = 'aprobada';
        evaluacionData.aprobadoPor = usuarioCreador; // Se auto-aprueba
        evaluacionData.fechaAprobacion = new Date();
        console.log(`✅ AUTO-APROBACIÓN: ${rolUsuario} se auto-aprueba la evaluación`);
    } else {
        evaluacionData.estado = 'pendiente';
        console.log(`⏳ APROBACIÓN PENDIENTE: ${rolUsuario} necesita aprobación manual`);
    }
    
    console.log('🌱 PARÁMETROS DINÁMICOS RECIBIDOS:', parametrosDinamicos);
    console.log('📊 Cantidad de parámetros:', parametrosDinamicos ? Object.keys(parametrosDinamicos).length : 0);
    console.log('🔍 DESGLOSE DE PARÁMETROS RECIBIDOS:');
    if (parametrosDinamicos) {
        Object.entries(parametrosDinamicos).forEach(([key, value]) => {
            const tipo = key.startsWith('param_') ? 'SUELO' : key.startsWith('arch_') ? 'ARQUITECTURA' : 'DESCONOCIDO';
            console.log(`  ✅ ${key} = ${value} (${tipo})`);
        });
    }
    console.log('👤 Usuario creador:', evaluacionData.creadoPor);
    
    // Crear la evaluación principal
    console.log('📝 DATOS PARA CREAR EVALUACIÓN:', evaluacionData);
    console.log('🔍 Tipo de datos:');
    for (const [key, value] of Object.entries(evaluacionData)) {
        console.log(`  - ${key}: ${typeof value} = ${value}`);
    }
    
    let result;
    try {
        result = await EvaluacionCampo.create(evaluacionData);
        console.log('✅ EVALUACIÓN CREADA EXITOSAMENTE:');
        console.log(`  📋 ID: ${result.id}`);
        console.log(`  📅 Fecha: ${result.fechaEvaluacion}`);  
        console.log(`  🏢 Cliente ID: ${result.clienteId}`);
        console.log(`  🌾 Parcela ID: ${result.parcelaId}`);
        console.log(`  📊 Tipo Evaluación ID: ${result.tipoEvaluacionId}`);
        console.log(`  📝 Observaciones: ${result.observaciones}`);
        console.log(`  👤 Creado Por: ${result.creadoPor}`);
        console.log(`  ✅ Estado: ${result.estado}`);
    } catch (error) {
        console.log('❌ ERROR AL CREAR EVALUACIÓN:', error.message);
        console.log('🔍 Detalle del error:', error);
        throw error;
    }
    
    // Guardar parámetros dinámicos en la tabla EvaluacionParametros
    if (parametrosDinamicos && Object.keys(parametrosDinamicos).length > 0) {
        const EvaluacionParametros = require('../models/EvaluacionParametros');
        const ParametroSuelo = require('../models/ParametroSuelo');
        const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');
        
        // Obtener información de ambos tipos de parámetros
        const parametrosSuelo = await ParametroSuelo.findAll();
        const parametrosArquitectura = await ParametroArquitecturaPlanta.findAll();
        
        const parametrosMap = {};
        // Mapear parámetros de suelo
        parametrosSuelo.forEach(p => {
            parametrosMap[p.id] = { ...p.toJSON(), tipo: 'suelo' };
        });
        // Mapear parámetros de arquitectura
        parametrosArquitectura.forEach(p => {
            parametrosMap[p.id] = { ...p.toJSON(), tipo: 'arquitectura' };
        });
        
        // Función para calcular el estado del parámetro (solo para suelo)
        const calcularEstadoSuelo = (valor, parametro) => {
            const val = parseFloat(valor);
            
            if (val <= parametro.criticoBajo) return 'CRITICO_BAJO';
            else if (val >= parametro.aceptableBajoMin && val <= parametro.aceptableBajoMax) return 'ACEPTABLE_BAJO';
            else if (val >= parametro.optimoMin && val <= parametro.optimoMax) return 'OPTIMO';
            else if (val >= parametro.aceptableAltoMin && val <= parametro.aceptableAltoMax) return 'ACEPTABLE_ALTO';
            else if (val >= parametro.criticoAlto) return 'CRITICO_ALTO';
            else return 'FUERA_RANGO';
        };
        
        // Función para calcular el estado del parámetro de arquitectura
        const calcularEstadoArquitectura = (valor, parametro) => {
            const val = parseFloat(valor);

            // MÉTODO DETALLADO (5 zonas)
            if (parametro.metodo_evaluacion === 'detallado') {
                const criticoBajo = parseFloat(parametro.criticoBajo);
                const aceptableBajoMin = parseFloat(parametro.aceptableBajoMin);
                const aceptableBajoMax = parseFloat(parametro.aceptableBajoMax);
                const optimoMin = parseFloat(parametro.optimoMin);
                const optimoMax = parseFloat(parametro.optimoMax);
                const aceptableAltoMin = parseFloat(parametro.aceptableAltoMin);
                const aceptableAltoMax = parseFloat(parametro.aceptableAltoMax);
                const criticoAlto = parseFloat(parametro.criticoAlto);

                if (!isNaN(criticoBajo) && val <= criticoBajo) return 'CRITICO_BAJO';
                if (!isNaN(aceptableBajoMin) && !isNaN(aceptableBajoMax) && val >= aceptableBajoMin && val <= aceptableBajoMax) return 'ACEPTABLE_BAJO';
                if (!isNaN(optimoMin) && !isNaN(optimoMax) && val >= optimoMin && val <= optimoMax) return 'OPTIMO';
                if (!isNaN(aceptableAltoMin) && !isNaN(aceptableAltoMax) && val >= aceptableAltoMin && val <= aceptableAltoMax) return 'ACEPTABLE_ALTO';
                if (!isNaN(criticoAlto) && val >= criticoAlto) return 'CRITICO_ALTO';
                return 'FUERA_RANGO';
            }

            // MÉTODO SIMPLE (3 zonas) - default
            const min = parseFloat(parametro.valor_min);
            const max = parseFloat(parametro.valor_max);
            if (isNaN(min) || isNaN(max)) return 'FUERA_RANGO';
            if (val < min) return 'DEFICIENTE';
            if (val >= min && val <= max) return 'ACEPTABLE';
            if (val > max) return 'EXCELENTE';
            return 'FUERA_RANGO';
        };
        
        // Crear registros para cada parámetro
        const parametrosParaGuardar = [];
        for (const [key, value] of Object.entries(parametrosDinamicos)) {
            let parametroId;
            
            // Determinar si es parámetro de suelo o arquitectura
            if (key.startsWith('param_')) {
                parametroId = parseInt(key.replace('param_', ''));
            } else if (key.startsWith('arch_')) {
                parametroId = parseInt(key.replace('arch_', ''));
            } else {
                continue; // Saltar claves no reconocidas
            }
            
            const parametroInfo = parametrosMap[parametroId];
            
            if (parametroInfo) {
                let estado;
                if (parametroInfo.tipo === 'suelo') {
                    estado = calcularEstadoSuelo(value, parametroInfo);
                } else if (parametroInfo.tipo === 'arquitectura') {
                    estado = calcularEstadoArquitectura(value, parametroInfo);
                }
                
                console.log(`📊 Parámetro ${parametroInfo.nombre} (${parametroInfo.tipo}): valor=${value}, estado=${estado}`);
                
                parametrosParaGuardar.push({
                    evaluacionId: result.id,
                    parametroId: parametroId,
                    valor: value,
                    estado: estado
                });
            } else {
                console.log(`⚠️ Parámetro no encontrado: ID=${parametroId} (key=${key})`);
            }
        }
        
        // Guardar todos los parámetros
        if (parametrosParaGuardar.length > 0) {
            console.log('💾 GUARDANDO PARÁMETROS EN evaluacionParametros:');
            parametrosParaGuardar.forEach((param, index) => {
                console.log(`  ${index + 1}. evaluacionId=${param.evaluacionId}, parametroId=${param.parametroId}, valor=${param.valor}, estado=${param.estado}`);
            });
            
            const parametrosGuardados = await EvaluacionParametros.bulkCreate(parametrosParaGuardar);
            console.log(`✅ PARÁMETROS GUARDADOS EXITOSAMENTE:`);
            console.log(`  📊 Total de parámetros: ${parametrosParaGuardar.length}`);
            console.log(`  🌱 Parámetros de suelo: ${parametrosParaGuardar.filter(p => p.parametroId < 1000).length}`);
            console.log(`  🏗️ Parámetros de arquitectura: ${parametrosParaGuardar.filter(p => p.parametroId >= 1000).length}`);

            // Auto-generar recomendaciones para parámetros críticos
            try {
                const paramIds = parametrosParaGuardar.map(p => p.parametroId);
                const nombresMap = {};
                const pSuelo = await ParametroSueloModel.findAll({ where: { id: paramIds }, attributes: ['id', 'nombre'] });
                pSuelo.forEach(p => { nombresMap[p.id] = p.nombre; });
                const pArq = await ParametroArquitecturaPlantaModel.findAll({ where: { id: paramIds }, attributes: ['id', 'nombre'] });
                pArq.forEach(p => { nombresMap[p.id] = p.nombre; });
                await regenerarPorTipo(result.id, 'parametro_critico');
                await generarRecomendacionesParametrosCriticos(result.id, parametrosGuardados, nombresMap);
            } catch (err) {
                console.error('Error al generar recomendaciones de parametros criticos:', err.message);
            }
        } else {
            console.log('⚠️ NO HAY PARÁMETROS PARA GUARDAR');
        }
    }
    
    // Asociar cultivos si se proporcionan
    if (cultivos && cultivos.length > 0) {
        console.log('🌾 ASOCIANDO CULTIVOS:');
        console.log(`  📋 Cultivos: [${cultivos.join(', ')}]`);
        await result.setCultivos(cultivos);
        console.log(`✅ Asociados ${cultivos.length} cultivos a la evaluación`);
    }
    
    // Asociar etapas si se proporcionan
    if (etapasFisiologicasCultivos && etapasFisiologicasCultivos.length > 0) {
        console.log('🌱 ASOCIANDO ETAPAS FISIOLÓGICAS:');
        console.log(`  📋 Etapas: [${etapasFisiologicasCultivos.join(', ')}]`);
        await result.setEtapasFisiologicasCultivos(etapasFisiologicasCultivos);
        console.log(`✅ Asociadas ${etapasFisiologicasCultivos.length} etapas fisiológicas a la evaluación`);
    }
    
    // Asociar problemas fitosanitarios si se proporcionan (YA ESTÁN CREADOS)
    if (problemasFitosanitarios && problemasFitosanitarios.length > 0) {
        console.log('🐛 ASOCIANDO PROBLEMAS FITOSANITARIOS:', problemasFitosanitarios.length);
        console.log('📌 IDs de problemas a asociar:', problemasFitosanitarios);
        
        // Los problemas ya fueron creados en el frontend, solo asociarlos
        await result.setProblemasFitosanitarios(problemasFitosanitarios);
        
        console.log('✅ Problemas fitosanitarios asociados exitosamente');
    }
    
    // Devolver el resultado con las relaciones incluidas
    const finalResult = await EvaluacionCampo.findByPk(result.id, {
        include: [
            { model: Cliente, attributes: ['id', 'nombre', 'email', 'telefono'] },
            { model: Parcela, as: 'parcela', attributes: ['id', 'nombre', 'extension'] },
            { model: TipoEvaluacion, attributes: ['id', 'nombre'] },
            { model: User, as: 'creador', attributes: ['id', 'nombre', 'email', 'rol'] },
            { model: User, as: 'aprobador', attributes: ['id', 'nombre', 'email', 'rol'] },
            { model: User, as: 'rechazador', attributes: ['id', 'nombre', 'email', 'rol'] },
            { model: Cultivos, attributes: ['id', 'nombre'], through: { attributes: [] } },
            { model: EtapasFisiologicasCultivos, attributes: ['id', 'nombre'], through: { attributes: [] } },
            {
                model: require('../models/EvaluacionParametros'),
                as: 'parametrosEvaluacion',
                attributes: ['id', 'parametroId', 'valor', 'estado']
                // Sin include - manejamos la relación manualmente porque pueden ser parámetros de suelo O arquitectura
            },
            { 
                model: ProblemasFitosanitariasEvaluacion, 
                as: 'problemasFitosanitarios', 
                attributes: [
                    'id',
                    'tipoProblemaId',
                    'parametroFitosanitarioId',
                    'nombre',
                    'nombreCientifico',
                    'metodoDeteccion',
                    'umbralDeteccion',
                    'severidad',
                    'descripcion',
                    'nivelIncidencia',
                    'observaciones'
                ], 
                through: { attributes: [] },
                include: [
                    {
                        model: TipoProblemaFilosanitarios,
                        as: 'tipoProblema',
                        attributes: ['id', 'nombre']
                    },
                    {
                        model: Productos,
                        as: 'productosRecomendados',
                        attributes: ['id', 'nombre', 'descripcion'],
                        through: { attributes: ['dosis'] }
                    }
                ]
            },
            {
                model: HistorialEtapasEvaluacion,
                as: 'historialEtapasRelacional',
                include: [
                    {
                        model: EtapasFisiologicasCultivos,
                        as: 'etapa',
                        attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias']
                    },
                    {
                        model: ParametrosHistorialEtapa,
                        as: 'parametros',
                        attributes: ['id', 'parametroId', 'valor', 'estado']
                        // NO incluir 'parametro' - es polimórfico, se enriquece después
                    }
                ]
            }
        ]
    });

    return res.status(201).json(finalResult);
});

const getOne = catchError(async(req, res) => {
    const { id } = req.params;
    console.log('🔍 [BACKEND] getOne - Obteniendo evaluación ID:', id);

    const result = await EvaluacionCampo.findByPk(id, {
        include: [
            {
                model: Cliente,
                attributes: ['id', 'nombre', 'email', 'telefono', 'userId']
            },
            {
                model: Parcela,
                as: 'parcela',
                attributes: ['id', 'nombre', 'extension', 'fechaInicioCultivo']
            },
            {
                model: TipoEvaluacion,
                attributes: ['id', 'nombre']
            },
            {
                model: User,
                as: 'creador',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: User,
                as: 'aprobador',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: User,
                as: 'rechazador',
                attributes: ['id', 'nombre', 'email', 'rol']
            },
            {
                model: Cultivos,
                attributes: ['id', 'nombre'],
                through: { attributes: [] }
            },
            {
                model: EtapasFisiologicasCultivos,
                attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias', 'esFinal'],
                through: { attributes: [] }
            },
            {
                model: require('../models/EvaluacionParametros'),
                as: 'parametrosEvaluacion',
                attributes: ['id', 'parametroId', 'valor', 'estado']
                // NO incluir 'parametro' - se enriquece manualmente después porque pueden ser parámetros de suelo O arquitectura
            },
            {
                model: ProblemasFitosanitariasEvaluacion,
                as: 'problemasFitosanitarios', 
                attributes: [
                    'id',
                    'tipoProblemaId',
                    'parametroFitosanitarioId',
                    'nombre',
                    'nombreCientifico',
                    'metodoDeteccion',
                    'umbralDeteccion',
                    'severidad',
                    'descripcion',
                    'nivelIncidencia',
                    'observaciones'
                ], 
                through: { attributes: [] },
                include: [
                    {
                        model: TipoProblemaFilosanitarios,
                        as: 'tipoProblema',
                        attributes: ['id', 'nombre']
                    },
                    {
                        model: Productos,
                        as: 'productosRecomendados',
                        attributes: ['id', 'nombre', 'descripcion'],
                        through: { attributes: ['dosis'] }
                    }
                ]
            },
            {
                model: HistorialEtapasEvaluacion,
                as: 'historialEtapasRelacional',
                include: [
                    {
                        model: EtapasFisiologicasCultivos,
                        as: 'etapa',
                        attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias']
                    },
                    {
                        model: ParametrosHistorialEtapa,
                        as: 'parametros',
                        attributes: ['id', 'parametroId', 'valor', 'estado']
                        // NO incluir 'parametro' - es polimórfico, se enriquece después
                    }
                ]
            }
        ]
    });
    if(!result) return res.sendStatus(404);

    // Convertir a JSON plano primero
    const resultJSON = result.toJSON();

    // Enriquecer parámetros con información de suelo y arquitectura
    if (resultJSON.parametrosEvaluacion && resultJSON.parametrosEvaluacion.length > 0) {
        const ParametroSuelo = require('../models/ParametroSuelo');
        const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');

        console.log(`🔍 [DETALLE] Enriqueciendo ${resultJSON.parametrosEvaluacion.length} parámetros de evaluación`);

        // Obtener todos los parámetros de suelo y arquitectura
        const parametrosSuelo = await ParametroSuelo.findAll();
        const parametrosArquitectura = await ParametroArquitecturaPlanta.findAll();

        console.log(`📊 [DETALLE] Parámetros disponibles: ${parametrosSuelo.length} suelo + ${parametrosArquitectura.length} arquitectura`);

        // Crear mapa combinado
        const parametrosMap = {};
        parametrosSuelo.forEach(p => {
            parametrosMap[p.id] = { ...p.toJSON(), tipo: 'suelo' };
        });
        parametrosArquitectura.forEach(p => {
            parametrosMap[p.id] = { ...p.toJSON(), tipo: 'arquitectura' };
            console.log(`🏗️ [DETALLE] Parámetro arquitectura ${p.id}: ${p.nombre}`);
        });

        // Enriquecer cada parámetro de evaluación
        resultJSON.parametrosEvaluacion = resultJSON.parametrosEvaluacion.map(paramEval => {
            const parametroInfo = parametrosMap[paramEval.parametroId];
            console.log(`📝 [DETALLE] Parámetro ${paramEval.parametroId}: ${parametroInfo ? parametroInfo.nombre : 'NO ENCONTRADO'}`);
            return {
                ...paramEval,
                parametro: parametroInfo || null
            };
        });

        console.log(`✅ [DETALLE] Parámetros enriquecidos completamente`);
    }

    // SOLUCIÓN: Cargar dosis de ProblemaProducto por separado (bug de Sequelize con through anidados)
    const [dosisData] = await sequelize.query(`
        SELECT "problemaEvaluacionId", "productoId", "dosis"
        FROM "ProblemaProducto"
        WHERE "dosis" IS NOT NULL
    `);

    // Crear mapa de dosis: "problemaId-productoId" -> dosis
    const dosisMap = {};
    dosisData.forEach(d => {
        dosisMap[`${d.problemaEvaluacionId}-${d.productoId}`] = d.dosis;
    });

    // Agregar dosis a los productos recomendados
    if (resultJSON.problemasFitosanitarios && resultJSON.problemasFitosanitarios.length > 0) {
        resultJSON.problemasFitosanitarios = resultJSON.problemasFitosanitarios.map(problema => {
            if (problema.productosRecomendados && problema.productosRecomendados.length > 0) {
                problema.productosRecomendados = problema.productosRecomendados.map(producto => {
                    const key = `${problema.id}-${producto.id}`;
                    const dosis = dosisMap[key] || null;

                    return {
                        ...producto,
                        ProblemaProducto: { dosis }
                    };
                });
            }
            return problema;
        });
        console.log(`✅ [DETALLE] Problemas fitosanitarios procesados con dosis`);
    }

    console.log('✅ [BACKEND] Devolviendo evaluación:', {
        id: resultJSON.id,
        fecha: resultJSON.fechaEvaluacion,
        observaciones: resultJSON.observaciones?.substring(0, 20) + '...',
        parametros: resultJSON.parametrosEvaluacion?.length || 0,
        problemas: resultJSON.problemasFitosanitarios?.length || 0,
        etapas: resultJSON.etapasFisiologicasCultivos?.length || 0
    });

    return res.json(resultJSON);
});

const remove = catchError(async(req, res) => {
    const { id } = req.params;
    await EvaluacionCampo.destroy({ where: {id} });
    return res.sendStatus(204);
});

const update = catchError(async(req, res) => {
    const { id } = req.params;
    console.log('🔄 BACKEND: Actualizando evaluación ID:', id);
    console.log('📦 BODY COMPLETO UPDATE:', JSON.stringify(req.body, null, 2));
    
    const { cultivos, etapasFisiologicasCultivos, problemasFitosanitarios, parametrosSuelo, ...evaluacionData } = req.body;
    
    console.log('🌱 PARÁMETROS DEL SUELO PARA UPDATE:', parametrosSuelo);
    console.log('🔍 Tipo de parametrosSuelo:', typeof parametrosSuelo);
    console.log('📊 Cantidad de parámetros:', parametrosSuelo ? Object.keys(parametrosSuelo).length : 0);
    
    const evaluacion = await EvaluacionCampo.findByPk(id);
    if (!evaluacion) return res.sendStatus(404);
    
    // MAPEO DE PARÁMETROS DINÁMICOS A COLUMNAS FIJAS (igual que en create)
    const ParametroSuelo = require('../models/ParametroSuelo');
    const parametrosDB = await ParametroSuelo.findAll();
    console.log('📋 PARÁMETROS EN BD (UPDATE):', parametrosDB.map(p => `ID:${p.id} - ${p.nombre}`));
    
    // Crear mapeo de param_X a nombres de columnas
    const parametrosMapeados = {};
    if (parametrosSuelo) {
        for (const [key, value] of Object.entries(parametrosSuelo)) {
            const parametroId = key.replace('param_', '');
            const parametroEncontrado = parametrosDB.find(p => p.id == parametroId);
            
            if (parametroEncontrado) {
                // Mapear según el nombre del parámetro
                const nombreParametro = parametroEncontrado.nombre.toLowerCase();
                console.log(`🔄 Mapeando UPDATE ${key} (${parametroEncontrado.nombre}) = ${value}`);
                
                if (nombreParametro.includes('ph')) {
                    parametrosMapeados.phSuelo = value;
                } else if (nombreParametro.includes('materia orgánica') || nombreParametro.includes('materia organica')) {
                    parametrosMapeados.materiaOrganica = value;
                } else if (nombreParametro.includes('nitrógeno') || nombreParametro.includes('nitrogeno')) {
                    parametrosMapeados.nitrogeno = value;
                } else if (nombreParametro.includes('fósforo') || nombreParametro.includes('fosforo')) {
                    parametrosMapeados.fosforoDisponible = value;
                } else if (nombreParametro.includes('potasio')) {
                    parametrosMapeados.potasioIntercambiable = value;
                } else if (nombreParametro.includes('densidad')) {
                    parametrosMapeados.densidadAparente = value;
                } else if (nombreParametro.includes('golpes')) {
                    parametrosMapeados.numGolpes = value;
                }
            }
        }
    }
    
    console.log('🎯 PARÁMETROS MAPEADOS A COLUMNAS (UPDATE):', parametrosMapeados);
    
    // Incluir parámetros mapeados en los datos de evaluación
    const datosCompletos = {
        ...evaluacionData,
        ...parametrosMapeados  // Usar parámetros mapeados en lugar de dinámicos
    };
    
    console.log('💾 DATOS FINALES PARA UPDATE EN BD:', JSON.stringify(datosCompletos, null, 2));
    
    // Actualizar datos básicos
    await evaluacion.update(datosCompletos);
    
    // Actualizar cultivos si se proporcionan
    if (cultivos !== undefined) {
        await evaluacion.setCultivos(cultivos);
    }
    
    // Actualizar etapas si se proporcionan
    if (etapasFisiologicasCultivos !== undefined) {
        await evaluacion.setEtapasFisiologicasCultivos(etapasFisiologicasCultivos);
    }
    
    // Actualizar problemas fitosanitarios si se proporcionan
    if (problemasFitosanitarios !== undefined) {
        await evaluacion.setProblemasFitosanitarios(problemasFitosanitarios);
    }
    
    // Devolver el resultado actualizado con relaciones
    const finalResult = await EvaluacionCampo.findByPk(id, {
        include: [
            { model: Cliente, attributes: ['id', 'nombre', 'email', 'telefono'] },
            { model: Parcela, as: 'parcela', attributes: ['id', 'nombre', 'extension'] },
            { model: TipoEvaluacion, attributes: ['id', 'nombre'] },
            { model: Cultivos, attributes: ['id', 'nombre'], through: { attributes: [] } },
            { model: EtapasFisiologicasCultivos, attributes: ['id', 'nombre'], through: { attributes: [] } },
            {
                model: require('../models/EvaluacionParametros'),
                as: 'parametrosEvaluacion',
                attributes: ['id', 'parametroId', 'valor', 'estado']
                // NO incluir 'parametro' - se enriquece manualmente después
            },
            {
                model: ProblemasFitosanitariasEvaluacion,
                as: 'problemasFitosanitarios',
                attributes: [
                    'id',
                    'tipoProblemaId',
                    'parametroFitosanitarioId',
                    'nombre',
                    'nombreCientifico',
                    'metodoDeteccion',
                    'umbralDeteccion',
                    'severidad',
                    'descripcion',
                    'nivelIncidencia',
                    'observaciones'
                ],
                through: { attributes: [] },
                include: [
                    {
                        model: TipoProblemaFilosanitarios,
                        as: 'tipoProblema',
                        attributes: ['id', 'nombre']
                    },
                    {
                        model: Productos,
                        as: 'productosRecomendados',
                        attributes: ['id', 'nombre', 'descripcion'],
                        through: { attributes: ['dosis'] }
                    }
                ]
            },
            {
                model: HistorialEtapasEvaluacion,
                as: 'historialEtapasRelacional',
                include: [
                    {
                        model: EtapasFisiologicasCultivos,
                        as: 'etapa',
                        attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias']
                    },
                    {
                        model: ParametrosHistorialEtapa,
                        as: 'parametros',
                        attributes: ['id', 'parametroId', 'valor', 'estado']
                        // NO incluir 'parametro' - es polimórfico, se enriquece después
                    }
                ]
            }
        ]
    });

    console.log('🎉 PROCESO COMPLETADO EXITOSAMENTE');
    console.log('📋 RESUMEN FINAL:');
    console.log(`  ✅ Evaluación ID: ${result.id}`);
    console.log(`  🏢 Cliente: ${finalResult.cliente?.nombre || 'N/A'}`);
    console.log(`  🌾 Parcela: ${finalResult.parcela?.nombre || 'N/A'}`);
    console.log(`  📊 Tipo: ${finalResult.tipoEvaluacion?.nombre || 'N/A'}`);
    console.log(`  📅 Fecha: ${finalResult.fechaEvaluacion}`);
    console.log(`  📝 Observaciones: ${finalResult.observaciones}`);
    console.log(`  🌾 Cultivos asociados: ${finalResult.cultivos?.length || 0}`);
    console.log(`  🌱 Etapas asociadas: ${finalResult.etapasFisiologicasCultivos?.length || 0}`);
    console.log(`  🐛 Problemas asociados: ${finalResult.problemasFitosanitarios?.length || 0}`);
    console.log('✅ RESPUESTA ENVIADA AL FRONTEND');
    
    return res.json(finalResult);
});

// Cambiar etapa fisiológica usando tablas relacionales
const cambiarEtapa = catchError(async(req, res) => {
    const { id } = req.params;
    
    // LOG: Verificar usuario y request
    console.log('\n🔍 VERIFICACIÓN INICIAL - NUEVO SISTEMA RELACIONAL:');
    console.log('  - Método HTTP:', req.method);
    console.log('  - URL:', req.originalUrl);
    console.log('  - Usuario en req.user:', req.user?.id || 'NO HAY USUARIO');
    console.log('  - Body recibido:', JSON.stringify(req.body, null, 2));
    
    const { 
        nuevaEtapaId, 
        parametrosEvaluados, 
        motivoCambio,
        usuarioId 
    } = req.body;
    
    // Iniciar transacción
    const transaction = await sequelize.transaction();
    
    try {
        console.log('\n🔴🔴🔴 INICIO CAMBIO DE ETAPA - SISTEMA RELACIONAL 🔴🔴🔴');
        console.log('🔴 BACKEND - ID Evaluación:', id);
        console.log('🔴 BACKEND - Nueva etapa ID:', nuevaEtapaId);
        console.log('🔴 BACKEND - Parámetros evaluados:', parametrosEvaluados?.length || 0);
        
        // 1. Obtener la evaluación actual con sus parámetros
        // NOTA: La asociación EvaluacionParametros → ParametroSuelo fue eliminada
        // porque EvaluacionParametros puede contener IDs de ParametroSuelo O ParametroArquitecturaPlanta
        console.log('\n🟡 OBTENIENDO EVALUACIÓN ACTUAL CON PARÁMETROS...');
        const evaluacion = await EvaluacionCampo.findByPk(id, {
            include: [
                { model: Parcela, as: 'parcela' },
                { model: EtapasFisiologicasCultivos, as: 'etapasFisiologicasCultivos' },
                {
                    model: require('../models/EvaluacionParametros'),
                    as: 'parametrosEvaluacion',
                    attributes: ['id', 'parametroId', 'valor', 'estado']
                    // Sin include de ParametroSuelo - se maneja manualmente si es necesario
                }
            ],
            transaction
        });
        
        if (!evaluacion) {
            await transaction.rollback();
            console.log('❌ ERROR: Evaluación no encontrada');
            return res.status(404).json({ message: "Evaluación no encontrada" });
        }
        
        console.log('🟡 EVALUACIÓN ENCONTRADA:');
        console.log('  - ID:', evaluacion.id);
        console.log('  - Etapa actual:', evaluacion.etapasFisiologicasCultivos?.[0]?.nombre);
        console.log('  - Parámetros actuales:', evaluacion.parametrosEvaluacion?.length || 0);
        
        // Log de parámetros actuales (sin información del parámetro porque la asociación no existe)
        if (evaluacion.parametrosEvaluacion && evaluacion.parametrosEvaluacion.length > 0) {
            console.log('🟡 PARÁMETROS ACTUALES DE LA EVALUACIÓN:');
            evaluacion.parametrosEvaluacion.forEach(param => {
                console.log(`  - Parámetro ID ${param.parametroId}: ${param.valor} → ${param.estado}`);
            });
        } else {
            console.log('⚠️  No hay parámetros en evaluacionParametros');
        }
        
        // 2. Obtener información de la nueva etapa
        console.log('\n🟢 OBTENIENDO NUEVA ETAPA...');
        const nuevaEtapa = await EtapasFisiologicasCultivos.findByPk(nuevaEtapaId, {
            attributes: ['id', 'nombre', 'orden', 'duracionDias'],
            transaction
        });
        
        if (!nuevaEtapa) {
            await transaction.rollback();
            console.log('❌ ERROR: Nueva etapa no encontrada');
            return res.status(404).json({ message: "Etapa fisiológica no encontrada" });
        }
        
        console.log('🟢 NUEVA ETAPA ENCONTRADA:');
        console.log('  - ID:', nuevaEtapa.id);
        console.log('  - Nombre:', nuevaEtapa.nombre);
        console.log('  - Duración días:', nuevaEtapa.duracionDias);
        
        // 3. Calcular días transcurridos
        const etapaActual = evaluacion.etapasFisiologicasCultivos[0];
        const parcela = evaluacion.parcela;
        const fechaInicio = new Date(parcela.fechaInicioCultivo);
        const fechaCambio = new Date();
        const diasEnEtapa = Math.floor((fechaCambio - fechaInicio) / (1000 * 60 * 60 * 24));
        const retraso = diasEnEtapa - (etapaActual?.duracionDias || 0);
        
        console.log('\n📊📊📊 CÁLCULO DETALLADO DE DÍAS 📊📊📊');
        console.log('📊 FECHAS ORIGINALES:');
        console.log('  - fechaInicioCultivo (raw):', parcela.fechaInicioCultivo);
        console.log('  - fecha actual (raw):', new Date().toISOString());
        console.log('📊 FECHAS PROCESADAS:');
        console.log('  - fechaInicio (Date):', fechaInicio.toISOString());
        console.log('  - fechaCambio (Date):', fechaCambio.toISOString());
        console.log('📊 CÁLCULOS:');
        console.log('  - Diferencia ms:', fechaCambio - fechaInicio);
        console.log('  - Días transcurridos:', diasEnEtapa);
        console.log('  - Días esperados etapa actual:', etapaActual?.duracionDias || 0);
        console.log('  - Retraso calculado:', retraso, 'días');
        console.log('📊 ETAPA ACTUAL COMPLETA:', JSON.stringify(etapaActual, null, 2));
        
        // 4. Cerrar la etapa actual en historial_etapas_evaluacion
        if (etapaActual) {
            console.log('\n🟣 CERRANDO ETAPA ACTUAL EN HISTORIAL...');
            
            // Buscar si ya existe un registro abierto para esta etapa
            const historialExistente = await HistorialEtapasEvaluacion.findOne({
                where: {
                    evaluacionId: id,
                    etapaId: etapaActual.id,
                    fechaCambio: null // Etapa aún abierta
                },
                transaction
            });
            
            if (historialExistente) {
                // Actualizar el registro existente
                console.log('🟣🟣 ACTUALIZANDO REGISTRO EXISTENTE 🟣🟣');
                console.log('  - ID del registro:', historialExistente.id);
                console.log('  - Datos antes de update:', JSON.stringify(historialExistente.dataValues, null, 2));
                
                const datosUpdate = {
                    fechaCambio: fechaCambio.toISOString().split('T')[0],
                    diasEnEtapa: diasEnEtapa,
                    retraso: retraso,
                    motivoCambio: motivoCambio,
                    usuarioCambioId: usuarioId
                };
                console.log('  - Datos para update:', JSON.stringify(datosUpdate, null, 2));
                
                await historialExistente.update(datosUpdate, { transaction });
                console.log('  - ✅ Registro actualizado exitosamente');
                
                // Guardar parámetros actuales de la evaluación
                if (evaluacion.parametrosEvaluacion && evaluacion.parametrosEvaluacion.length > 0) {
                    console.log('🟣🟣 GUARDANDO PARÁMETROS ACTUALES EN HISTORIAL 🟣🟣');
                    console.log('  - Cantidad de parámetros:', evaluacion.parametrosEvaluacion.length);
                    console.log('  - historialEtapaId:', historialExistente.id);
                    console.log('  - Fuente: evaluacionParametros (tabla actual)');
                    
                    for (const param of evaluacion.parametrosEvaluacion) {
                        const paramData = {
                            historialEtapaId: historialExistente.id,
                            parametroId: param.parametroId,
                            valor: param.valor,
                            estado: param.estado
                        };
                        console.log(`  - Insertando parámetro: ${JSON.stringify(paramData, null, 2)}`);
                        
                        const nuevoParametro = await ParametrosHistorialEtapa.create(paramData, { transaction });
                        const nombreParametro = param.parametro?.nombre || `Parámetro ${param.parametroId}`;
                        console.log(`    ✅ ${nombreParametro}: ${param.valor} (${param.estado}) - ID: ${nuevoParametro.id}`);
                    }
                    console.log('  - ✅ Todos los parámetros actuales guardados en historial');
                } else {
                    console.log('⚠️  No hay parámetros actuales para guardar en historial');
                }
                
            } else {
                // Crear nuevo registro para la etapa que se cierra
                console.log('🟣🟣 CREANDO NUEVO REGISTRO DE HISTORIAL 🟣🟣');
                console.log('  - No existe registro previo abierto');
                
                const datosNuevoHistorial = {
                    evaluacionId: id,
                    etapaId: etapaActual.id,
                    fechaInicio: parcela.fechaInicioCultivo,
                    fechaCambio: fechaCambio.toISOString().split('T')[0],
                    diasEnEtapa: diasEnEtapa,
                    diasEsperados: etapaActual.duracionDias || 10,
                    retraso: retraso,
                    motivoCambio: motivoCambio,
                    usuarioCambioId: usuarioId
                };
                console.log('  - Datos para crear:', JSON.stringify(datosNuevoHistorial, null, 2));
                
                const nuevoHistorial = await HistorialEtapasEvaluacion.create(datosNuevoHistorial, { transaction });
                
                console.log('  - ✅ Nuevo historial creado ID:', nuevoHistorial.id);
                console.log('  - Datos insertados:', JSON.stringify(nuevoHistorial.dataValues, null, 2));
                
                // Guardar parámetros actuales de la evaluación
                if (evaluacion.parametrosEvaluacion && evaluacion.parametrosEvaluacion.length > 0) {
                    console.log('🟣🟣 GUARDANDO PARÁMETROS ACTUALES EN NUEVO HISTORIAL 🟣🟣');
                    console.log('  - Cantidad de parámetros:', evaluacion.parametrosEvaluacion.length);
                    console.log('  - historialEtapaId:', nuevoHistorial.id);
                    console.log('  - Fuente: evaluacionParametros (tabla actual)');
                    
                    for (const param of evaluacion.parametrosEvaluacion) {
                        const paramData = {
                            historialEtapaId: nuevoHistorial.id,
                            parametroId: param.parametroId,
                            valor: param.valor,
                            estado: param.estado
                        };
                        console.log(`  - Insertando parámetro: ${JSON.stringify(paramData, null, 2)}`);
                        
                        const nuevoParametro = await ParametrosHistorialEtapa.create(paramData, { transaction });
                        const nombreParametro = param.parametro?.nombre || `Parámetro ${param.parametroId}`;
                        console.log(`    ✅ ${nombreParametro}: ${param.valor} (${param.estado}) - ID: ${nuevoParametro.id}`);
                    }
                    console.log('  - ✅ Todos los parámetros actuales guardados en nuevo historial');
                } else {
                    console.log('⚠️  No hay parámetros actuales para guardar en historial');
                }
            }
        }
        
        // 5. Crear registro para la nueva etapa (abierta)
        console.log('\n🟦🟦🟦 CREANDO REGISTRO PARA NUEVA ETAPA ABIERTA 🟦🟦🟦');
        
        // LÓGICA FLEXIBLE: Si la fecha de cambio es posterior a la evaluación,
        // usar la fecha de evaluación como inicio (más natural y flexible)
        const fechaEvaluacion = new Date(evaluacion.fechaEvaluacion + 'T00:00:00');
        const fechaInicioFlexible = fechaCambio > fechaEvaluacion ? 
            fechaEvaluacion.toISOString().split('T')[0] : 
            fechaCambio.toISOString().split('T')[0];
            
        console.log('🔄 LÓGICA FLEXIBLE APLICADA:');
        console.log('  - fechaEvaluacion:', fechaEvaluacion.toISOString().split('T')[0]);
        console.log('  - fechaCambio:', fechaCambio.toISOString().split('T')[0]);
        console.log('  - fechaInicioFlexible elegida:', fechaInicioFlexible);
        
        const datosNuevaEtapaAbierta = {
            evaluacionId: id,
            etapaId: nuevaEtapa.id,
            fechaInicio: fechaInicioFlexible,
            fechaCambio: null, // Etapa abierta
            diasEnEtapa: null,
            diasEsperados: nuevaEtapa.duracionDias,
            retraso: null,
            motivoCambio: null,
            usuarioCambioId: null
        };
        console.log('🟦 DATOS PARA NUEVA ETAPA ABIERTA:', JSON.stringify(datosNuevaEtapaAbierta, null, 2));
        
        const nuevaEtapaHistorial = await HistorialEtapasEvaluacion.create(datosNuevaEtapaAbierta, { transaction });
        
        console.log('🟦 ✅ Nueva etapa historial creada ID:', nuevaEtapaHistorial.id);
        console.log('🟦 DATOS INSERTADOS:', JSON.stringify(nuevaEtapaHistorial.dataValues, null, 2));
        
        // 6. Actualizar la relación con la nueva etapa actual
        console.log('\n🟠🟠🟠 ACTUALIZANDO RELACIÓN ETAPA ACTUAL 🟠🟠🟠');
        console.log('🟠 ETAPA ANTERIOR ID:', etapaActual.id, 'nombre:', etapaActual.nombre);
        console.log('🟠 NUEVA ETAPA ID:', nuevaEtapaId, 'nombre:', nuevaEtapa.nombre);
        
        await evaluacion.setEtapasFisiologicasCultivos([nuevaEtapaId], { transaction });
        console.log('🟠 ✅ Relación actualizada exitosamente');
        console.log('🟠 Nueva etapa establecida como actual:', nuevaEtapa.nombre);

        // Detectar si es etapa final
        const esEtapaFinal = await EtapasFisiologicasCultivos.findOne({
          where: { id: nuevaEtapaId, esFinal: true }
        });

        if (esEtapaFinal) {
          console.log('🏁 ETAPA FINAL ALCANZADA:', esEtapaFinal.nombre);
        }

        // 7. Limpiar campo JSONB (opcional, para mantener consistencia)
        console.log('\n🧹🧹🧹 LIMPIANDO CAMPO JSONB LEGACY 🧹🧹🧹');
        console.log('🧹 Campo antes del update: historialEtapas (JSONB)');
        
        await EvaluacionCampo.update(
            { historialEtapas: [] },
            { where: { id: id }, transaction }
        );
        console.log('🧹 ✅ Campo historialEtapas JSONB limpiado (vacío)');
        
        // 8. Actualizar parametros de evaluación con los nuevos de la etapa
        if (parametrosEvaluados && parametrosEvaluados.length > 0) {
            console.log('\n💾💾💾 ACTUALIZANDO PARÁMETROS DE EVALUACIÓN 💾💾💾');
            console.log('💾 Eliminando parámetros antiguos de evaluacionParametros');
            
            // Eliminar parámetros actuales
            const EvaluacionParametros = require('../models/EvaluacionParametros');
            await EvaluacionParametros.destroy({
                where: { evaluacionId: id },
                transaction
            });
            console.log('💾 ✅ Parámetros antiguos eliminados');
            
            // Insertar nuevos parámetros de la nueva etapa
            console.log('💾 Insertando nuevos parámetros para la nueva etapa:');
            for (const param of parametrosEvaluados) {
                const nuevoParam = await EvaluacionParametros.create({
                    evaluacionId: id,
                    parametroId: param.parametroId,
                    valor: param.valor,
                    estado: param.estado
                }, { transaction });
                
                console.log(`  ✅ ${param.nombre}: ${param.valor} (${param.estado}) - ID: ${nuevoParam.id}`);
            }
            console.log('💾 ✅ Nuevos parámetros insertados para la nueva etapa');
        } else {
            console.log('\n⚠️  No se proporcionaron nuevos parámetros para la nueva etapa');
        }
        
        // 9. Commit de la transacción
        await transaction.commit();
        console.log('✅ TRANSACCIÓN COMPLETADA EXITOSAMENTE');
        
        // 10. Obtener evaluación actualizada con historial relacional
        try {
            console.log('\n🟩 OBTENIENDO EVALUACIÓN ACTUALIZADA...');
            const evaluacionActualizadaRaw = await EvaluacionCampo.findByPk(id, {
                include: [
                    { model: Cliente, attributes: ['id', 'nombre', 'email', 'telefono', 'userId'] },
                    { model: Parcela, as: 'parcela', attributes: ['id', 'nombre', 'extension', 'fechaInicioCultivo'] },
                    { model: TipoEvaluacion, attributes: ['id', 'nombre'] },
                    { model: Cultivos, attributes: ['id', 'nombre'], through: { attributes: [] } },
                    { model: EtapasFisiologicasCultivos, attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias'], through: { attributes: [] } },
                    {
                        model: require('../models/EvaluacionParametros'),
                        as: 'parametrosEvaluacion',
                        attributes: ['id', 'parametroId', 'valor', 'estado']
                    },
                    {
                        model: ProblemasFitosanitariasEvaluacion,
                        as: 'problemasFitosanitarios',
                        attributes: ['id', 'tipoProblemaId', 'parametroFitosanitarioId', 'nombre', 'nombreCientifico', 'metodoDeteccion', 'umbralDeteccion', 'severidad', 'descripcion', 'nivelIncidencia', 'observaciones'],
                        through: { attributes: [] },
                        include: [
                            { model: TipoProblemaFilosanitarios, as: 'tipoProblema', attributes: ['id', 'nombre'] },
                            { model: Productos, as: 'productosRecomendados', attributes: ['id', 'nombre', 'descripcion'], through: { attributes: ['dosis'] } }
                        ]
                    },
                    {
                        model: HistorialEtapasEvaluacion,
                        as: 'historialEtapasRelacional',
                        include: [
                            { model: EtapasFisiologicasCultivos, as: 'etapa', attributes: ['id', 'nombre', 'descripcion', 'orden', 'duracionDias'] },
                            {
                                model: ParametrosHistorialEtapa,
                                as: 'parametros',
                                attributes: ['id', 'parametroId', 'valor', 'estado']
                                // NO incluir 'parametro' - es polimórfico, se enriquece después
                            }
                        ]
                    }
                ]
            });

            // Convertir a JSON para poder enriquecer
            const evaluacionActualizada = evaluacionActualizadaRaw.toJSON();

            // ENRIQUECER parametrosEvaluacion con información de suelo y arquitectura (igual que getOne)
            if (evaluacionActualizada.parametrosEvaluacion && evaluacionActualizada.parametrosEvaluacion.length > 0) {
                const ParametroSuelo = require('../models/ParametroSuelo');
                const ParametroArquitecturaPlanta = require('../models/ParametroArquitecturaPlanta');

                const parametrosSuelo = await ParametroSuelo.findAll();
                const parametrosArquitectura = await ParametroArquitecturaPlanta.findAll();

                // Crear mapa combinado
                const parametrosMap = {};
                parametrosSuelo.forEach(p => {
                    parametrosMap[p.id] = { ...p.toJSON(), tipo: 'suelo' };
                });
                parametrosArquitectura.forEach(p => {
                    parametrosMap[p.id] = { ...p.toJSON(), tipo: 'arquitectura' };
                });

                // Enriquecer cada parámetro
                evaluacionActualizada.parametrosEvaluacion = evaluacionActualizada.parametrosEvaluacion.map(paramEval => ({
                    ...paramEval,
                    parametro: parametrosMap[paramEval.parametroId] || null
                }));

                console.log('🟩 Parámetros enriquecidos correctamente');
            }

            console.log('🟩 Nueva etapa actual:', evaluacionActualizada.etapasFisiologicasCultivos?.[0]?.nombre);
            console.log('🟩 Registros en historial relacional:', evaluacionActualizada.historialEtapasRelacional?.length || 0);
            console.log('🟩 Parámetros actuales (nuevos):', evaluacionActualizada.parametrosEvaluacion?.length || 0);

            if (evaluacionActualizada.parametrosEvaluacion && evaluacionActualizada.parametrosEvaluacion.length > 0) {
                console.log('🟩 PARÁMETROS ACTUALIZADOS PARA LA NUEVA ETAPA:');
                evaluacionActualizada.parametrosEvaluacion.forEach(param => {
                    const nombreParam = param.parametro?.nombre || `Parámetro ${param.parametroId}`;
                    const unidadParam = param.parametro?.unidad || '';
                    console.log(`  - ${nombreParam} (ID: ${param.parametroId}): ${param.valor} ${unidadParam} → ${param.estado}`);
                });
            }

            console.log('\n✅✅✅ CAMBIO DE ETAPA COMPLETADO - SISTEMA RELACIONAL ✅✅✅\n');

            return res.json({
                message: "Etapa fisiológica actualizada exitosamente usando sistema relacional",
                evaluacion: evaluacionActualizada
            });
            
        } catch (postCommitError) {
            // Si hay error DESPUÉS del commit, los cambios ya están guardados
            console.error('⚠️ ERROR DESPUÉS DEL COMMIT (datos YA guardados):', postCommitError.message);
            
            // Responder con éxito porque la transacción principal se completó
            return res.json({
                message: "Etapa fisiológica actualizada exitosamente (cambio guardado correctamente)",
                evaluacion: {
                    id: id,
                    message: "Cambio completado - recargue la página para ver los cambios actualizados"
                }
            });
        }
        
    } catch (error) {
        // Solo hacer rollback si la transacción aún no fue committed
        try {
            await transaction.rollback();
            console.log('🔄 Transacción revertida debido a error');
        } catch (rollbackError) {
            console.error('⚠️ Error al hacer rollback (transacción puede ya estar committed):', rollbackError.message);
        }
        
        console.error('❌ ERROR EN CAMBIO DE ETAPA:', error);
        console.error('  - Mensaje:', error.message);
        console.error('  - Stack:', error.stack);
        
        return res.status(500).json({ 
            message: "Error interno del servidor",
            error: error.message 
        });
    }
});

// APROBAR EVALUACIÓN
const aprobar = catchError(async(req, res) => {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null;
    const userRole = req.user ? req.user.rol : null;
    
    console.log('✅ INTENTANDO APROBAR EVALUACIÓN:', id);
    console.log('👤 Usuario:', userId, 'Rol:', userRole);
    
    // Verificar permisos
    if (!['supervisor', 'administrador'].includes(userRole)) {
        return res.status(403).json({ 
            message: 'No tienes permisos para aprobar evaluaciones' 
        });
    }
    
    // Buscar evaluación con asociaciones
    const evaluacion = await EvaluacionCampo.findByPk(id, {
        include: [
            { model: User, as: 'creador', attributes: ['id', 'nombre', 'email'] },
            { model: User, as: 'aprobador', attributes: ['id', 'nombre', 'email'] },
            { model: User, as: 'rechazador', attributes: ['id', 'nombre', 'email'] }
        ]
    });
    
    if (!evaluacion) {
        return res.status(404).json({ 
            message: 'Evaluación no encontrada' 
        });
    }
    
    // Verificar estado (permitir aprobar pendientes y rechazadas)
    if (!['pendiente', 'rechazada'].includes(evaluacion.estado)) {
        return res.status(400).json({
            message: `No se puede aprobar una evaluación en estado ${evaluacion.estado}`
        });
    }
    
    // Verificar que no sea su propia evaluación
    if (evaluacion.creadoPor === userId) {
        return res.status(403).json({ 
            message: 'No puedes aprobar tu propia evaluación' 
        });
    }
    
    // Actualizar
    await evaluacion.update({
        estado: 'aprobada',
        aprobadoPor: userId,
        fechaAprobacion: new Date(),
        rechazadoPor: null,
        fechaRechazo: null
    });
    
    // Recargar con asociaciones
    await evaluacion.reload();
    
    console.log('✅ Evaluación aprobada exitosamente');
    
    res.json({
        message: 'Evaluación aprobada exitosamente',
        evaluacion
    });
});

// RECHAZAR EVALUACIÓN
const rechazar = catchError(async(req, res) => {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null;
    const userRole = req.user ? req.user.rol : null;
    
    console.log('❌ INTENTANDO RECHAZAR EVALUACIÓN:', id);
    console.log('👤 Usuario:', userId, 'Rol:', userRole);
    
    // Verificar permisos
    if (!['supervisor', 'administrador'].includes(userRole)) {
        return res.status(403).json({ 
            message: 'No tienes permisos para rechazar evaluaciones' 
        });
    }
    
    // Buscar evaluación
    const evaluacion = await EvaluacionCampo.findByPk(id, {
        include: [
            { model: User, as: 'creador', attributes: ['id', 'nombre', 'email'] },
            { model: User, as: 'aprobador', attributes: ['id', 'nombre', 'email'] },
            { model: User, as: 'rechazador', attributes: ['id', 'nombre', 'email'] }
        ]
    });
    
    if (!evaluacion) {
        return res.status(404).json({ 
            message: 'Evaluación no encontrada' 
        });
    }
    
    // Verificar estado
    if (evaluacion.estado !== 'pendiente') {
        return res.status(400).json({ 
            message: `No se puede rechazar una evaluación en estado ${evaluacion.estado}` 
        });
    }
    
    // Verificar que no sea su propia evaluación
    if (evaluacion.creadoPor === userId) {
        return res.status(403).json({ 
            message: 'No puedes rechazar tu propia evaluación' 
        });
    }
    
    // Actualizar
    await evaluacion.update({
        estado: 'rechazada',
        rechazadoPor: userId,
        fechaRechazo: new Date(),
        aprobadoPor: null,
        fechaAprobacion: null
    });
    
    // Recargar con asociaciones
    await evaluacion.reload();
    
    console.log('❌ Evaluación rechazada');
    
    res.json({
        message: 'Evaluación rechazada',
        evaluacion
    });
});

// CERRAR PROCESO DE EVALUACIÓN
const cerrarProceso = catchError(async(req, res) => {
    const { id } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.rol;
    const { motivoCierre, cierreAnticipado } = req.body;

    const evaluacion = await EvaluacionCampo.findByPk(id, {
        include: [{
            model: EtapasFisiologicasCultivos,
            attributes: ['id', 'nombre', 'orden', 'esFinal'],
            through: { attributes: [] }
        }]
    });

    if (!evaluacion) {
        return res.status(404).json({ message: 'Evaluación no encontrada' });
    }

    if (evaluacion.estadoProceso === 'cerrado') {
        return res.status(400).json({ message: 'Proceso ya cerrado' });
    }

    if (cierreAnticipado) {
        // Cierre anticipado: solo administradores, comentario obligatorio
        if (userRole !== 'administrador') {
            return res.status(403).json({ message: 'Solo administradores pueden finalizar anticipadamente' });
        }
        if (!motivoCierre || !motivoCierre.trim()) {
            return res.status(400).json({ message: 'El comentario es obligatorio para finalización anticipada' });
        }
    } else {
        // Cierre normal: supervisores y administradores, requiere aprobación y etapa final
        if (!['supervisor', 'administrador'].includes(userRole)) {
            return res.status(403).json({ message: 'Sin permisos para cerrar procesos' });
        }
        if (evaluacion.estado !== 'aprobada') {
            return res.status(400).json({ message: 'Solo se cierran evaluaciones aprobadas' });
        }
        const etapaActual = evaluacion.etapasFisiologicasCultivos?.[0];
        if (!etapaActual?.esFinal) {
            return res.status(400).json({
                message: 'Solo se puede cerrar en etapa final',
                etapaActual: etapaActual?.nombre
            });
        }
    }

    await evaluacion.update({
        estadoProceso: 'cerrado',
        fechaCierre: new Date(),
        cierrePor: userId,
        motivoCierre: motivoCierre?.trim() || 'Proceso finalizado',
        cierreAnticipado: !!cierreAnticipado
    });

    const evaluacionActualizada = await EvaluacionCampo.findByPk(id, {
        include: [
            { model: Cliente, attributes: ['id', 'nombre', 'email'] },
            { model: Parcela, as: 'parcela', attributes: ['id', 'nombre'] },
            { model: User, as: 'usuarioCierre', attributes: ['id', 'nombre'] },
            { model: EtapasFisiologicasCultivos, through: { attributes: [] } }
        ]
    });

    const mensaje = cierreAnticipado ? 'Evaluación finalizada anticipadamente' : 'Proceso cerrado exitosamente';
    res.json({ message: mensaje, evaluacion: evaluacionActualizada });
});

// ACTUALIZAR VALORES DE PARÁMETROS EVALUADOS
const updateParametrosEvaluados = catchError(async(req, res) => {
    const { id } = req.params;
    const { parametros } = req.body; // [{ id: evaluacionParametroId, valor: nuevoValor }]

    if (!parametros || !Array.isArray(parametros) || parametros.length === 0) {
        return res.status(400).json({ message: 'Se requiere un array de parámetros con id y valor' });
    }

    const EvaluacionParametros = require('../models/EvaluacionParametros');

    // Verificar que la evaluación existe
    const evaluacion = await EvaluacionCampo.findByPk(id);
    if (!evaluacion) {
        return res.status(404).json({ message: 'Evaluación no encontrada' });
    }

    // Cargar definiciones de parámetros para recalcular estado
    const parametrosSuelo = await ParametroSueloModel.findAll();
    const parametrosArquitectura = await ParametroArquitecturaPlantaModel.findAll();

    const parametrosMap = {};
    parametrosSuelo.forEach(p => {
        parametrosMap[p.id] = { ...p.toJSON(), tipo: 'suelo' };
    });
    parametrosArquitectura.forEach(p => {
        parametrosMap[p.id] = { ...p.toJSON(), tipo: 'arquitectura' };
    });

    // Funciones de cálculo de estado
    const calcEstadoSuelo = (valor, param) => {
        const val = parseFloat(valor);
        if (val <= param.criticoBajo) return 'CRITICO_BAJO';
        else if (val >= param.aceptableBajoMin && val <= param.aceptableBajoMax) return 'ACEPTABLE_BAJO';
        else if (val >= param.optimoMin && val <= param.optimoMax) return 'OPTIMO';
        else if (val >= param.aceptableAltoMin && val <= param.aceptableAltoMax) return 'ACEPTABLE_ALTO';
        else if (val >= param.criticoAlto) return 'CRITICO_ALTO';
        else return 'FUERA_RANGO';
    };

    const calcEstadoArquitectura = (valor, param) => {
        const val = parseFloat(valor);

        // MÉTODO DETALLADO (5 zonas)
        if (param.metodo_evaluacion === 'detallado') {
            const criticoBajo = parseFloat(param.criticoBajo);
            const aceptableBajoMin = parseFloat(param.aceptableBajoMin);
            const aceptableBajoMax = parseFloat(param.aceptableBajoMax);
            const optimoMin = parseFloat(param.optimoMin);
            const optimoMax = parseFloat(param.optimoMax);
            const aceptableAltoMin = parseFloat(param.aceptableAltoMin);
            const aceptableAltoMax = parseFloat(param.aceptableAltoMax);
            const criticoAlto = parseFloat(param.criticoAlto);

            if (!isNaN(criticoBajo) && val <= criticoBajo) return 'CRITICO_BAJO';
            if (!isNaN(aceptableBajoMin) && !isNaN(aceptableBajoMax) && val >= aceptableBajoMin && val <= aceptableBajoMax) return 'ACEPTABLE_BAJO';
            if (!isNaN(optimoMin) && !isNaN(optimoMax) && val >= optimoMin && val <= optimoMax) return 'OPTIMO';
            if (!isNaN(aceptableAltoMin) && !isNaN(aceptableAltoMax) && val >= aceptableAltoMin && val <= aceptableAltoMax) return 'ACEPTABLE_ALTO';
            if (!isNaN(criticoAlto) && val >= criticoAlto) return 'CRITICO_ALTO';
            return 'FUERA_RANGO';
        }

        // MÉTODO SIMPLE (3 zonas) - default
        const min = parseFloat(param.valor_min);
        const max = parseFloat(param.valor_max);
        if (isNaN(min) || isNaN(max)) return 'FUERA_RANGO';
        if (val < min) return 'DEFICIENTE';
        if (val >= min && val <= max) return 'ACEPTABLE';
        if (val > max) return 'EXCELENTE';
        return 'FUERA_RANGO';
    };

    // Actualizar cada parámetro
    const actualizados = [];
    for (const { id: paramEvalId, valor } of parametros) {
        const registro = await EvaluacionParametros.findByPk(paramEvalId);
        if (!registro || registro.evaluacionId !== parseInt(id)) continue;

        const paramInfo = parametrosMap[registro.parametroId];
        let nuevoEstado = registro.estado;

        if (paramInfo) {
            if (paramInfo.tipo === 'suelo') {
                nuevoEstado = calcEstadoSuelo(valor, paramInfo);
            } else if (paramInfo.tipo === 'arquitectura') {
                nuevoEstado = calcEstadoArquitectura(valor, paramInfo);
            }
        }

        await registro.update({ valor, estado: nuevoEstado });
        actualizados.push({ id: paramEvalId, valor, estado: nuevoEstado, parametroId: registro.parametroId });
    }

    // Regenerar recomendaciones de parámetros críticos
    try {
        const evalId = parseInt(id);
        const todosParams = await EvaluacionParametros.findAll({ where: { evaluacionId: evalId } });
        const nombresMap = {};
        parametrosSuelo.forEach(p => { nombresMap[p.id] = p.nombre; });
        parametrosArquitectura.forEach(p => { nombresMap[p.id] = p.nombre; });

        await regenerarPorTipo(evalId, 'parametro_critico');
        await generarRecomendacionesParametrosCriticos(evalId, todosParams, nombresMap);
    } catch (err) {
        console.error('Error al regenerar recomendaciones de parámetros críticos:', err.message);
    }

    return res.json({ message: 'Parámetros actualizados', parametros: actualizados });
});

module.exports = {
    getAll,
    create,
    getOne,
    remove,
    update,
    cambiarEtapa,
    aprobar,
    rechazar,
    cerrarProceso,
    updateParametrosEvaluados
}