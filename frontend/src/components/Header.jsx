import { Link } from 'react-router-dom'

export default function Header() {
  return (
    <header className="header">
      <Link to="/" className="marca">
        <img src="/logo.png" alt="" width="36" height="36" />
        <span>Burro<strong>Pay</strong></span>
      </Link>
    </header>
  )
}