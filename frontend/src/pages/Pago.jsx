import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { api, estaPagado } from '../api/api'
import { formatoPesos } from '../formato'

export default function Pago() {
  const { cobroId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [cobro, setCobro] = useState(null)
  const [simulando, setSimulando] = useState(false)
  const [modoReal, setModoReal] = useState(false)

  // Pregunta al backend cada 3 segundos si ya se pagó
  useEffect(() => {
    let activo = true
    async function revisar() {
      try {
        const c = await api.getCobro(cobroId)
        if (!activo) return
        setCobro(c)
        if (estaPagado(c)) navigate(`/comprobante/${cobroId}`, { replace: true })
      } catch {
        /* si falla, lo intenta en la siguiente vuelta */
      }
    }
    revisar()
    const timer = setInterval(revisar, 3000)
    return () => {
      activo = false
      clearInterval(timer)
    }
  }, [cobroId, navigate])

  async function simular() {
    setSimulando(true)
    try {
      const c = await api.simularPago(cobroId)
      if (estaPagado(c)) navigate(`/comprobante/${cobroId}`, { replace: true })
    } catch {
      // Con Pey real no existe /dev/pagar: ocultamos el botón
      setModoReal(true)
    } finally {
      setSimulando(false)
    }
  }

  const monto = cobro?.monto ?? state?.total

  return (
    <main className="pagina">
      <div className="tarjeta-pago">
        <p className="etiqueta">Total a pagar</p>
        <p className="monto">{monto != null ? formatoPesos(Number(monto)) : '…'}</p>

        {cobro?.estado === 'cancelado' ? (
          <p className="vacio error">Este pedido se canceló. No pagues este QR.</p>
        ) : (
          <img className="qr" src={api.qrUrl(cobroId)} alt="Código QR CoDi para pagar" />
        )}

        <ol className="instrucciones">
          <li>Abre la app de tu banco.</li>
          <li>Elige pagar con CoDi y escanea el código.</li>
          <li>Autoriza el pago.</li>
        </ol>

        {cobro?.estado !== 'cancelado' && <p className="esperando"><span className="punto" /> Esperando tu pago…</p>}
      </div>

      {import.meta.env.DEV && !modoReal && (
        <button className="btn-dev" onClick={simular} disabled={simulando}>
          {simulando ? 'Simulando…' : 'Simular pago (solo pruebas)'}
        </button>
      )}
    </main>
  )
}