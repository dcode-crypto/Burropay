const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })

export const formatoPesos = (n) => pesos.format(n)