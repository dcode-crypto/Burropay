import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, estaPagado } from '../api/api'
import { formatoPesos } from '../formato'
import { comando, interpretar } from '../voz'
import { callar, decir, useVoz } from '../useVoz'

const VIGENCIA = 15 * 60 * 1000 // el QR de Pey vence a los 15 minutos
const MARGEN = 5 * 60 * 1000 // seguimos revisando un poco más, por si el aviso tarda
const LIMITE = 100 // máximo de pedidos que entrega el backend

// El backend manda la fecha en UTC
const fechaDe = (p) => new Date(p.creado_en.endsWith('Z') ? p.creado_en : p.creado_en + 'Z')
const edad = (p) => Date.now() - fechaDe(p).getTime()
const pesosHablados = (n) => `${Number(n)} ${Number(n) === 1 ? 'peso' : 'pesos'}`

export default function ManosLibres() {
  const [productos, setProductos] = useState([])
  const [pedido, setPedido] = useState(null) // lo que se entendió y falta cobrar
  const [qr, setQr] = useState(null) // cobro que se está mostrando
  const [pendientes, setPendientes] = useState([])
  const [aviso, setAviso] = useState(null)
  const [cobrando, setCobrando] = useState(false)
  const [sinConexion, setSinConexion] = useState(false)
  const ocupado = useRef(false) // evita cobrar dos veces lo mismo
  const porAnunciar = useRef(new Map()) // cobro_id -> pedido que esperamos que se pague
  const voz = useVoz(procesar)

  useEffect(() => {
    api.getProductos().then(setProductos).catch(() => setAviso('No pudimos cargar el menú.'))
  }, [])

  // Mantiene la pantalla encendida (si el navegador lo permite)
  useEffect(() => {
    let candado
    let salio = false
    async function pedir() {
      try {
        const nuevo = await navigator.wakeLock?.request('screen')
        if (salio) nuevo?.release()
        else candado = nuevo
      } catch {
        /* no es indispensable */
      }
    }
    const alVolver = () => document.visibilityState === 'visible' && pedir()
    pedir()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      salio = true
      candado?.release()
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [])

  // Revisa los cobros pendientes y anuncia los que se paguen
  useEffect(() => {
    let activo = true
    let timer

    function anunciar(p) {
      porAnunciar.current.delete(p.cobro_id)
      const texto = `Pagado, ${pesosHablados(p.total)}, pedido ${p.pedido_id}`
      decir(texto)
      navigator.vibrate?.(300)
      setAviso(`✓ ${texto}`)
      setQr((actual) => (actual?.cobro_id === p.cobro_id ? null : actual))
    }

    async function revisar() {
      try {
        const lista = await api.getPedidos(LIMITE)
        const esperando = []
        for (const p of lista) {
          let pagado = p.estado === 'pagado'
          if (!pagado && edad(p) < VIGENCIA + MARGEN) {
            try {
              pagado = estaPagado(await api.getCobro(p.cobro_id))
            } catch {
              /* lo intenta en la siguiente vuelta */
            }
            if (!activo) return
            if (!pagado) {
              porAnunciar.current.set(p.cobro_id, p)
              esperando.push(p)
            }
          }
          // Solo se anuncia si lo vimos pendiente en esta sesión
          if (pagado && porAnunciar.current.has(p.cobro_id)) anunciar(p)
        }
        if (!activo) return
        setPendientes(esperando)
        setSinConexion(false)
      } catch {
        if (activo) setSinConexion(true)
      }
      if (activo) timer = setTimeout(revisar, 3000)
    }

    revisar()
    return () => {
      activo = false
      clearTimeout(timer)
    }
  }, [])

  async function cobrar(items) {
    if (ocupado.current) return
    ocupado.current = true
    setCobrando(true)
    setAviso(null)
    try {
      const r = await api.crearPedido(
        items.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad })),
      )
      const nuevo = { ...r, items }
      porAnunciar.current.set(r.cobro_id, nuevo)
      setQr(nuevo)
      setPedido(null)
      voz.setFrase('')
      const lista = items.map((i) => `${i.cantidad} ${i.producto.nombre}`).join(', ')
      decir(`${lista}. Son ${pesosHablados(r.total)}.`)
    } catch {
      setPedido({ items, noEntendido: [] })
      setAviso('No pudimos generar el cobro, intenta de nuevo.')
      decir('No pude generar el cobro')
    } finally {
      ocupado.current = false
      setCobrando(false)
    }
  }

  async function corte() {
    try {
      const lista = await api.getPedidos(LIMITE)
      const hoy = new Date().toDateString()
      const deHoy = lista.filter((p) => fechaDe(p).toDateString() === hoy)
      const pagados = deHoy.filter((p) => p.estado === 'pagado')
      const total = pagados.reduce((s, p) => s + Math.round(p.total * 100), 0) / 100
      // Si todos los que llegaron son de hoy, puede haber más que no vemos
      const alMenos = lista.length === LIMITE && deHoy.length === LIMITE ? 'al menos ' : ''
      const texto = `Hoy llevas ${alMenos}${pesosHablados(total)} en ${pagados.length} ${
        pagados.length === 1 ? 'pedido pagado' : 'pedidos pagados'
      }`
      setAviso(texto)
      decir(texto)
    } catch {
      setAviso('No pude consultar las ventas.')
      decir('No pude consultar las ventas')
    }
  }

  function procesar(dicho) {
    const orden = comando(dicho)
    setAviso(null)
    if (orden.tipo === 'corte') return corte()

    const r = interpretar(orden.resto, productos)

    // "cóbrale" solo, después de haber dictado el pedido
    if (orden.cobrar && !r.items.length && !r.noEntendido.length && pedido?.items.length) {
      return cobrar(pedido.items)
    }

    setQr(null)
    if (!r.items.length) {
      setPedido(null)
      setAviso('No encontré productos del menú.')
      return decir('No entendí el pedido')
    }
    // Con algo sin entender no se cobra solo: hay que confirmar
    if (orden.cobrar && !r.noEntendido.length) return cobrar(r.items)

    setPedido(r)
    decir(r.noEntendido.length ? 'Revisa el pedido antes de cobrar' : 'Di cóbrale, o toca cobrar')
  }

  function enviar(e) {
    e.preventDefault()
    if (voz.frase.trim()) procesar(voz.frase)
  }

  async function simular() {
    try {
      await api.simularPago(qr.cobro_id)
    } catch {
      setAviso('La simulación solo funciona en modo falso.')
    }
  }

  const total = pedido?.items.reduce((s, i) => s + i.cantidad * i.producto.precio, 0)

  return (
    <main className="pagina">
      <Link to="/vendedor" className="volver">← Panel del vendedor</Link>
      <h1 className="titulo">Manos libres</h1>

      {voz.disponible && (
        <button
          type="button"
          className={`btn-voz ${voz.escuchando ? 'activo' : ''}`}
          onClick={voz.escuchar}
          disabled={cobrando || productos.length === 0}
        >
          <span className="micro" aria-hidden="true">🎤</span>
          {voz.escuchando ? 'Te escucho… toca para terminar' : 'Toca y habla'}
        </button>
      )}
      <p className="voz-ayuda">“Dos de pastor y una horchata, cóbrale” · “¿Cuánto llevo hoy?”</p>

      <form className="voz-texto" onSubmit={enviar}>
        <input value={voz.frase} onChange={(e) => voz.setFrase(e.target.value)} placeholder="O escríbelo" aria-label="Orden" />
        <button type="submit" className="btn-agregar" disabled={cobrando || productos.length === 0}>Listo</button>
      </form>

      {voz.error && <p className="estado error">{voz.error}</p>}
      {sinConexion && <p className="estado error">Sin conexión: no se pueden confirmar pagos.</p>}
      <div aria-live="assertive">{aviso && <p className="voz-anuncio">{aviso}</p>}</div>
      {cobrando && <p className="estado">Generando cobro…</p>}

      {pedido && (
        <section className="tarjeta">
          <ul className="voz-lista">
            {pedido.items.map((i) => (
              <li key={i.producto.id}>
                <span>{i.cantidad} × {i.producto.nombre}</span>
                <strong>{formatoPesos(i.cantidad * i.producto.precio)}</strong>
              </li>
            ))}
          </ul>
          {pedido.noEntendido.length > 0 && (
            <p className="voz-aviso">No agregué: “{pedido.noEntendido.join('”, “')}”</p>
          )}
          <button type="button" className="btn-principal centrado" onClick={() => cobrar(pedido.items)} disabled={cobrando}>
            Cobrar {formatoPesos(total)}
          </button>
          <button type="button" className="btn-texto" onClick={() => { setPedido(null); callar() }}>Borrar</button>
        </section>
      )}

      {qr && (
        <section className="tarjeta-pago">
          <p className="etiqueta">Pedido #{qr.pedido_id}</p>
          <p className="monto">{formatoPesos(Number(qr.total))}</p>
          <img className="qr" src={api.qrUrl(qr.cobro_id)} alt="Código QR CoDi para pagar" />
          <p className="etiqueta">
            {qr.resumen ?? qr.items.map((i) => `${i.cantidad}× ${i.producto.nombre}`).join(', ')}
          </p>
          <button type="button" className="btn-texto" onClick={() => setQr(null)}>Ocultar QR</button>
          {import.meta.env.DEV && (
            <button type="button" className="btn-dev" onClick={simular}>Simular pago (solo pruebas)</button>
          )}
        </section>
      )}

      {pendientes.length > 0 && (
        <section>
          <h2 className="subtitulo voz-pendientes">Por pagar ({pendientes.length})</h2>
          <ul className="lista-pedidos">
            {pendientes.map((p) => (
              <li key={p.pedido_id} className="pedido">
                <div className="pedido-top">
                  <strong>Pedido #{p.pedido_id} · {formatoPesos(p.total)}</strong>
                  {edad(p) < VIGENCIA ? (
                    <button type="button" className="btn-secundario chico" onClick={() => {
                      setPedido(null)
                      setQr({ ...p, items: [] })
                    }}>Ver QR</button>
                  ) : (
                    <span className="chip chip-pendiente">QR vencido</span>
                  )}
                </div>
                <p className="pedido-resumen">{p.resumen}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
