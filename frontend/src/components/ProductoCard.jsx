import { formatoPesos } from '../formato'

export default function ProductoCard({ producto, cantidad, onAgregar, onQuitar }) {
  return (
    <li className="producto">
      <div className="producto-avatar">{producto.nombre.charAt(0)}</div>
      <div className="producto-info">
        <h3>{producto.nombre}</h3>
        <span className="producto-precio">{formatoPesos(producto.precio)}</span>
      </div>
      {cantidad === 0 ? (
        <button className="btn-agregar" onClick={onAgregar}>Agregar</button>
      ) : (
        <div className="contador">
          <button onClick={onQuitar} aria-label="Quitar uno">−</button>
          <span>{cantidad}</span>
          <button onClick={onAgregar} disabled={cantidad >= 100} aria-label="Agregar uno">+</button>
        </div>
      )}
    </li>
  )
}