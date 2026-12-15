const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })

export const formatoPesos = (n) => pesos.format(n)
// Dibujo para cada producto según su nombre (el primero que coincida)
const DIBUJOS = [
  [/horchata|leche|atole/, '🥛'], [/agua|jamaica|limon|tamarindo|jugo/, '🧃'],
  [/refresco|coca|soda/, '🥤'], [/cafe|champurrado/, '☕'], [/taco|pastor|suadero|bistec|carnitas|orden/, '🌮'],
  [/torta|hamburguesa/, '🍔'], [/quesadilla|gringa/, '🫓'], [/elote|esquite/, '🌽'],
  [/tamal/, '🫔'], [/nieve|helado|paleta/, '🍦'], [/fruta|mango/, '🥭'], [/pan|dona|churro/, '🥐'],
]

export function dibujo(nombre) {
  const texto = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return DIBUJOS.find(([patron]) => patron.test(texto))?.[1] ?? '🍽️'
}

// "Orden de pastor" -> "orden-de-pastor"
export const nombreDeFoto = (nombre) =>
  nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
