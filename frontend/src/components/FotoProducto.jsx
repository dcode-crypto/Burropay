import { useState } from 'react'
import { dibujo, nombreDeFoto } from '../formato'

// Muestra public/productos/<nombre>.jpg; mientras no exista, un dibujo
export default function FotoProducto({ nombre }) {
  const [sinFoto, setSinFoto] = useState(false)
  return (
    <div className="foto" data-tono={nombre.length % 4}>
      {sinFoto ? (
        <span className="foto-dibujo" aria-hidden="true">{dibujo(nombre)}</span>
      ) : (
        <img src={`/productos/${nombreDeFoto(nombre)}.jpg`} alt={nombre} loading="lazy" onError={() => setSinFoto(true)} />
      )}
    </div>
  )
}
