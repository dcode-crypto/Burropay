import { useState } from 'react'
import { urlFoto } from '../api/api'
import { dibujo, nombreDeFoto } from '../formato'

const FORMATOS = ['jpg', 'png', 'webp']

// Muestra la foto subida desde la app; si no hay, busca public/productos/<nombre>.jpg; si no, un dibujo
export default function FotoProducto({ nombre, foto }) {
  return <Foto key={`${nombre}|${foto}`} nombre={nombre} foto={foto} />
}

function Foto({ nombre, foto }) {
  const fuentes = [
    ...(foto ? [urlFoto(foto)] : []),
    ...FORMATOS.map((f) => `/productos/${nombreDeFoto(nombre)}.${f}`),
  ]
  const [intento, setIntento] = useState(0)
  return (
    <div className="foto" data-tono={nombre.length % 4}>
      {intento >= fuentes.length ? (
        <span className="foto-dibujo" aria-hidden="true">{dibujo(nombre)}</span>
      ) : (
        <img src={fuentes[intento]} alt={nombre} loading="lazy" onError={() => setIntento(intento + 1)} />
      )}
    </div>
  )
}
