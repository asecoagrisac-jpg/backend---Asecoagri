const Cultivos = require('./Cultivos');
const EtapasFisiologicasCultivos = require('./EtapasFisiologicasCultivos');
const ParametroSuelo = require('./ParametroSuelo');
const GrupoParametrosSuelo = require('./GrupoParametrosSuelo');
const EtapaParametro = require('./EtapaParametro');
const Productos = require('./Productos');
const Categorias = require('./CategoriasProductos');
const Subcategorias = require('./SubcategoriasProductos');
const Composicion = require('./ComposicionProducto');
const DetalleComposicion = require('./DetalleComposicionProducto');
const ParametrosFitosanitarios = require('./ParametrosFitosanitarios');
const ParametroArquitecturaPlanta = require('./ParametroArquitecturaPlanta');
const TipoProblemaFilosanitarios = require('./TipoProblemasFilosanitarios');
const Zona = require('./Zona');
const User = require('./User');
const Cliente = require('./Cliente');
const Parcela = require('./Parcela');
const TipoSuelo = require('./TipoSuelo');
const TipoVisita = require('./TipoVisita');
const ProgramarVisita = require('./ProgramarVisita');
const HistorialCambiosVisita = require('./HistorialCambiosVisita');
const EvaluacionCampo = require('./EvaluacionCampo');
const TipoEvaluacion = require('./TipoEvaluacion');
const ProblemasFitosanitariasEvaluacion = require('./ProblemasFitosanitariasEvaluacion');
const HistorialEtapasEvaluacion = require('./HistorialEtapasEvaluacion');
const ParametrosHistorialEtapa = require('./ParametrosHistorialEtapa');
const PlanFertilizacion = require('./PlanFertilizacion');
const FaseFertilizacion = require('./FaseFertilizacion');
const AplicacionProducto = require('./AplicacionProducto');
const ProblemaProducto = require('./ProblemaProducto');
const Recomendacion = require('./Recomendacion');

// GrupoParametrosSuelo (1) → (N) ParametroSuelo
GrupoParametrosSuelo.hasMany(ParametroSuelo, {
  foreignKey: 'grupoId',
  as: 'parametros'
});
ParametroSuelo.belongsTo(GrupoParametrosSuelo, {
  foreignKey: 'grupoId',
  as: 'grupo'
});

// Cultivo (1) → (N) Etapas
Cultivos.hasMany(EtapasFisiologicasCultivos, {
  foreignKey: 'tipoCultivoId',
  as: 'etapas',
  onDelete: 'CASCADE'
});
EtapasFisiologicasCultivos.belongsTo(Cultivos, {
  foreignKey: 'tipoCultivoId',
  as: 'cultivo'
});

// Etapa (1) → (N) EtapaParametros
EtapasFisiologicasCultivos.hasMany(EtapaParametro, {
  foreignKey: 'etapaId',
  as: 'parametros',
  onDelete: 'CASCADE'
});
EtapaParametro.belongsTo(EtapasFisiologicasCultivos, {
  foreignKey: 'etapaId',
  as: 'etapa'
});

// Producto - Categoría/Subcategoría
Categorias.hasMany(Subcategorias, {
  foreignKey: 'categoriaId',
  onDelete: 'CASCADE'
});
Subcategorias.belongsTo(Categorias, {
  foreignKey: 'categoriaId',
  onDelete: 'CASCADE'
});

Categorias.hasMany(Productos, { foreignKey: 'categoriaId' });
Subcategorias.hasMany(Productos, { foreignKey: 'subcategoriaId' });
Productos.belongsTo(Categorias, { foreignKey: 'categoriaId' });
Productos.belongsTo(Subcategorias, { foreignKey: 'subcategoriaId' });

// Producto - Composición (N:M)
Productos.belongsToMany(Composicion, {
    through: DetalleComposicion,
    foreignKey: 'productoId',
    as: 'composicionProductos'
});
Composicion.belongsToMany(Productos, {
    through: DetalleComposicion,
    foreignKey: 'composicionId',
    as: 'productos'
});
Categorias.hasMany(Composicion, { foreignKey: 'categoriaId', as: 'composiciones' });
Composicion.belongsTo(Categorias, { foreignKey: 'categoriaId', as: 'categoria' });

// Relaciones entre Cultivo y ParametrosFitosanitarios (muchos a muchos)
Cultivos.belongsToMany(ParametrosFitosanitarios, {
  through: 'cultivos_parametros_fitosanitarios',
  foreignKey: 'cultivoId',
  otherKey: 'parametroId',
  as: 'parametrosFitosanitarios'
});
ParametrosFitosanitarios.belongsToMany(Cultivos, {
  through: 'cultivos_parametros_fitosanitarios',
  foreignKey: 'parametroId',
  otherKey: 'cultivoId',
  as: 'cultivos'
});

// Relación entre ParametrosFitosanitarios y TipoProblemaFitosanitario
TipoProblemaFilosanitarios.hasMany(ParametrosFitosanitarios, {
  foreignKey: 'tipoProblemaId',
  as: 'parametros',
  onDelete: 'SET NULL'
});
ParametrosFitosanitarios.belongsTo(TipoProblemaFilosanitarios, {
  foreignKey: 'tipoProblemaId',
  as: 'tipoProblema'
});

// Relación entre ParametrosFitosanitarios y Productos (muchos a muchos)
ParametrosFitosanitarios.belongsToMany(Productos, {
  through: 'productos_recomendados', // tabla intermedia
  foreignKey: 'parametroId',
  otherKey: 'productoId',
  as: 'productosRecomendados'
});
Productos.belongsToMany(ParametrosFitosanitarios, {
  through: 'productos_recomendados',
  foreignKey: 'productoId',
  otherKey: 'parametroId',
  as: 'parametrosAsociados'
});

// NOTA: La relación User ↔ Zona ahora se maneja mediante el campo zonasIds (array)
// Ya no existe la relación directa con foreignKey 'zonaId'

// Un Usuario tiene muchos Clientes
User.hasMany(Cliente, {
  foreignKey: 'userId',
  as: 'clientes'
});

// Un Cliente pertenece a un Usuario
Cliente.belongsTo(User, {
  foreignKey: 'userId',
  as: 'usuario'
});

// 🧑‍🌾 Cliente (1) → (N) Parcelas
Cliente.hasMany(Parcela, { foreignKey: 'clienteId', as: 'parcelas' });
Parcela.belongsTo(Cliente, { foreignKey: 'clienteId', as: 'cliente' });

// 🌍 Zona (1) → (N) Parcelas (NUEVA RELACIÓN)
Zona.hasMany(Parcela, { 
  foreignKey: 'zonaId', 
  as: 'parcelas' 
});
Parcela.belongsTo(Zona, { 
  foreignKey: 'zonaId', 
  as: 'zona' 
});

// 🌱 TipoSuelo (1) → (N) Parcelas
TipoSuelo.hasMany(Parcela, { foreignKey: 'tipoSueloId', as: 'parcelas' });
Parcela.belongsTo(TipoSuelo, { foreignKey: 'tipoSueloId', as: 'tipoSuelo' });

// 🌾 Cultivos (N) ←→ (N) Parcelas con área
const { DataTypes } = require('sequelize');
const sequelize = require('../utils/connection');

// Definir tabla intermedia con columna area
const ParcelaCultivo = sequelize.define('ParcelaCultivo', {
  parcelaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'parcelas',
      key: 'id'
    }
  },
  cultivoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'cultivos',
      key: 'id'
    }
  },
  area: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Área en hectáreas de este cultivo en la parcela'
  }
}, {
  tableName: 'ParcelaCultivo',
  timestamps: true
});

Parcela.belongsToMany(Cultivos, {
  through: ParcelaCultivo,
  foreignKey: 'parcelaId',
  otherKey: 'cultivoId',
  as: 'cultivos'
});
Cultivos.belongsToMany(Parcela, {
  through: ParcelaCultivo,
  foreignKey: 'cultivoId',
  otherKey: 'parcelaId',
  as: 'parcelas'
});

// 📅 RELACIONES DE VISITAS

// Cliente (1) → (N) ProgramarVisita
Cliente.hasMany(ProgramarVisita, {
  foreignKey: 'clienteId',
  as: 'visitasProgramadas'
});
ProgramarVisita.belongsTo(Cliente, {
  foreignKey: 'clienteId',
  as: 'cliente'
});

// TipoVisita (1) → (N) ProgramarVisita
TipoVisita.hasMany(ProgramarVisita, {
  foreignKey: 'tipoVisitaId',
  as: 'visitasProgramadas'
});
ProgramarVisita.belongsTo(TipoVisita, {
  foreignKey: 'tipoVisitaId',
  as: 'tipoVisita'
});

// User (1) → (N) ProgramarVisita (promotorId)
User.hasMany(ProgramarVisita, {
  foreignKey: 'promotorId',
  as: 'visitasAsignadas'
});
ProgramarVisita.belongsTo(User, {
  foreignKey: 'promotorId',
  as: 'promotor'
});

// ProgramarVisita (1) → (N) HistorialCambiosVisita
ProgramarVisita.hasMany(HistorialCambiosVisita, {
  foreignKey: 'visitaId',
  as: 'historialCambios'
});
HistorialCambiosVisita.belongsTo(ProgramarVisita, {
  foreignKey: 'visitaId',
  as: 'visita'
});

// User (1) → (N) HistorialCambiosVisita
User.hasMany(HistorialCambiosVisita, {
  foreignKey: 'usuarioId',
  as: 'cambiosVisitasRealizados'
});
HistorialCambiosVisita.belongsTo(User, {
  foreignKey: 'usuarioId',
  as: 'usuario'
});

//evaluaciones
Cliente.hasMany(EvaluacionCampo, { foreignKey: 'clienteId' });
EvaluacionCampo.belongsTo(Cliente, { foreignKey: 'clienteId' });

TipoEvaluacion.hasMany(EvaluacionCampo, { foreignKey: 'tipoEvaluacionId' });
EvaluacionCampo.belongsTo(TipoEvaluacion, { foreignKey: 'tipoEvaluacionId' });

// Parcela (1) → (N) EvaluacionCampo
Parcela.hasMany(EvaluacionCampo, { foreignKey: 'parcelaId', as: 'evaluaciones' });
EvaluacionCampo.belongsTo(Parcela, { foreignKey: 'parcelaId', as: 'parcela' });

// ASOCIACIONES DE APROBACIÓN
// Usuario que crea la evaluación
User.hasMany(EvaluacionCampo, { foreignKey: 'creadoPor', as: 'evaluacionesCreadas' });
EvaluacionCampo.belongsTo(User, { foreignKey: 'creadoPor', as: 'creador' });

// Usuario que aprueba la evaluación
User.hasMany(EvaluacionCampo, { foreignKey: 'aprobadoPor', as: 'evaluacionesAprobadas' });
EvaluacionCampo.belongsTo(User, { foreignKey: 'aprobadoPor', as: 'aprobador' });

// Usuario que rechaza la evaluación
User.hasMany(EvaluacionCampo, { foreignKey: 'rechazadoPor', as: 'evaluacionesRechazadas' });
EvaluacionCampo.belongsTo(User, { foreignKey: 'rechazadoPor', as: 'rechazador' });

// Usuario que cierra proceso
User.hasMany(EvaluacionCampo, { foreignKey: 'cierrePor', as: 'evaluacionesCerradas' });
EvaluacionCampo.belongsTo(User, { foreignKey: 'cierrePor', as: 'usuarioCierre' });

EvaluacionCampo.belongsToMany(Cultivos, { through: 'EvaluacionCultivo' });
Cultivos.belongsToMany(EvaluacionCampo, { through: 'EvaluacionCultivo' });

EvaluacionCampo.belongsToMany(EtapasFisiologicasCultivos, { through: 'EvaluacionEtapas' });
EtapasFisiologicasCultivos.belongsToMany(EvaluacionCampo, { through: 'EvaluacionEtapas' });

// EvaluacionCampo (1) → (N) EvaluacionParametros
const EvaluacionParametros = require('./EvaluacionParametros');
EvaluacionCampo.hasMany(EvaluacionParametros, { 
  foreignKey: 'evaluacionId',
  as: 'parametrosEvaluacion' 
});
EvaluacionParametros.belongsTo(EvaluacionCampo, { 
  foreignKey: 'evaluacionId' 
});

// ParametroSuelo (1) → (N) EvaluacionParametros
// ELIMINADO: Esta asociación restrictiva impedía usar parámetros de arquitectura
// Se maneja manualmente en el controlador para permitir ambos tipos de parámetros

// TipoProblemaFilosanitarios (1) → (N) ProblemasFitosanitariasEvaluacion
TipoProblemaFilosanitarios.hasMany(ProblemasFitosanitariasEvaluacion, {
  foreignKey: 'tipoProblemaId',
  as: 'problemasEvaluacion',
  onDelete: 'CASCADE'
});
ProblemasFitosanitariasEvaluacion.belongsTo(TipoProblemaFilosanitarios, {
  foreignKey: 'tipoProblemaId',
  as: 'tipoProblema'
});

// ProblemasFitosanitariasEvaluacion (N) ←→ (N) Productos (con dosis)
ProblemasFitosanitariasEvaluacion.belongsToMany(Productos, {
  through: ProblemaProducto,
  foreignKey: 'problemaEvaluacionId',
  otherKey: 'productoId',
  as: 'productosRecomendados'
});
Productos.belongsToMany(ProblemasFitosanitariasEvaluacion, {
  through: ProblemaProducto,
  foreignKey: 'productoId',
  otherKey: 'problemaEvaluacionId',
  as: 'problemasAsociados'
});

// EvaluacionCampo (N) ←→ (N) ProblemasFitosanitariasEvaluacion
EvaluacionCampo.belongsToMany(ProblemasFitosanitariasEvaluacion, {
  through: 'EvaluacionProblema',
  foreignKey: 'evaluacionCampoId',
  otherKey: 'problemaEvaluacionId',
  as: 'problemasFitosanitarios'
});
ProblemasFitosanitariasEvaluacion.belongsToMany(EvaluacionCampo, {
  through: 'EvaluacionProblema',
  foreignKey: 'problemaEvaluacionId',
  otherKey: 'evaluacionCampoId',
  as: 'evaluacionesCampo'
});

// EvaluacionCampo (1) → (N) HistorialEtapasEvaluacion
EvaluacionCampo.hasMany(HistorialEtapasEvaluacion, {
  foreignKey: 'evaluacionId',
  as: 'historialEtapasRelacional'
});
HistorialEtapasEvaluacion.belongsTo(EvaluacionCampo, {
  foreignKey: 'evaluacionId',
  as: 'evaluacion'
});

// EtapasFisiologicasCultivos (1) → (N) HistorialEtapasEvaluacion
EtapasFisiologicasCultivos.hasMany(HistorialEtapasEvaluacion, {
  foreignKey: 'etapaId',
  as: 'historialEtapas'
});
HistorialEtapasEvaluacion.belongsTo(EtapasFisiologicasCultivos, {
  foreignKey: 'etapaId',
  as: 'etapa'
});

// User (1) → (N) HistorialEtapasEvaluacion
User.hasMany(HistorialEtapasEvaluacion, {
  foreignKey: 'usuarioCambioId',
  as: 'historialEtapas'
});
HistorialEtapasEvaluacion.belongsTo(User, {
  foreignKey: 'usuarioCambioId',
  as: 'usuarioCambio'
});

// HistorialEtapasEvaluacion (1) → (N) ParametrosHistorialEtapa
HistorialEtapasEvaluacion.hasMany(ParametrosHistorialEtapa, {
  foreignKey: 'historialEtapaId',
  as: 'parametros'
});
ParametrosHistorialEtapa.belongsTo(HistorialEtapasEvaluacion, {
  foreignKey: 'historialEtapaId',
  as: 'historialEtapa'
});

// NOTA: parametroId en ParametrosHistorialEtapa es polimórfico
// Puede referenciar a parametroSuelos (IDs 1-999) o parametroArquitecturaPlanta (IDs >= 1000)
// Por eso NO se define una FK directa - se maneja a nivel de aplicación

// 🌱 RELACIONES DE PLANES DE FERTILIZACIÓN

// EvaluacionCampo (1) → (1) PlanFertilizacion
EvaluacionCampo.hasOne(PlanFertilizacion, {
  foreignKey: 'evaluacionId',
  as: 'planFertilizacion'
});
PlanFertilizacion.belongsTo(EvaluacionCampo, {
  foreignKey: 'evaluacionId',
  as: 'evaluacion'
});

// PlanFertilizacion (1) → (N) FaseFertilizacion
PlanFertilizacion.hasMany(FaseFertilizacion, {
  foreignKey: 'planId',
  as: 'fases'
});
FaseFertilizacion.belongsTo(PlanFertilizacion, {
  foreignKey: 'planId',
  as: 'plan'
});

// FaseFertilizacion (1) → (N) AplicacionProducto
FaseFertilizacion.hasMany(AplicacionProducto, {
  foreignKey: 'faseId',
  as: 'aplicaciones'
});
AplicacionProducto.belongsTo(FaseFertilizacion, {
  foreignKey: 'faseId',
  as: 'fase'
});

// EvaluacionCampo (1) → (N) Recomendacion
EvaluacionCampo.hasMany(Recomendacion, {
  foreignKey: 'evaluacionId',
  as: 'recomendaciones'
});
Recomendacion.belongsTo(EvaluacionCampo, {
  foreignKey: 'evaluacionId',
  as: 'evaluacion'
});

// Recomendacion (N) → (1) Producto
Recomendacion.belongsTo(Productos, {
  foreignKey: 'productoId',
  as: 'producto'
});
Productos.hasMany(Recomendacion, {
  foreignKey: 'productoId',
  as: 'recomendaciones'
});

// AplicacionProducto (N) → (1) Producto
AplicacionProducto.belongsTo(Productos, {
  foreignKey: 'productoId',
  as: 'producto'
});
Productos.hasMany(AplicacionProducto, {
  foreignKey: 'productoId',
  as: 'aplicacionesFertilizacion'
});

module.exports = {
  Cultivo: Cultivos,
  EtapasFisiologicasCultivos,
  ParametroSuelo,
  GrupoParametrosSuelo,
  EtapaParametro,
  Producto: Productos,
  CategoriaProducto: Categorias,
  SubcategoriaProducto: Subcategorias,
  ComposicionProducto: Composicion,
  DetalleComposicionProducto: DetalleComposicion,
  ParametrosFitosanitarios,
  TipoProblemaFitosanitario: TipoProblemaFilosanitarios,
  Zona,
  User,
  Cliente,
  Parcela,
  TipoSuelo,
  TipoVisita,
  ProgramarVisita,
  HistorialCambiosVisita,
  EvaluacionCampo,
  TipoEvaluacion,
  ProblemasFitosanitariasEvaluacion,
  HistorialEtapasEvaluacion,
  ParametrosHistorialEtapa,
  PlanFertilizacion,
  FaseFertilizacion,
  AplicacionProducto,
  Recomendacion
};
