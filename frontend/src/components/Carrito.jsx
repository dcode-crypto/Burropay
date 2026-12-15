import { useEffect, useState } from 'react'
import { formatoPesos } from '../formato'
import Contador from './Contador'
import FotoProducto from './FotoProducto'

export default function Carrito({ items, agregar, quitar, onNota, onPagar, enviando, error, textoBoton = 'Cobrar con CoDi' }) {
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
      <aside className={`carrito ${visible ? 'abierto' : ''}`} aria-label="Pedido en curso">
        {visible && (
          <div className="carrito-detalle">
            <div className="carrito-titulo">
              <h2>Pedido en curso</h2>
              <button type="button" className="btn btn-suave" onClick={() => setAbierto(false)}>Cerrar</button>
            </div>
            <ul>
              {items.map(({ producto, cantidad, notas }) => (
                <li key={producto.id}>
                  <FotoProducto nombre={producto.nombre} foto={producto.foto} />
                  <div>
                    <strong>{producto.nombre}</strong>
                    <span>{formatoPesos(cantidad * producto.precio)}</span>
                    <input className="nota" value={notas ?? ''} maxLength={80} onChange={(e) => onNota(producto.id, e.target.value)} placeholder="Nota: sin cebolla" aria-label={`Nota para ${producto.nombre}`} />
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
            {enviando ? <span className="girando" aria-label="Generando cobro" /> : textoBoton}
          </button>
        </div>
      </aside>
    </>
  )
}
