import { Link, useLocation } from 'react-router-dom'

export default function Header() {
  const { pathname } = useLocation()
  const enPanel = pathname.startsWith('/vendedor')

  return (
    <header className="header">
      <Link to="/" className="marca">
        <img src="/logo.png" alt="" width="42" height="42" />
        <span>Burro<strong>Pay</strong></span>
      </Link>
      <Link to={enPanel ? '/' : '/vendedor'} className="btn btn-contorno">
        {enPanel ? 'Ver menú' : 'Soy vendedor'}
      </Link>
    </header>
  )
}
