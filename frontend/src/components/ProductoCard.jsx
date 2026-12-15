import { formatoPesos } from '../formato'
import Contador from './Contador'
import FotoProducto from './FotoProducto'

export default function ProductoCard({ producto, cantidad, onAgregar, onQuitar }) {
  return (
    <li className={`producto ${cantidad > 0 ? 'elegido' : ''}`}>
      <FotoProducto nombre={producto.nombre} foto={producto.foto} />
      {cantidad > 0 && <span className="producto-marca" key={cantidad}>{cantidad}</span>}
      <div className="producto-cuerpo">
        <h3>{producto.nombre}</h3>
        <p className="producto-precio">{formatoPesos(producto.precio)}</p>
        {cantidad === 0 ? (
          <button type="button" className="btn btn-verde" onClick={onAgregar}>Agregar</button>
        ) : (
          <Contador nombre={producto.nombre} cantidad={cantidad} onAgregar={onAgregar} onQuitar={onQuitar} />
        )}
      </div>
    </li>
  )
}
