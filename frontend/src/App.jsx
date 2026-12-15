import { Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Protegido from './components/Protegido'
import Pago from './pages/Pago'
import Comprobante from './pages/Comprobante'
import Vendedor from './pages/Vendedor'

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Protegido><Vendedor /></Protegido>} />
        <Route path="/pago/:cobroId" element={<Pago />} />
        <Route path="/comprobante/:cobroId" element={<Comprobante />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
