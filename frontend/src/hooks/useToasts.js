import { useCallback, useState } from 'react'

let siguiente = 0

export function useToasts() {
  const [toasts, setToasts] = useState([])
  const notificar = useCallback((texto, tipo = 'ok') => {
    const id = ++siguiente
    setToasts((t) => [...t.slice(-2), { id, texto, tipo }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])
  return { toasts, notificar }
}
