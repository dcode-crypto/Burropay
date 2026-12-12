import { useEffect, useState } from 'react'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import ListaPedidos from '../components/ListaPedidos'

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
      onGuardado()
    } catch {
      setError('No se pudo guardar. Revisa el nombre y el precio.')
    }
  }

  if (!editando) {
    return (
      <li className="producto">
        <div className="producto-avatar">{producto.nombre.charAt(0)}</div>
        <div className="producto-info">
          <h3>{producto.nombre}</h3>
          <span className="producto-precio">{formatoPesos(producto.precio)}</span>
        </div>
        <button className="btn-secundario chico" onClick={() => setEditando(true)}>Editar</button>
      </li>
    )
  }

  return (
    <li className="producto">
      <form className="form-producto" onSubmit={guardar}>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} required aria-label="Nombre" />
        <input type="number" value={precio} onChange={(e) => setPrecio(e.target.value)} min="0.01" max="10000" step="0.01" required aria-label="Precio" />
        {error && <p className="estado error">{error}</p>}
        <div className="form-acciones">
          <button type="button" className="btn-texto" onClick={cancelar}>Cancelar</button>
          <button type="submit" className="btn-agregar">Guardar</button>
        </div>
      </form>
    </li>
  )
}

export default function Vendedor() {
  const [productos, setProductos] = useState([])
  const [version, setVersion] = useState(0)
  const [nombre, setNombre] = useState('')
  const [precio, setPrecio] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.getProductos().then(setProductos).catch((e) => setError(e.message))
  }, [version])

  const recargar = () => setVersion((v) => v + 1)

  async function crear(e) {
    e.preventDefault()
    setError(null)
    setMensaje(null)
    try {
      await api.crearProducto({ nombre: nombre.trim(), precio: Number(precio) })
      setMensaje(`“${nombre.trim()}” se agregó al menú.`)
      setNombre('')
      setPrecio('')
      recargar()
    } catch {
      setError('No se pudo agregar. El nombre es obligatorio y el precio debe ser mayor a 0.')
    }
  }

  return (
    <main className="pagina">
      <section className="hero">
        <h1>Panel del vendedor</h1>
        <p>Administra los productos de tu menú.</p>
      </section>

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
        <button type="submit" className="btn-principal centrado">Agregar al menú</button>
        {mensaje && <p className="aviso-ok">{mensaje}</p>}
        {error && <p className="estado error">{error}</p>}
      </form>

      <h2 className="subtitulo">Mis productos ({productos.length})</h2>
      <ul className="lista-productos">
        {productos.map((p) => (
          <FilaProducto key={p.id} producto={p} onGuardado={recargar} />
        ))}
      </ul>
      <hr className="separador" />
      <ListaPedidos />
    </main>
  )
}