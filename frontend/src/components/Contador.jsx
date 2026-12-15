export default function Contador({ nombre, cantidad, onAgregar, onQuitar }) {
  return (
    <div className="contador">
      <button type="button" onClick={onQuitar} aria-label={`Quitar uno de ${nombre}`}>−</button>
      <span key={cantidad}>{cantidad}</span>
      <button type="button" onClick={onAgregar} disabled={cantidad >= 100} aria-label={`Agregar uno de ${nombre}`}>+</button>
    </div>
  )
}
