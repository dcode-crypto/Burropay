// Micrófono, ondas, transcripción y cuadro para escribir
export default function Asistente({ voz, titulo, ayuda, ejemplos = [], ocupado, onTexto, onTocar, children }) {
  const estado = ocupado ? 'procesando' : voz.hablando ? 'hablando' : voz.escuchando ? 'escuchando' : 'listo'
  const leyenda = {
    listo: voz.disponible ? 'Toca el micrófono y habla' : 'Escribe tu pedido (este navegador no tiene voz)',
    escuchando: 'Te escucho…',
    hablando: 'Te escucho…',
    procesando: 'Un momento…',
  }[estado]

  function enviar(e) {
    e.preventDefault()
    if (voz.frase.trim()) onTexto(voz.frase)
  }

  return (
    <section className={`asistente ${estado}`}>
      <h2>{titulo}</h2>
      <p className="asistente-ayuda">{ayuda}</p>

      <div className="asistente-escena">
        <Ondas />
        {voz.disponible && (
          <button
            type="button"
            className="micro"
            onClick={onTocar ?? voz.escuchar}
            disabled={ocupado}
            aria-label={voz.escuchando ? 'Terminar de hablar' : 'Hablar'}
            aria-pressed={voz.escuchando}
          >
            {voz.escuchando ? <span className="micro-alto" /> : <IconoMicro />}
          </button>
        )}
        <Ondas />
      </div>

      <p className="asistente-leyenda" role="status">{leyenda}</p>
      <p className={`transcripcion ${voz.frase ? '' : 'vacia'}`} aria-live="polite">
        {voz.frase ? `“${voz.frase}”` : ''}
      </p>
      {voz.error && <p className="asistente-error">{voz.error}</p>}

      <form className="asistente-texto" onSubmit={enviar}>
        <input value={voz.frase} onChange={(e) => voz.setFrase(e.target.value)} placeholder="O escríbelo aquí" aria-label="Pedido" />
        <button type="submit" disabled={ocupado}>Enviar</button>
      </form>

      {ejemplos.length > 0 && (
        <div className="ejemplos">
          {ejemplos.map((t) => (
            <button key={t} type="button" disabled={ocupado} onClick={() => { voz.setFrase(t); onTexto(t) }}>
              {t}
            </button>
          ))}
        </div>
      )}
      {children}
    </section>
  )
}

function Ondas() {
  return (
    <div className="ondas" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} style={{ '--i': i }} />
      ))}
    </div>
  )
}

function IconoMicro() {
  return (
    <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </svg>
  )
}
