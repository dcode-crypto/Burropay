import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import ProductoCard from '../components/ProductoCard'

export default function Pedido({ carrito, agregar, quitar, vaciar }) {
  const [productos, setProductos] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    api.getProductos().then(setProductos).catch((e) => setError(e.message))
  }, [])

  const enPedido = productos.filter((p) => carrito[p.id])
  const total = enPedido.reduce((s, p) => s + carrito[p.id] * p.precio, 0)

  async function pagar() {
    setEnviando(true)
    setError(null)
    try {
      const items = Object.entries(carrito).map(([id, cantidad]) => ({
        producto_id: Number(id),
        cantidad,
      }))
      const res = await api.crearPedido(items)
      vaciar()
      navigate(`/pago/${res.cobro_id}`, { state: { total: res.total } })
    } catch {
      setError('No pudimos generar el cobro, intenta de nuevo.')
      setEnviando(false)
    }
  }

  if (Object.keys(carrito).length === 0) {
    return (
      <main className="pagina">
        <div className="vacio">
          <h2>Tu pedido está vacío</h2>
          <p>Agrega algo del menú para continuar.</p>
          <Link to="/" className="btn-secundario">Ir al menú</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="pagina">
      <Link to="/" className="volver">← Seguir comprando</Link>
      <h1 className="titulo">Mi pedido</h1>

      <ul className="lista-productos">
        {enPedido.map((p) => (
          <ProductoCard
            key={p.id}
            producto={p}
            cantidad={carrito[p.id]}
            onAgregar={() => agregar(p.id)}
            onQuitar={() => quitar(p.id)}
          />
        ))}
      </ul>

      <div className="resumen">
        <span>Total</span>
        <strong>{formatoPesos(total)}</strong>
      </div>

      {error && <p className="estado error">{error}</p>}

      <div className="barra-pedido">
        <button className="btn-principal" onClick={pagar} disabled={enviando}>
          <span>{enviando ? 'Generando cobro…' : 'Pagar con CoDi'}</span>
          <span>{formatoPesos(total)}</span>
        </button>
      </div>
    </main>
  )
}