export function Toasts({ toasts }) {
  return (
    <div className="toasts" role="status">
      {toasts.map((t) => (
        <p key={t.id} className={`toast ${t.tipo}`}>{t.texto}</p>
      ))}
    </div>
  )
}
