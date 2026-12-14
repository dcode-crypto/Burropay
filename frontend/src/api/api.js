const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Error ${res.status}: ${text}`)
  }
  return res.json()
}

export const api = {
  getProductos: () => request('/productos'),
  crearProducto: (datos) =>
    request('/productos', { method: 'POST', body: JSON.stringify(datos) }),
  actualizarProducto: (id, cambios) =>
    request(`/productos/${id}`, { method: 'PATCH', body: JSON.stringify(cambios) }),
  getPedidos: () => request('/pedidos'),
  crearPedido: (items) =>
    request('/pedidos', { method: 'POST', body: JSON.stringify({ items }) }),
  getCobro: (id) => request(`/cobros/${id}`),
  simularPago: (id) => request(`/dev/pagar/${id}`, { method: 'POST' }),
  qrUrl: (id) => `${BASE}/cobros/${id}/qr.png`,
}

// Revisa si un cobro ya está pagado
export function estaPagado(cobro) {
  if (!cobro) return false
  if (cobro.pagado === true) return true
  if (cobro.fecha_pago || cobro.pagado_en) return true
  const estado = String(cobro.estado ?? cobro.status ?? '').toLowerCase()
  return ['pagado', 'pagada', 'paid'].includes(estado)
}