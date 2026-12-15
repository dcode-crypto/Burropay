import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatoPesos } from '../formato'
import { estadoDe, ESTADOS, fechaDe } from '../pedidos'

const hora = (p) => fechaDe(p).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })

export default function Pedidos({ pedidos, ahora, dictados, onVerQr, onCancelar }) {
  const [filtro, setFiltro] = useState('todos')
  const conEstado = (pedidos ?? []).map((p) => ({ ...p, vista: estadoDe(p, ahora) }))
  const visibles = conEstado.filter((p) => filtro === 'todos' || p.vista === filtro).slice(0, 30)

  return (
    <section className="pedidos">
      <h2 className="seccion">Pedidos</h2>
      <div className="filtros">
        {[['todos', 'Todos'], ...Object.entries(ESTADOS)].map(([valor, texto]) => (
          <button key={valor} type="button" className={filtro === valor ? 'activo' : ''} aria-pressed={filtro === valor} onClick={() => setFiltro(valor)}>
            {texto}
            <span>{valor === 'todos' ? conEstado.length : conEstado.filter((p) => p.vista === valor).length}</span>
          </button>
        ))}
      </div>

      {pedidos === null && <div className="pedido esqueleto" />}
      {pedidos !== null && visibles.length === 0 && (
        <p className="vacio">No hay pedidos aquí. Dicta uno con el micrófono.</p>
      )}

      <ul className="lista-pedidos">
        {visibles.map((p) => (
          <li key={p.pedido_id} className={`pedido es-${p.vista}`}>
            <div className="pedido-top">
              <strong>Pedido #{p.pedido_id}</strong>
              <span className={`chip es-${p.vista}`}>{ESTADOS[p.vista]}</span>
            </div>
            <ul className="pedido-items">
              {(p.items ?? []).map((i) => (
                <li key={`${i.nombre}-${i.notas}`}>
                  {i.cantidad}× {i.nombre}
                  {i.notas && <em className="nota-pedido">{i.notas}</em>}
                </li>
              ))}
            </ul>
            {dictados[p.cobro_id] && <p className="pedido-dictado">“{dictados[p.cobro_id]}”</p>}
            <div className="pedido-bottom">
              <time>{hora(p)}</time>
              <strong>{formatoPesos(p.total)}</strong>
            </div>
            <div className="acciones">
              {(p.vista === 'esperando' || p.vista === 'pendiente') && (
                <button type="button" className="btn btn-suave" onClick={() => onCancelar(p)}>Cancelar pedido</button>
              )}
              {p.vista === 'esperando' && (
                <button type="button" className="btn btn-rosa" onClick={() => onVerQr(p)}>Mostrar QR</button>
              )}
              {p.vista === 'pagado' && (
                <Link className="btn btn-contorno" to={`/comprobante/${p.cobro_id}`}>Comprobante</Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
