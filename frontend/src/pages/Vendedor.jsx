import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import { estadoDe, fechaDe, guardarDictado, leerDictados } from '../pedidos'
import { comando, interpretar } from '../voz'
import { callar, decir, useVoz } from '../useVoz'
import { LIMITE, useCobros } from '../hooks/useCobros'
import Asistente from '../components/Asistente'
import Carrito from '../components/Carrito'
import ProductoCard from '../components/ProductoCard'
import CobroQr from '../components/CobroQr'
import MenuAdmin from '../components/MenuAdmin'
import Pedidos from '../components/Pedidos'
import { Toasts } from '../components/Toasts'
import { useToasts } from '../hooks/useToasts'

const pesosHablados = (n) => `${Number(n)} ${Number(n) === 1 ? 'peso' : 'pesos'}`

// Ventas pagadas de hoy
function ventasDeHoy(pedidos) {
  const hoy = new Date().toDateString()
  const deHoy = pedidos.filter((p) => fechaDe(p).toDateString() === hoy)
  const pagados = deHoy.filter((p) => p.estado === 'pagado')
  const total = pagados.reduce((s, p) => s + Math.round(p.total * 100), 0) / 100
  // Si todos los que llegaron son de hoy, puede haber más que no vemos
  return { total, cuantos: pagados.length, incompleto: deHoy.length === LIMITE }
}

// Mantiene la pantalla encendida mientras se cobra (si el navegador lo permite)
function usePantallaEncendida() {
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
}

export default function Vendedor() {
  const [pestana, setPestana] = useState('cobrar')
  const [productos, setProductos] = useState([])
  const [version, setVersion] = useState(0)
  const [borrador, setBorrador] = useState(null) // lo entendido que falta cobrar
  const [qr, setQr] = useState(null)
  const [cobrando, setCobrando] = useState(false)
  const [dictados, setDictados] = useState(leerDictados)
  const [carrito, setCarrito] = useState({}) // { idProducto: cantidad } de la venta tocando
  const [notasCarrito, setNotasCarrito] = useState({}) // { idProducto: 'sin cebolla' }
  const ocupado = useRef(false) // evita cobrar dos veces lo mismo
  const { toasts, notificar } = useToasts()
  const voz = useVoz(procesar)
  usePantallaEncendida()

  const { pedidos, ahora, sinConexion, recargar, vigilar } = useCobros((p) => {
    const texto = `Pagado, ${pesosHablados(p.total)}, pedido ${p.pedido_id}`
    decir(texto)
    navigator.vibrate?.(300)
    notificar(`✓ ${texto}`)
  })

  useEffect(() => {
    api.getProductos().then(setProductos).catch(() => notificar('No pudimos cargar el menú', 'error'))
  }, [version, notificar])

  async function cobrar(items, texto) {
    if (ocupado.current) return false
    ocupado.current = true
    setCobrando(true)
    try {
      const r = await api.crearPedido(items.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad, notas: i.notas || undefined })))
      const resumen = items.map((i) => `${i.cantidad}× ${i.producto.nombre}${i.notas ? ` (${i.notas})` : ''}`).join(', ')
      vigilar(r.cobro_id)
      guardarDictado(r.cobro_id, texto)
      setDictados(leerDictados())
      setQr({ ...r, resumen, creado: Date.now() })
      setBorrador(null)
      voz.setFrase('')
      decir(`${items.map((i) => `${i.cantidad} ${i.producto.nombre}${i.notas ? ` ${i.notas}` : ''}`).join(', ')}. Son ${pesosHablados(r.total)}.`)
      recargar()
      return true
    } catch {
      setBorrador({ items, noEntendido: [], texto })
      notificar('No pudimos generar el cobro, intenta de nuevo', 'error')
      decir('No pude generar el cobro')
      return false
    } finally {
      ocupado.current = false
      setCobrando(false)
    }
  }

  async function corte() {
    try {
      const { total, cuantos, incompleto } = ventasDeHoy(await api.getPedidos(LIMITE))
      const texto = `Hoy llevas ${incompleto ? 'al menos ' : ''}${pesosHablados(total)} en ${cuantos} ${
        cuantos === 1 ? 'pedido pagado' : 'pedidos pagados'
      }`
      notificar(texto)
      decir(texto)
    } catch {
      notificar('No pude consultar las ventas', 'error')
      decir('No pude consultar las ventas')
    }
  }

  function procesar(dicho) {
    const orden = comando(dicho)
    if (orden.tipo === 'corte') return corte()

    const r = interpretar(orden.resto, productos)
    // "cóbrale" solo, después de haber dictado el pedido
    if (orden.cobrar && !r.items.length && !r.noEntendido.length && borrador?.items.length) {
      return cobrar(borrador.items, borrador.texto)
    }

    setQr(null)
    if (!r.items.length) {
      setBorrador(null)
      notificar('No encontré productos del menú', 'error')
      return decir('No entendí el pedido')
    }
    // Con algo sin entender no se cobra solo: hay que confirmar
    if (orden.cobrar && !r.noEntendido.length) return cobrar(r.items, dicho)

    setBorrador({ ...r, texto: dicho })
    decir(r.noEntendido.length ? 'Revisa el pedido antes de cobrar' : 'Di cóbrale, o toca cobrar')
  }

  async function cancelar(p) {
    if (!window.confirm(`¿Cancelar el pedido #${p.pedido_id}?`)) return
    try {
      await api.cancelarPedido(p.pedido_id)
      notificar(`Pedido #${p.pedido_id} cancelado`)
    } catch {
      notificar(`No se canceló el pedido #${p.pedido_id}. Puede que ya esté pagado.`, 'error')
    }
    recargar()
  }

  const cerrarQr = useCallback(() => setQr(null), [])

  const agregar = (id) => setCarrito((c) => ({ ...c, [id]: Math.min((c[id] || 0) + 1, 100) }))
  const quitar = (id) =>
    setCarrito((c) => {
      const copia = { ...c }
      if ((copia[id] || 0) <= 1) {
        delete copia[id]
        setNotasCarrito((n) => ({ ...n, [id]: '' }))
      } else copia[id] -= 1
      return copia
    })
  const itemsCarrito = productos.filter((p) => carrito[p.id]).map((producto) => ({ producto, cantidad: carrito[producto.id], notas: notasCarrito[producto.id]?.trim() }))

  async function cobrarCarrito() {
    // Si el cobro falla, el pedido se queda en el carrito para intentar otra vez
    if (await cobrar(itemsCarrito, '')) {
      setCarrito({})
      setNotasCarrito({})
    }
  }

  const lista = pedidos ?? []
  const hoy = ventasDeHoy(lista)
  const esperando = lista.filter((p) => estadoDe(p, ahora) === 'esperando')
  const porCobrar = esperando.reduce((s, p) => s + Math.round(p.total * 100), 0) / 100
  const pagadoQr = qr && lista.some((p) => p.cobro_id === qr.cobro_id && p.estado === 'pagado')
  const totalBorrador = borrador?.items.reduce((s, i) => s + i.cantidad * i.producto.precio, 0)

  return (
    <main className={`pagina panel ${itemsCarrito.length ? 'con-carrito' : ''}`}>
      <div className="panel-titulo">
        <h1>Mi puesto</h1>
        <div className="pestanas">
          {[['cobrar', 'Cobrar'], ['menu', 'Mi menú']].map(([valor, texto]) => (
            <button key={valor} type="button" className={pestana === valor ? 'activo' : ''} aria-pressed={pestana === valor} onClick={() => setPestana(valor)}>
              {texto}
            </button>
          ))}
        </div>
      </div>

      {sinConexion && <p className="banda-error" role="alert">Sin conexión: no se pueden confirmar pagos.</p>}

      {pestana === 'menu' ? (
        <MenuAdmin productos={productos} onCambio={(texto) => { notificar(texto); setVersion((v) => v + 1) }} />
      ) : (
        <>
          <dl className="indicadores">
            <div className="ventas">
              <dt>Vendido hoy</dt>
              <dd>{pedidos ? formatoPesos(hoy.total) : '…'}{hoy.incompleto && '+'}</dd>
            </div>
            <div>
              <dt>Pedidos cobrados hoy</dt>
              <dd>{pedidos ? hoy.cuantos : '…'}</dd>
            </div>
            <div>
              <dt>Esperando pago</dt>
              <dd>{pedidos ? esperando.length : '…'} <small>{esperando.length > 0 && formatoPesos(porCobrar)}</small></dd>
            </div>
          </dl>

          <div className="panel-columnas">
            <div>
              <Asistente
                voz={voz}
                titulo="Cobra hablando"
                ayuda="Di el pedido, con notas si quieres (“sin cebolla”), y termina con “cóbrale”."
                ejemplos={productos.length ? ['Tres de pastor sin cebolla', '¿Cuánto llevo hoy?'] : []}
                ocupado={cobrando || productos.length === 0}
                onTexto={procesar}
              >
                {borrador && (
                  <div className="entendido">
                    <ul>
                      {borrador.items.map((i) => (
                        <li key={i.producto.id}>
                          <span>{i.cantidad} × {i.producto.nombre}{i.notas && <em className="nota-pedido">{i.notas}</em>}</span>
                          <strong>{formatoPesos(i.cantidad * i.producto.precio)}</strong>
                        </li>
                      ))}
                    </ul>
                    {borrador.noEntendido.length > 0 && <p className="aviso">No agregué: “{borrador.noEntendido.join('”, “')}”</p>}
                    <button type="button" className="btn btn-verde grande" disabled={cobrando} onClick={() => cobrar(borrador.items, borrador.texto)}>
                      Cobrar {formatoPesos(totalBorrador)}
                    </button>
                    <button type="button" className="btn btn-suave" onClick={() => { setBorrador(null); callar() }}>Borrar</button>
                  </div>
                )}
              </Asistente>
            </div>
            <div className="columna-derecha">
              <section>
                <h2 className="seccion">Cobrar tocando</h2>
                {productos.length === 0 ? (
                  <p className="vacio">Aún no tienes productos. Agrégalos en <strong>Mi menú</strong>.</p>
                ) : (
                  <ul className="rejilla">
                    {productos.map((p) => (
                      <ProductoCard key={p.id} producto={p} cantidad={carrito[p.id] || 0} onAgregar={() => agregar(p.id)} onQuitar={() => quitar(p.id)} />
                    ))}
                  </ul>
                )}
              </section>
              <Pedidos pedidos={pedidos} ahora={ahora} dictados={dictados} onVerQr={setQr} onCancelar={cancelar} />
            </div>
          </div>
        </>
      )}

      <Carrito items={itemsCarrito} agregar={agregar} quitar={quitar} onNota={(id, texto) => setNotasCarrito((n) => ({ ...n, [id]: texto }))} onPagar={cobrarCarrito} enviando={cobrando} />
      {qr && <CobroQr pedido={qr} pagado={pagadoQr} onCerrar={cerrarQr} />}
      <Toasts toasts={toasts} />
    </main>
  )
}
