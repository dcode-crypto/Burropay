import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import { guardarDictado } from '../pedidos'
import { interpretar } from '../voz'
import { callar, decir, useVoz } from '../useVoz'
import Asistente from '../components/Asistente'
import Carrito from '../components/Carrito'
import ProductoCard from '../components/ProductoCard'
import { Toasts } from '../components/Toasts'
import { useToasts } from '../hooks/useToasts'

export default function Menu({ carrito, agregar, quitar, vaciar }) {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [dictado, setDictado] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [errorPago, setErrorPago] = useState(null)
  const { toasts, notificar } = useToasts()
  const navigate = useNavigate()
  const voz = useVoz(procesar)

  useEffect(() => {
    api.getProductos()
      .then(setProductos)
      .catch(() => setError('No pudimos cargar el menú. Revisa tu conexión y recarga la página.'))
      .finally(() => setCargando(false))
  }, [])

  const items = productos.filter((p) => carrito[p.id]).map((producto) => ({ producto, cantidad: carrito[producto.id] }))

  function procesar(texto) {
    const r = interpretar(texto, productos)
    setResultado(r)
    setDictado(texto)
    if (!r.items.length) return
    const total = r.items.reduce((s, i) => s + i.cantidad * i.producto.precio, 0)
    callar()
    decir(`Entendí ${r.items.map((i) => `${i.cantidad} ${i.producto.nombre}`).join(', ')}. Son ${total} pesos. ¿Lo agrego?`)
  }

  function tocarMicrofono() {
    if (!voz.escuchando) setResultado(null)
    voz.escuchar()
  }

  function confirmar() {
    resultado.items.forEach((i) => agregar(i.producto.id, i.cantidad))
    callar()
    setResultado(null)
    voz.setFrase('')
    notificar('Agregado a tu pedido')
  }

  async function pagar() {
    setEnviando(true)
    setErrorPago(null)
    try {
      const res = await api.crearPedido(items.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad })))
      guardarDictado(res.cobro_id, dictado)
      vaciar()
      navigate(`/pago/${res.cobro_id}`, { state: { total: res.total } })
    } catch {
      setErrorPago('No pudimos generar el cobro. Intenta de nuevo.')
      setEnviando(false)
    }
  }

  return (
    <main className="pagina cliente">
      <section className="bienvenida">
        <div>
          <h1>¿Qué se te antoja hoy?</h1>
          <p>Pídelo hablando, confirma y paga con CoDi desde tu banco.</p>
        </div>
        <ol className="pasos">
          <li>Pide</li>
          <li>Confirma</li>
          <li>Paga</li>
        </ol>
      </section>

      <Asistente
        voz={voz}
        titulo="Pide hablando"
        ayuda="Di cuántos y de qué, todo de corrido."
        ejemplos={productos.length ? ['Dos de pastor y una horchata'] : []}
        ocupado={cargando}
        onTexto={procesar}
        onTocar={tocarMicrofono}
      >
        {resultado && (
          <div className="entendido">
            {resultado.items.length === 0 ? (
              <p>No encontré eso en el menú. Prueba con el nombre de un producto.</p>
            ) : (
              <>
                <ul>
                  {resultado.items.map((i) => (
                    <li key={i.producto.id}>
                      <span>{i.cantidad} × {i.producto.nombre}</span>
                      <strong>{formatoPesos(i.cantidad * i.producto.precio)}</strong>
                    </li>
                  ))}
                </ul>
                <button type="button" className="btn btn-verde grande" onClick={confirmar}>Agregar al pedido</button>
              </>
            )}
            {resultado.noEntendido.length > 0 && <p className="aviso">No agregué: “{resultado.noEntendido.join('”, “')}”</p>}
          </div>
        )}
      </Asistente>

      <h2 className="seccion">Nuestro menú</h2>
      {error && <p className="vacio error">{error}</p>}
      <ul className="rejilla">
        {cargando && [1, 2, 3, 4].map((n) => <li key={n} className="producto esqueleto" />)}
        {productos.map((p) => (
          <ProductoCard key={p.id} producto={p} cantidad={carrito[p.id] || 0} onAgregar={() => agregar(p.id)} onQuitar={() => quitar(p.id)} />
        ))}
      </ul>

      <Carrito items={items} agregar={agregar} quitar={quitar} onPagar={pagar} enviando={enviando} error={errorPago} />
      <Toasts toasts={toasts} />
    </main>
  )
}
