import { useEffect, useState } from 'react'
import { formatoPesos } from '../formato'
import Contador from './Contador'
import FotoProducto from './FotoProducto'

export default function Carrito({ items, agregar, quitar, onPagar, enviando, error }) {
  const [abierto, setAbierto] = useState(false)
  const piezas = items.reduce((s, i) => s + i.cantidad, 0)
  const total = items.reduce((s, i) => s + i.cantidad * i.producto.precio, 0)
  const visible = abierto && piezas > 0

  useEffect(() => {
    if (!visible) return
    const tecla = (e) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [visible])

  if (piezas === 0) return null

  return (
    <>
      {visible && <div className="velo" onClick={() => setAbierto(false)} />}
      <aside className={`carrito ${visible ? 'abierto' : ''}`} aria-label="Tu pedido">
        {visible && (
          <div className="carrito-detalle">
            <div className="carrito-titulo">
              <h2>Tu pedido</h2>
              <button type="button" className="btn btn-suave" onClick={() => setAbierto(false)}>Cerrar</button>
            </div>
            <ul>
              {items.map(({ producto, cantidad }) => (
                <li key={producto.id}>
                  <FotoProducto nombre={producto.nombre} />
                  <div>
                    <strong>{producto.nombre}</strong>
                    <span>{formatoPesos(cantidad * producto.precio)}</span>
                  </div>
                  <Contador nombre={producto.nombre} cantidad={cantidad} onAgregar={() => agregar(producto.id)} onQuitar={() => quitar(producto.id)} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {error && <p className="carrito-error">{error}</p>}
        <div className="carrito-barra">
          <button type="button" className="carrito-resumen" onClick={() => setAbierto(!abierto)} aria-expanded={visible}>
            <span>{piezas} {piezas === 1 ? 'producto' : 'productos'} · {visible ? 'ocultar' : 'ver pedido'}</span>
            <strong key={total}>{formatoPesos(total)}</strong>
          </button>
          <button type="button" className="btn btn-verde grande" onClick={onPagar} disabled={enviando}>
            {enviando ? <span className="girando" aria-label="Generando cobro" /> : 'Pagar con CoDi'}
          </button>
        </div>
      </aside>
    </>
  )
}
