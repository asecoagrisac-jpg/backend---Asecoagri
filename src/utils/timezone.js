const TIMEZONE = 'America/Lima';

const getNowLima = () => {
  return new Date();
};

const formatDateTimeLima = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleString('es-PE', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const generarComentarioAutomatico = (accion, usuario, datos = {}) => {
  const fecha = formatDateTimeLima(new Date());
  const nombreUsuario = usuario?.nombre || 'Usuario';

  let descripcionAccion = '';
  switch (accion) {
    case 'creacion':
      descripcionAccion = 'creó la visita';
      break;
    case 'cambio_estado':
      descripcionAccion = `cambió estado a "${datos.estadoNuevo}"`;
      break;
    case 'reprogramacion':
      descripcionAccion = `reprogramó la visita para ${datos.nuevaFecha} a las ${datos.nuevaHora}`;
      break;
    case 'asignacion':
      descripcionAccion = `asignó la visita a ${datos.promotorNombre || 'promotor'}`;
      break;
    default:
      descripcionAccion = 'modificó la visita';
  }

  return `${nombreUsuario} ${descripcionAccion} - ${fecha}`;
};

module.exports = {
  TIMEZONE,
  getNowLima,
  formatDateTimeLima,
  generarComentarioAutomatico
};
