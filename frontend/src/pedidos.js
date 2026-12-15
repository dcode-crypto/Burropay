export const VIGENCIA = 15 * 60 * 1000 // el QR de Pey vence a los 15 minutos

// El backend manda la fecha en UTC
export const fechaDe = (p) => new Date(p.creado_en.endsWith('Z') ? p.creado_en : p.creado_en + 'Z')

export const ESTADOS = {
  esperando: 'Esperando pago',
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  cancelado: 'Cancelado',
}

// "Esperando pago" = QR vigente. "Pendiente" = el QR venció y nadie pagó.
export function estadoDe(p, ahora) {
  if (p.estado === 'pagado' || p.estado === 'cancelado') return p.estado
  return ahora - fechaDe(p).getTime() < VIGENCIA ? 'esperando' : 'pendiente'
}

// Lo que se dictó en cada pedido se guarda solo en este dispositivo
const LLAVE = 'burropay-dictados'

export function leerDictados() {
  try {
    return JSON.parse(localStorage.getItem(LLAVE)) ?? {}
  } catch {
    return {}
  }
}

export function guardarDictado(cobroId, texto) {
  if (!texto) return
  try {
    const todos = Object.entries(leerDictados()).slice(-99)
    localStorage.setItem(LLAVE, JSON.stringify(Object.fromEntries([...todos, [cobroId, texto]])))
  } catch {
    /* sin almacenamiento, solo no se muestra después */
  }
}
