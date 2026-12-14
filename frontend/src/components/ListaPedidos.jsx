import { useEffect, useState } from 'react'
import { api } from '../api/api'
import { formatoPesos } from '../formato'

// El backend manda la fecha en hora UTC; la pasamos a hora local
function hora(texto) {
  const fecha = new Date(texto.endsWith('Z') ? texto : texto + 'Z')
  return fecha.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
}

export default function ListaPedidos() {
  const [pedidos, setPedidos] = useState([])
  const [error, setError] = useState(null)

  // Revisa pedidos nuevos cada 5 segundos
  useEffect(() => {
    let activo = true
    function cargar() {
      api.getPedidos()
        .then((p) => {
          if (activo) {
            setPedidos(p)
            setError(null)
          }
        })
        .catch(() => {
          if (activo) setError('No se pudieron cargar los pedidos.')
        })
    }
    cargar()
    const timer = setInterval(cargar, 5000)
    return () => {
      activo = false
      clearInterval(timer)
    }
  }, [])

  return (
    <section>
      <h2 className="subtitulo">Pedidos recientes</h2>
      {error && <p className="estado error">{error}</p>}
      {pedidos.length === 0 && !error && <p className="estado">Aún no hay pedidos.</p>}

      <ul className="lista-pedidos">
        {pedidos.map((p) => {
          const pagado = p.estado === 'pagado'
          return (
            <li key={p.pedido_id} className="pedido">
              <div className="pedido-top">
                <strong>Pedido #{p.pedido_id}</strong>
                <span className={`chip ${pagado ? 'chip-ok' : 'chip-pendiente'}`}>
                  {pagado ? 'Pagado' : p.estado}
                </span>
              </div>
              <p className="pedido-resumen">{p.resumen}</p>
              <div className="pedido-bottom">
                <span>{hora(p.creado_en)}</span>
                <strong>{formatoPesos(p.total)}</strong>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}