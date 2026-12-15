import { useEffect, useRef, useState } from 'react'

const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition

const ERRORES = {
  'not-allowed': 'Activa el permiso del micrófono o escribe.',
  'no-speech': 'No te escuché, inténtalo otra vez.',
  network: 'El reconocimiento de voz necesita internet.',
}

export function decir(texto) {
  if (!window.speechSynthesis) return
  const voz = new SpeechSynthesisUtterance(texto)
  voz.lang = 'es-MX'
  window.speechSynthesis.speak(voz) // se forman en fila: no se pisan los avisos
}

export function callar() {
  window.speechSynthesis?.cancel()
}

// Escucha una frase y la entrega a alTerminar
export function useVoz(alTerminar) {
  const [escuchando, setEscuchando] = useState(false)
  const [frase, setFrase] = useState('')
  const [error, setError] = useState(null)
  const microfono = useRef(null)
  const [hablando, setHablando] = useState(false)

  // Apaga el micrófono si se cambia de pantalla
  useEffect(() => () => microfono.current?.abort(), [])

  function escuchar() {
    if (escuchando) return microfono.current?.stop()

    callar() // para que el micrófono no escuche al propio celular
    setError(null)
    setFrase('')

    const rec = new Reconocimiento()
    rec.lang = 'es-MX'
    rec.interimResults = true
    let dicho = ''
    rec.onspeechstart = () => setHablando(true)
    rec.onspeechend = () => setHablando(false)
    rec.onresult = (e) => {
      setHablando(true)
      dicho = Array.from(e.results).map((r) => r[0].transcript).join('')
      setFrase(dicho)
    }
    rec.onerror = (e) => setError(ERRORES[e.error] ?? 'No pude usar el micrófono.')
    rec.onend = () => {
      setEscuchando(false)
      setHablando(false)
      if (dicho) alTerminar(dicho)
    }
    microfono.current = rec
    rec.start()
    setEscuchando(true)
  }

  return { disponible: Boolean(Reconocimiento), escuchando, hablando, frase, setFrase, error, setError, escuchar }
}
