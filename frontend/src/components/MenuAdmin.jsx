import { useState } from 'react'
import { api } from '../api/api'
import { formatoPesos } from '../formato'
import { reducirImagen } from '../imagen'
import FotoProducto from './FotoProducto'

const ERROR_FOTO = 'No se pudo subir la foto. Usa una imagen JPG, PNG o WebP.'

async function subir(id, archivo) {
  await api.subirFoto(id, await reducirImagen(archivo))
}

function FilaProducto({ producto, onGuardado }) {
  const [subiendo, setSubiendo] = useState(false)
  const [errorFoto, setErrorFoto] = useState(null)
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

  async function cambiarFoto(e) {
    const archivo = e.target.files[0]
    e.target.value = '' // permite elegir otra vez la misma foto
    if (!archivo) return
    setErrorFoto(null)
    setSubiendo(true)
    try {
      await subir(producto.id, archivo)
      onGuardado('Foto actualizada')
    } catch {
      setErrorFoto(ERROR_FOTO)
    } finally {
      setSubiendo(false)
    }
  }

  async function quitarFoto() {
    setErrorFoto(null)
    try {
      await api.quitarFoto(producto.id)
      onGuardado('Foto quitada')
    } catch {
      setErrorFoto('No se pudo quitar la foto.')
    }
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
      <FotoProducto nombre={producto.nombre} foto={producto.foto} />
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
            <div className="foto-acciones">
              <label className={`btn btn-suave ${subiendo ? 'ocupado' : ''}`}>
                {subiendo ? 'Subiendo…' : producto.foto ? 'Cambiar foto' : 'Subir foto'}
                <input type="file" accept="image/*" onChange={cambiarFoto} disabled={subiendo} hidden />
              </label>
              {producto.foto && !subiendo && (
                <button type="button" className="btn btn-suave" onClick={quitarFoto}>Quitar</button>
              )}
            </div>
            {errorFoto && <p className="aviso" role="alert">{errorFoto}</p>}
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
  const [foto, setFoto] = useState(null)

  async function crear(e) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      const nuevo = await api.crearProducto({ nombre: nombre.trim(), precio: Number(precio) })
      let aviso = `“${nombre.trim()}” se agregó al menú`
      if (foto) {
        try {
          await subir(nuevo.id, foto)
        } catch {
          aviso += ', pero la foto no se pudo subir. Inténtalo desde su tarjeta.'
        }
      }
      onCambio(aviso)
      setNombre('')
      setPrecio('')
      setFoto(null)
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
        <label>
          Foto (opcional)
          <input key={foto?.name ?? 'sin-foto'} type="file" accept="image/*" onChange={(e) => setFoto(e.target.files[0] ?? null)} />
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
