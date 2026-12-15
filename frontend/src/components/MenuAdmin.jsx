import { useState } from 'react'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import FotoProducto from './FotoProducto'

function FilaProducto({ producto, onGuardado }) {
  const [editando, setEditando] = useState(false)
  const [nombre, setNombre] = useState(producto.nombre)
  const [precio, setPrecio] = useState(String(producto.precio))
  const [error, setError] = useState(null)

  function cancelar() {
    setEditando(false)
    setNombre(producto.nombre)
    setPrecio(String(producto.precio))
    setError(null)
  }

  async function guardar(e) {
    e.preventDefault()
    setError(null)
    try {
      await api.actualizarProducto(producto.id, { nombre: nombre.trim(), precio: Number(precio) })
      setEditando(false)
      onGuardado('Producto actualizado')
    } catch {
      setError('No se pudo guardar. Revisa el nombre y el precio.')
    }
  }

  return (
    <li className="fila-producto">
      <FotoProducto key={producto.nombre} nombre={producto.nombre} />
      {editando ? (
        <form onSubmit={guardar}>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} required aria-label="Nombre" />
          <input type="number" value={precio} onChange={(e) => setPrecio(e.target.value)} min="0.01" max="10000" step="0.01" required aria-label="Precio" />
          {error && <p className="aviso">{error}</p>}
          <div className="acciones">
            <button type="button" className="btn btn-suave" onClick={cancelar}>Descartar</button>
            <button type="submit" className="btn btn-verde">Guardar</button>
          </div>
        </form>
      ) : (
        <>
          <div>
            <h3>{producto.nombre}</h3>
            <p>{formatoPesos(producto.precio)}</p>
          </div>
          <button type="button" className="btn btn-contorno" onClick={() => setEditando(true)}>Editar</button>
        </>
      )}
    </li>
  )
}

export default function MenuAdmin({ productos, onCambio }) {
  const [nombre, setNombre] = useState('')
  const [precio, setPrecio] = useState('')
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function crear(e) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await api.crearProducto({ nombre: nombre.trim(), precio: Number(precio) })
      onCambio(`“${nombre.trim()}” se agregó al menú`)
      setNombre('')
      setPrecio('')
    } catch {
      setError('No se pudo agregar. El nombre es obligatorio y el precio debe ser mayor a 0.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="menu-admin">
      <form className="tarjeta form-nuevo" onSubmit={crear}>
        <h2>Agregar producto</h2>
        <label>
          Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Orden de bistec" maxLength={40} required />
        </label>
        <label>
          Precio (MXN)
          <input type="number" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="Ej. 45" min="0.01" max="10000" step="0.01" required />
        </label>
        <button type="submit" className="btn btn-verde grande" disabled={guardando}>
          {guardando ? 'Agregando…' : 'Agregar al menú'}
        </button>
        {error && <p className="aviso">{error}</p>}
      </form>

      <section>
        <h2 className="seccion">Mis productos ({productos.length})</h2>
        <ul className="lista-admin">
          {productos.map((p) => (
            <FilaProducto key={p.id} producto={p} onGuardado={onCambio} />
          ))}
        </ul>
      </section>
    </div>
  )
}
