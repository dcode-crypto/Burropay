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

function limpiar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita acentos
    .replace(/\bun par\b/g, 'dos')
    .replace(/[,.;]/g, ' y ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
}

const esNumero = (p) => p in NUMEROS || /^\d+$/.test(p)

// Parte la frase en trozos: uno por cada "y", "más" o cantidad nueva
function trocear(palabras) {
  const trozos = [[]]
  for (const p of palabras) {
    const actual = trozos[trozos.length - 1]
    if (p === 'y' || p === 'mas' || p === 'tambien') trozos.push([])
    else if (esNumero(p) && actual.some((x) => !RELLENO.has(x))) trozos.push([p])
    else actual.push(p)
  }
  return trozos.filter((t) => t.length)
}

export function interpretar(frase, productos) {
  const menu = productos.map((p) => ({ producto: p, palabras: limpiar(p.nombre) }))
  const cantidades = new Map()
  const noEntendido = []

  for (let trozo of trocear(limpiar(frase))) {
    const texto = trozo.join(' ')

    // Negaciones: no adivinamos, lo avisamos
    if (trozo.some((p) => p === 'no' || p === 'quita' || p === 'quitar')) {
      noEntendido.push(texto)
      continue
    }
    // "sin cebolla": el backend no guarda notas, se avisa aparte
    const sin = trozo.indexOf('sin')
    if (sin >= 0) {
      noEntendido.push(trozo.slice(sin).join(' '))
      trozo = trozo.slice(0, sin)
    }

    const candidatos = menu
      .map(({ producto, palabras }) => {
        const distintivas = palabras.filter((p) => !GENERICAS.has(p))
        const claves = distintivas.length ? distintivas : palabras
        return {
          producto,
          clave: claves.filter((p) => trozo.includes(p)).length,
          total: palabras.filter((p) => trozo.includes(p)).length,
          sobran: palabras.filter((p) => !trozo.includes(p)).length,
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
      if (trozo.some((p) => !RELLENO.has(p) && !esNumero(p))) noEntendido.push(texto)
      continue
    }

    const numero = trozo.find(esNumero)
    const cantidad = numero ? (NUMEROS[numero] ?? Number(numero)) : 1
    const id = mejor.producto.id
    cantidades.set(id, Math.min((cantidades.get(id) || 0) + cantidad, 100))
  }

  const items = productos
    .filter((p) => cantidades.get(p.id) > 0)
    .map((producto) => ({ producto, cantidad: cantidades.get(producto.id) }))

  return { items, noEntendido }
}

// Órdenes del comerciante: "... cóbrale" y "¿cuánto llevo hoy?"
export function comando(frase) {
  const texto = frase.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (/\bcuanto (llevo|vendi|he vendido|va|se ha vendido)\b|\bcorte\b/.test(texto)) {
    return { tipo: 'corte' }
  }
  const cobro = /\b(y )?(cobrale|cobrar|cobra|cobralo)\b/g
  const cobrar = cobro.test(texto) && !/\bno (le )?cobr/.test(texto)
  return { tipo: 'pedido', cobrar, resto: texto.replace(cobro, ' ').trim() }
}
