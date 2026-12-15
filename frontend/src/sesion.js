const LLAVE = 'burropay-sesion'
let enMemoria = null // por si el navegador no deja guardar

export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(LLAVE))
  } catch {
    return enMemoria
  }
}

export function guardarSesion(sesion) {
  enMemoria = sesion
  try {
    if (sesion) localStorage.setItem(LLAVE, JSON.stringify(sesion))
    else localStorage.removeItem(LLAVE)
  } catch {
    /* queda solo en memoria */
  }
  window.dispatchEvent(new Event('sesion'))
}
