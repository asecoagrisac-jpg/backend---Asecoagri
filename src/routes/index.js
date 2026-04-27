const express = require('express');
const routerUser = require('./user.route');
const routerCultivos = require('./cultivos.route');
const routerParametroSuelo = require('./parametroSuelo.route');
const routerGrupoParametrosSuelo = require('./grupoParametrosSuelo.route');
const routerEtapaParametro = require('./etapaParametros.route');
const routerEtapasFisiologicas = require('./etapasFisiologicas.route');
const routerSubCategoriaProducto = require('./subCategoriaProducto.route');
const routerCategoriaProducto = require('./categoriaProducto.route');
const routeProducto = require('./producto.route');
const routerComposicionProducto = require('./composicionProducto.route');
const routerDetalleComposicionProducto = require('./detalleComposicionProducto.route');
const routerTipoProblemaFitosanitario = require('./tipoProblemasFitosanitario.route');
const routerParametroFitosanitario = require('./parametrosFitosanitario.route');
const routerParametroArquitecturaPlanta = require('./parametroArquitecturaPlanta.route');
const routerZona = require('./zona.route');
const routerCliente = require('./cliente.route');
const routerTipoSuelo = require('./tipoSuelo.route');
const routeParcela = require('./parcela.route');
const routerTipoVisita = require('./tipoVisita.route');
const routerProgramarVisita = require('./programarVisita.route');
const routerProblemasFitosanitariasEvaluacion = require('./problemasFitosanitariasEvaluacion.route');
const routerEvaluacionCampo = require('./evaluacionCampo.route');
const reouterTipoEvaluacion = require('./tipoEvaluacion.route');
const routerPlanFertilizacion = require('./planFertilizacion.route');
const routerRecomendacion = require('./recomendacion.route');
const routerFiles = require('./files.route');
const routerBackup = require('./backup.route');
const routerMigration = require('./migration.route'); // ⚠️ TEMPORAL - Eliminar después de usar
const router = express.Router();

// colocar las rutas aquí
router.use('/user',routerUser)
router.use('/cultivos',routerCultivos)
router.use('/parametroSuelo',routerParametroSuelo)
router.use('/grupoParametrosSuelo',routerGrupoParametrosSuelo)
router.use('/etapasParametros',routerEtapaParametro)
router.use('/etapasFisiologicas',routerEtapasFisiologicas)
//Catálogo de Productos
router.use('/subcategoriaProducto',routerSubCategoriaProducto)
router.use('/categoriaProducto',routerCategoriaProducto)
router.use('/producto',routeProducto)
router.use('/composicionProducto',routerComposicionProducto)
router.use('/detalleComposicionProducto',routerDetalleComposicionProducto)
//parametro fitosanitario
router.use('/tipoProblemasFitosanitario',routerTipoProblemaFitosanitario)
router.use('/parametroFitosanitario',routerParametroFitosanitario)
router.use('/parametroArquitecturaPlanta',routerParametroArquitecturaPlanta)
//Zona
router.use('/zona',routerZona)

//cliente
router.use('/clientes',routerCliente)
router.use('/tipoSuelo',routerTipoSuelo)
router.use('/parcela',routeParcela)
router.use('/tipoVisita',routerTipoVisita)
router.use('/programarVisita',routerProgramarVisita)

//Evaluacion Campo
router.use('/problemasFitosanitariasEvaluacion',routerProblemasFitosanitariasEvaluacion)
router.use('/evaluacionCampo',routerEvaluacionCampo)
router.use('/tipoEvaluacion',reouterTipoEvaluacion)
router.use('/planFertilizacion',routerPlanFertilizacion)
router.use('/recomendaciones',routerRecomendacion)

// Proxy para archivos de Wasabi
console.log('🔧 [ROUTER] Registrando ruta /files');
router.use('/files', routerFiles)

// Sistema de backup
console.log('🔧 [ROUTER] Registrando ruta /backup');
router.use('/backup', routerBackup)

// ⚠️ RUTA TEMPORAL DE MIGRACIÓN - Eliminar después de usar
console.log('🔧 [ROUTER] Registrando ruta /migration (TEMPORAL)');
router.use('/migration', routerMigration)

module.exports = router;