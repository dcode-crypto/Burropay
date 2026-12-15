import { Link } from 'react-router-dom'

export default function Header() {
  return (
    <header className="header">
      <Link to="/" className="marca">
        <img src="/logo.png" alt="" width="42" height="42" />
        <span>Burro<strong>Pay</strong></span>
      </Link>
    </header>
  )
}
