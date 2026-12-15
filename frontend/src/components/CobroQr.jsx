import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import { fechaDe, VIGENCIA } from '../pedidos'

// Ventana del cobro: muestra el QR y cambia a confirmación cuando se paga
export default function CobroQr({ pedido, pagado, onCerrar }) {
  const [ahora, setAhora] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setAhora(Date.now()), 1000)
    const tecla = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', tecla)
    }
  }, [onCerrar])

  const restan = Math.max(0, VIGENCIA - (ahora - (pedido.creado_en ? fechaDe(pedido).getTime() : pedido.creado)))
  const segundos = Math.floor(restan / 1000)
  const reloj = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`

  return (
    <div className="velo centrado" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Cobro del pedido ${pedido.pedido_id}`} onClick={(e) => e.stopPropagation()}>
        <p className="modal-pedido">Pedido #{pedido.pedido_id}</p>
        <p className="monto">{formatoPesos(Number(pedido.total))}</p>
        {pagado ? (
          <>
            <div className="check">✓</div>
            <h2>Pago confirmado</h2>
            <Link className="btn btn-contorno" to={`/comprobante/${pedido.cobro_id}`}>Ver comprobante</Link>
          </>
        ) : restan === 0 ? (
          <p className="vacio error">Este QR venció. Cancela el pedido y genera uno nuevo.</p>
        ) : (
          <>
            <img className="qr" src={api.qrUrl(pedido.cobro_id)} alt="Código QR CoDi para pagar" />
            <p className="modal-resumen">{pedido.resumen}</p>
            <p className="esperando"><span className="punto" /> Esperando pago, vence en {reloj}</p>
            {import.meta.env.DEV && (
              <button type="button" className="btn-dev" onClick={() => api.simularPago(pedido.cobro_id).catch(() => {})}>
                Simular pago (solo pruebas)
              </button>
            )}
          </>
        )}
        <button type="button" className="btn btn-verde grande" onClick={onCerrar}>
          {pagado ? 'Siguiente pedido' : 'Ocultar QR'}
        </button>
      </div>
    </div>
  )
}
