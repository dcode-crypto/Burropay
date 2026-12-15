import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, estaPagado } from '../api/api'
import { formatoPesos } from '../formato'

export default function Comprobante() {
  const { cobroId } = useParams()
  const [respuesta, setRespuesta] = useState(null) // { id, cobro } o { id, error }
  const [intento, setIntento] = useState(0)
  const [fecha] = useState(() => new Date())

  useEffect(() => {
    let activo = true
    api.getCobro(cobroId)
      .then((cobro) => activo && setRespuesta({ id: cobroId, cobro }))
      .catch(() => activo && setRespuesta({ id: cobroId, error: true }))
    return () => {
      activo = false
    }
  }, [cobroId, intento])

  const actual = respuesta?.id === cobroId ? respuesta : null
  const cobro = actual?.cobro

  if (!estaPagado(cobro)) {
    return (
      <main className="pagina">
        <div className="comprobante">
          {!actual && <h1>Verificando pago…</h1>}
          {actual?.error && (
            <>
              <h1>No pudimos verificar el pago</h1>
              <p className="sub">Esta pantalla no es un comprobante.</p>
            </>
          )}
          {cobro && (
            <>
              <h1>{cobro.estado === 'cancelado' ? 'Pedido cancelado' : 'Pago pendiente'}</h1>
              <p className="sub">No hemos recibido este pago. No entregues el pedido.</p>
              {cobro.estado !== 'cancelado' && <Link to={`/pago/${cobroId}`} className="btn btn-contorno">Ver QR</Link>}
            </>
          )}
          {actual && (
            <button type="button" className="btn btn-suave" onClick={() => { setRespuesta(null); setIntento((n) => n + 1) }}>
              Volver a verificar
            </button>
          )}
          <Link to="/" className="btn btn-suave">Volver al panel</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="pagina">
      <div className="comprobante">
        <div className="check">✓</div>
        <h1>¡Pago recibido!</h1>
        <p className="sub">Muéstrale esta pantalla al encargado para recibir tu pedido.</p>

        <dl>
          <div><dt>Folio</dt><dd>{cobroId}</dd></div>
          <div><dt>Monto</dt><dd>{formatoPesos(Number(cobro.monto))}</dd></div>
          <div><dt>Fecha</dt><dd>{fecha.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
          <div><dt>Estado</dt><dd className="pagado">PAGADO</dd></div>
        </dl>

        <Link to="/" className="btn btn-contorno">Volver al panel</Link>
      </div>
    </main>
  )
}