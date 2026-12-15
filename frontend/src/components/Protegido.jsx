import { useEffect, useState } from 'react'
import { api } from '../api/api'
import { guardarSesion, leerSesion } from '../sesion'

const ERRORES = {
  401: 'Usuario o contraseña incorrectos.',
  429: 'Demasiados intentos. Espera 5 minutos.',
  503: 'Falta crear la tabla EMPLEADO en la base de datos.',
}

// Solo muestra su contenido a un empleado con sesión iniciada
export default function Protegido({ children }) {
  const [sesion, setSesion] = useState(leerSesion)
  const [usuario, setUsuario] = useState('')
  const [contrasenia, setContrasenia] = useState('')
  const [error, setError] = useState(null)
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    const cambio = () => setSesion(leerSesion())
    window.addEventListener('sesion', cambio)
    return () => window.removeEventListener('sesion', cambio)
  }, [])

  async function entrar(e) {
    e.preventDefault()
    setError(null)
    setEntrando(true)
    try {
      const nueva = await api.login(usuario, contrasenia)
      setContrasenia('')
      guardarSesion(nueva)
    } catch (err) {
      const codigo = err.message.match(/^Error (\d+)/)?.[1]
      setError(ERRORES[codigo] ?? 'No pudimos conectar con el servidor.')
    } finally {
      setEntrando(false)
    }
  }

  if (sesion) {
    return (
      <>
        <div className="barra-sesion">
          <span>Hola, {sesion.nombre || 'vendedor'}</span>
          <button type="button" className="btn btn-suave" onClick={() => guardarSesion(null)}>Cerrar sesión</button>
        </div>
        {children}
      </>
    )
  }

  return (
    <main className="pagina">
      <form className="tarjeta form-nuevo" onSubmit={entrar}>
        <h2>Entrar como vendedor</h2>
        <label>
          Usuario
          <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" autoCapitalize="none" maxLength={50} required />
        </label>
        <label>
          Contraseña
          <input type="password" value={contrasenia} onChange={(e) => setContrasenia(e.target.value)} autoComplete="current-password" maxLength={128} required />
        </label>
        <button type="submit" className="btn btn-verde grande" disabled={entrando}>
          {entrando ? 'Entrando…' : 'Entrar'}
        </button>
        {error && <p className="aviso" role="alert">{error}</p>}
      </form>
    </main>
  )
}
