import { useCallback, useEffect, useRef, useState } from 'react'
import { api, estaPagado } from '../api/api'
import { fechaDe, VIGENCIA } from '../pedidos'

const MARGEN = 5 * 60 * 1000 // seguimos revisando un poco más, por si el aviso tarda
export const LIMITE = 100 // máximo de pedidos que entrega el backend

// Trae los pedidos, confirma pagos pendientes y avisa (una vez) cuando uno se paga
export function useCobros(alPagar) {
  const [pedidos, setPedidos] = useState(null)
  const [ahora, setAhora] = useState(() => Date.now())
  const [sinConexion, setSinConexion] = useState(false)
  const porAnunciar = useRef(new Set())
  const avisar = useRef(alPagar)
  const recargarRef = useRef(() => {})

  useEffect(() => {
    avisar.current = alPagar
  })

  useEffect(() => {
    let activo = true
    let timer
    let vuelta = 0

    async function revisar() {
      const mia = ++vuelta
      clearTimeout(timer)
      const vigente = () => activo && mia === vuelta
      try {
        const lista = await api.getPedidos(LIMITE)
        for (const p of lista) {
          const reciente = Date.now() - fechaDe(p).getTime() < VIGENCIA + MARGEN
          // Los cancelados también se revisan: el cliente pudo pagar de todos modos
          if (p.estado !== 'pagado' && reciente) {
            porAnunciar.current.add(p.cobro_id)
            try {
              if (estaPagado(await api.getCobro(p.cobro_id))) p.estado = 'pagado'
            } catch {
              /* lo intenta en la siguiente vuelta */
            }
            if (!vigente()) return
          }
          if (p.estado === 'pagado' && porAnunciar.current.delete(p.cobro_id)) avisar.current(p)
        }
        if (!vigente()) return
        setPedidos(lista)
        setSinConexion(false)
      } catch {
        if (vigente()) setSinConexion(true)
      }
      if (vigente()) {
        setAhora(Date.now())
        timer = setTimeout(revisar, 3000)
      }
    }

    recargarRef.current = revisar
    revisar()
    return () => {
      activo = false
      clearTimeout(timer)
    }
  }, [])

  const recargar = useCallback(() => recargarRef.current(), [])
  const vigilar = useCallback((cobroId) => porAnunciar.current.add(cobroId), [])

  return { pedidos, ahora, sinConexion, recargar, vigilar }
}
