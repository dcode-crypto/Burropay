import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Protegido from './components/Protegido'
import Menu from './pages/Menu'
import Pago from './pages/Pago'
import Comprobante from './pages/Comprobante'
import Vendedor from './pages/Vendedor'

const MAXIMO = 100 // el backend acepta hasta 100 piezas por producto

export default function App() {
  // carrito = { idProducto: cantidad }
  const [carrito, setCarrito] = useState({})

  const agregar = (id, cantidad = 1) =>
    setCarrito((c) => ({ ...c, [id]: Math.min((c[id] || 0) + cantidad, MAXIMO) }))

  const quitar = (id) =>
    setCarrito((c) => {
      const copia = { ...c }
      if ((copia[id] || 0) <= 1) delete copia[id]
      else copia[id] -= 1
      return copia
    })

  const vaciar = () => setCarrito({})

  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Menu carrito={carrito} agregar={agregar} quitar={quitar} vaciar={vaciar} />} />
        <Route path="/pago/:cobroId" element={<Pago />} />
        <Route path="/comprobante/:cobroId" element={<Comprobante />} />
        <Route path="/vendedor" element={<Protegido><Vendedor /></Protegido>} />
        <Route path="/manos-libres" element={<Navigate to="/vendedor" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
