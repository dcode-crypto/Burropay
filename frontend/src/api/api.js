import { guardarSesion, leerSesion } from '../sesion'

const BASE = '/api'

async function request(path, options = {}) {
  const token = leerSesion()?.token
  const res = await fetch(BASE + path, {
    headers: {
      ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...options,
  })
  // La sesión venció: regresa a la pantalla de entrada
  if (res.status === 401 && path !== '/login') guardarSesion(null)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Error ${res.status}: ${text}`)
  }
  return res.json()
}

export const api = {
  login: (usuario, contrasenia) =>
    request('/login', { method: 'POST', body: JSON.stringify({ usuario, contrasenia }) }),
  getProductos: () => request('/productos'),
  crearProducto: (datos) =>
    request('/productos', { method: 'POST', body: JSON.stringify(datos) }),
  actualizarProducto: (id, cambios) =>
    request(`/productos/${id}`, { method: 'PATCH', body: JSON.stringify(cambios) }),
  subirFoto: (id, imagen) => {
    const datos = new FormData()
    datos.append('archivo', imagen, 'foto.jpg')
    return request(`/productos/${id}/foto`, { method: 'POST', body: datos })
  },
  quitarFoto: (id) => request(`/productos/${id}/foto`, { method: 'DELETE' }),
  getPedidos: (limite = 20) => request(`/pedidos?limite=${limite}`),
  crearPedido: (items) =>
    request('/pedidos', { method: 'POST', body: JSON.stringify({ items }) }),
  cancelarPedido: (id) => request(`/pedidos/${id}/cancelar`, { method: 'POST' }),
  getCobro: (id) => request(`/cobros/${id}`),
  simularPago: (id) => request(`/dev/pagar/${id}`, { method: 'POST' }),
  qrUrl: (id) => `${BASE}/cobros/${id}/qr.png`,
}

// Revisa si un cobro ya está pagado
export const urlFoto = (foto) => `${BASE}/fotos/${foto}`

export function estaPagado(cobro) {
  if (!cobro) return false
  if (cobro.pagado === true) return true
  if (cobro.fecha_pago || cobro.pagado_en) return true
  const estado = String(cobro.estado ?? cobro.status ?? '').toLowerCase()
  return ['pagado', 'pagada', 'paid'].includes(estado)
}