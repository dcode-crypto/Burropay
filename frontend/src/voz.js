// Convierte una frase ("dos de pastor y una horchata") en productos del menú.
// No usa IA ni servicios externos: compara las palabras con los nombres del menú.

const NUMEROS = {
  un: 1, una: 1, uno: 1, otro: 1, otra: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13,
  catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18,
  diecinueve: 19, veinte: 20,
}

// Palabras que por sí solas no identifican un producto
const GENERICAS = new Set(['orden', 'de', 'del', 'la', 'el', 'con', 'agua', 'taco'])

// Palabras de relleno: si sobran no avisamos
const RELLENO = new Set([
  ...GENERICAS, 'quiero', 'quisiera', 'dame', 'deme', 'da', 'me', 'por', 'favor',
  'porfa', 'porfavor', 'ponme', 'pon', 'agrega', 'agregame', 'los', 'las', 'unos',
  'unas', 'para', 'hola', 'buena', 'bueno', 'tarde', 'dia', 'noche', 'gracias',
  'voy', 'a', 'querer', 'regalas', 'regala', 'pedir', 'llevar', 'aqui',
])

function singular(p) {
  if (p === 'tres' || p === 'seis' || p === 'mas') return p
  if (p === 'ordenes') return 'orden'
  if (p.length > 4 && /[lrnd]es$/.test(p)) return p.slice(0, -2) // suadores, al pastores
  if (p.length > 3 && p.endsWith('s')) return p.slice(0, -1)
  return p
}

// Cada palabra se guarda normalizada (n, para comparar) y original (o, para mostrar)
function limpiar(texto) {
  return texto
    .toLowerCase()
    .replace(/\bun par\b/g, 'dos')
    .replace(/[,.;]/g, ' y ')
    .replace(/[^a-záéíóúüñ0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((o) => ({ o, n: singular(o.normalize('NFD').replace(/[̀-ͯ]/g, '')) }))
}

const esNumero = (p) => p in NUMEROS || /^\d+$/.test(p)

// Parte la frase en trozos: uno por cada "y", "más" o cantidad nueva
function trocear(palabras) {
  const trozos = [[]]
  for (const t of palabras) {
    const actual = trozos[trozos.length - 1]
    if (t.n === 'y' || t.n === 'mas' || t.n === 'tambien') trozos.push([])
    else if (esNumero(t.n) && actual.some((x) => !RELLENO.has(x.n))) trozos.push([t])
    else actual.push(t)
  }
  return trozos.filter((t) => t.length)
}

const NOTA_MAXIMA = 80 // el backend rechaza notas más largas

export function interpretar(frase, productos) {
  const menu = productos.map((p) => ({ producto: p, palabras: limpiar(p.nombre).map((t) => t.n) }))
  const cantidades = new Map()
  const notas = new Map()
  const noEntendido = []
  let ultimo = null // último producto reconocido: a él se pegan notas sueltas ("y sin cilantro")

  const juntar = (id, nota) => {
    const previa = notas.get(id)
    if (!nota || previa?.includes(nota)) return
    notas.set(id, (previa ? `${previa}; ${nota}` : nota).slice(0, NOTA_MAXIMA))
  }

  for (let trozo of trocear(limpiar(frase))) {
    const frasecita = (t) => t.map((x) => x.o).join(' ')
    let ns = trozo.map((t) => t.n)

    // Negaciones: no adivinamos, lo avisamos
    if (ns.some((p) => p === 'no' || p === 'quita' || p === 'quitar')) {
      noEntendido.push(frasecita(trozo))
      continue
    }
    // "sin cebolla": se guarda como nota del producto
    let nota = null
    const sin = ns.indexOf('sin')
    if (sin >= 0) {
      nota = frasecita(trozo.slice(sin))
      trozo = trozo.slice(0, sin)
      ns = ns.slice(0, sin)
    }
    if (!trozo.length && nota) {
      if (ultimo != null) juntar(ultimo, nota)
      else noEntendido.push(nota)
      continue
    }

    const candidatos = menu
      .map(({ producto, palabras }) => {
        const distintivas = palabras.filter((p) => !GENERICAS.has(p))
        const claves = distintivas.length ? distintivas : palabras
        return {
          producto,
          clave: claves.filter((p) => ns.includes(p)).length,
          total: palabras.filter((p) => ns.includes(p)).length,
          sobran: palabras.filter((p) => !ns.includes(p)).length,
        }
      })
      .filter((c) => c.clave > 0)
      .sort((a, b) => b.clave - a.clave || b.total - a.total || a.sobran - b.sobran)

    const [mejor, segundo] = candidatos
    const empate =
      segundo &&
      mejor.clave === segundo.clave &&
      mejor.total === segundo.total &&
      mejor.sobran === segundo.sobran

    if (!mejor || empate) {
      if (ns.some((p) => !RELLENO.has(p) && !esNumero(p))) noEntendido.push([frasecita(trozo), nota].filter(Boolean).join(' '))
      else if (nota) noEntendido.push(nota)
      continue
    }

    const numero = ns.find(esNumero)
    const cantidad = numero ? (NUMEROS[numero] ?? Number(numero)) : 1
    const id = mejor.producto.id
    cantidades.set(id, Math.min((cantidades.get(id) || 0) + cantidad, 100))
    juntar(id, nota)
    ultimo = id
  }

  const items = productos
    .filter((p) => cantidades.get(p.id) > 0)
    .map((producto) => ({ producto, cantidad: cantidades.get(producto.id), notas: notas.get(producto.id) }))

  return { items, noEntendido }
}

// Órdenes del comerciante: "... cóbrale" y "¿cuánto llevo hoy?"
export function comando(frase) {
  const bajo = frase.toLowerCase()
  const texto = bajo.normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (/\bcuanto (llevo|vendi|he vendido|va|se ha vendido)\b|\bcorte\b/.test(texto)) {
    return { tipo: 'corte' }
  }
  const cobrar = /\b(cobrale|cobrar|cobra|cobralo)\b/.test(texto) && !/\bno (le )?cobr/.test(texto)
  // El resto conserva los acentos, para mostrar las notas como se dijeron
  return { tipo: 'pedido', cobrar, resto: bajo.replace(/\b(?:y\s+)?c[oó]bra(?:le|lo|r)?\b/g, ' ').trim() }
}
