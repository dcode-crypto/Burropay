import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Menu from './pages/Menu'
import Pedido from './pages/Pedido'
import Pago from './pages/Pago'
import Comprobante from './pages/Comprobante'

export default function App() {
  // carrito = { idProducto: cantidad }
  const [carrito, setCarrito] = useState({})

  const agregar = (id) =>
    setCarrito((c) => ({ ...c, [id]: (c[id] || 0) + 1 }))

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
        <Route path="/" element={<Menu carrito={carrito} agregar={agregar} quitar={quitar} />} />
        <Route path="/pedido" element={<Pedido carrito={carrito} agregar={agregar} quitar={quitar} vaciar={vaciar} />} />
        <Route path="/pago/:cobroId" element={<Pago />} />
        <Route path="/comprobante/:cobroId" element={<Comprobante />} />
      </Routes>
    </>
  )
}