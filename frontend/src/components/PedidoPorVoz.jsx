import { useState } from 'react'
import { formatoPesos } from '../formato'
import { interpretar } from '../voz'
import { callar, decir, useVoz } from '../useVoz'

export default function PedidoPorVoz({ productos, onAgregar }) {
  const [resultado, setResultado] = useState(null)
  const { disponible, escuchando, frase, setFrase, error, setError, escuchar } = useVoz(procesar)

  function procesar(texto) {
    const r = interpretar(texto, productos)
    setResultado(r)
    if (r.items.length) {
      const total = r.items.reduce((s, i) => s + i.cantidad * i.producto.precio, 0)
      const lista = r.items.map((i) => `${i.cantidad} ${i.producto.nombre}`).join(', ')
      callar()
      decir(`Entendí ${lista}. Son ${total} pesos. ¿Lo agrego?`)
    }
  }

  function tocarMicrofono() {
    if (!escuchando) setResultado(null)
    escuchar()
  }

  function enviar(e) {
    e.preventDefault()
    setError(null)
    if (frase.trim()) procesar(frase)
  }

  function confirmar() {
    resultado.items.forEach((i) => onAgregar(i.producto.id, i.cantidad))
    callar()
    setResultado(null)
    setFrase('')
  }

  return (
    <section className="tarjeta voz">
      {disponible && (
        <button
          type="button"
          className={`btn-voz ${escuchando ? 'activo' : ''}`}
          onClick={tocarMicrofono}
        >
          <span className="micro" aria-hidden="true">🎤</span>
          {escuchando ? 'Te escucho… toca para terminar' : 'Toca y pide hablando'}
        </button>
      )}

      <form className="voz-texto" onSubmit={enviar}>
        <input
          value={frase}
          onChange={(e) => setFrase(e.target.value)}
          placeholder="O escribe tu pedido"
          aria-label="Tu pedido"
        />
        <button type="submit" className="btn-agregar">Listo</button>
      </form>

      {error && <p className="estado error">{error}</p>}

      <div aria-live="polite">
        {resultado && resultado.items.length === 0 && (
          <p className="estado">No encontré productos del menú. Intenta de nuevo.</p>
        )}
        {resultado && resultado.items.length > 0 && (
          <>
            <ul className="voz-lista">
              {resultado.items.map((i) => (
                <li key={i.producto.id}>
                  <span>{i.cantidad} × {i.producto.nombre}</span>
                  <strong>{formatoPesos(i.cantidad * i.producto.precio)}</strong>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-principal centrado" onClick={confirmar}>
              Agregar al pedido
            </button>
          </>
        )}
        {resultado && resultado.noEntendido.length > 0 && (
          <p className="voz-aviso">No agregué: “{resultado.noEntendido.join('”, “')}”</p>
        )}
      </div>
    </section>
  )
}
