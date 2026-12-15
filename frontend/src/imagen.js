// Reduce la foto del celular (a veces pesa 8 MB) antes de subirla
export async function reducirImagen(archivo, maximo = 1200) {
  try {
    const bmp = await createImageBitmap(archivo)
    const escala = Math.min(1, maximo / Math.max(bmp.width, bmp.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(bmp.width * escala)
    lienzo.height = Math.round(bmp.height * escala)
    const ctx = lienzo.getContext('2d')
    ctx.fillStyle = '#fff' // los PNG transparentes quedan sobre blanco
    ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    ctx.drawImage(bmp, 0, 0, lienzo.width, lienzo.height)
    bmp.close()
    return (await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.85))) ?? archivo
  } catch {
    return archivo // si el navegador no puede, el servidor la reduce
  }
}
