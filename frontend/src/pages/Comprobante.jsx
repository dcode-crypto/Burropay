import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/api'
import { formatoPesos } from '../formato'

export default function Comprobante() {
  const { cobroId } = useParams()
  const [cobro, setCobro] = useState(null)
  const [fecha] = useState(() => new Date())

  useEffect(() => {
    api.getCobro(cobroId).then(setCobro).catch(() => {})
  }, [cobroId])

  return (
    <main className="pagina">
      <div className="comprobante">
        <div className="check">✓</div>
        <h1>¡Pago recibido!</h1>
        <p className="sub">Muéstrale esta pantalla al encargado para recibir tu pedido.</p>

        <dl>
          <div><dt>Folio</dt><dd>{cobroId}</dd></div>
          <div><dt>Monto</dt><dd>{cobro ? formatoPesos(Number(cobro.monto)) : '…'}</dd></div>
          <div><dt>Fecha</dt><dd>{fecha.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
          <div><dt>Estado</dt><dd className="pagado">PAGADO</dd></div>
        </dl>

        <Link to="/" className="btn-secundario">Volver al menú</Link>
      </div>
    </main>
  )
}