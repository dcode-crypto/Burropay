import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import ProductoCard from '../components/ProductoCard'

export default function Menu({ carrito, agregar, quitar }) {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    api.getProductos()
      .then(setProductos)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  const piezas = Object.values(carrito).reduce((a, b) => a + b, 0)
  const total = productos.reduce((s, p) => s + (carrito[p.id] || 0) * p.precio, 0)

  return (
    <main className="pagina">
      <section className="hero">
        <h1>¿Qué se te antoja?</h1>
        <p>Elige tus productos y paga con CoDi en segundos.</p>
      </section>

      {cargando && <p className="estado">Cargando menú…</p>}
      {error && <p className="estado error">No pudimos cargar el menú. {error}</p>}

      <ul className="lista-productos">
        {productos.map((p) => (
          <ProductoCard
            key={p.id}
            producto={p}
            cantidad={carrito[p.id] || 0}
            onAgregar={() => agregar(p.id)}
            onQuitar={() => quitar(p.id)}
          />
        ))}
      </ul>

      {piezas > 0 && (
        <div className="barra-pedido">
          <button className="btn-principal" onClick={() => navigate('/pedido')}>
            <span>Ver pedido ({piezas})</span>
            <span>{formatoPesos(total)}</span>
          </button>
        </div>
      )}
    </main>
  )
}