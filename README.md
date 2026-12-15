# Cobros CoDi (demo: taquitos)

Backend FastAPI con arquitectura hexagonal para cobrar con CoDi usando la API de Pey.

## BurroPay para comerciantes

Una sola app para el comerciante: toma el pedido **hablando** ("dos de pastor y una horchata, cóbrale") o **tocando** los productos, muestra el QR CoDi del cobro, avisa en voz alta cuando se paga y lleva el corte del día. El cliente no instala nada: escanea el QR con la app de su banco.

## Correr

Backend (carpeta principal):

    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt "fastapi[standard]"
    fastapi dev app/main.py

Frontend (otra terminal):

    cd frontend
    npm install
    npm run dev

Abre **Google Chrome** en http://localhost:5173 (la voz no funciona en Firefox).

## Primer uso

1. Crea las tablas de empleados: `bd_alex/cobro_bd_tablas_faltantes.sql` (una sola vez, sobre `cobros.db`).
2. Crea tu usuario: `python -m app.crear_empleado` (la contraseña se guarda con hash scrypt).
3. Entra, agrega tus productos en **Mi menú** y empieza a cobrar. Las fotos se suben desde **Mi menú** (botón “Subir foto”, con la cámara o la galería); se guardan en la carpeta `fotos/` del backend, que no se sube a GitHub: respáldala. Como alternativa también se leen de `frontend/public/productos/` (ver `LEEME.txt`).

Notas por producto: al dictar “tres tacos al pastor sin cebolla” (o escribirlas en el pedido en curso) la nota se guarda con el pedido y se muestra en las tarjetas.

- Documentación de la API: http://127.0.0.1:8000/docs
- Pruebas: `python -m pytest`

## Publicarla en internet

Se publica como un solo servicio (el `Dockerfile` construye el frontend y lo sirve junto con la API, en `/api`). Necesita HTTPS para que funcione el micrófono, y un disco permanente montado en `/data` (ahí se guardan `cobros.db` y las fotos).

1. Sube el repo a GitHub (debe incluir la carpeta `bd_alex/`).
2. En el hosting crea un servicio desde el repo (detecta el `Dockerfile`) y monta un volumen en `/data`.
3. Pon las variables de `.env.ejemplo` en el panel del hosting (`PEY_MODO`, `PEY_API_KEY`, `PEY_WEBHOOK_SECRET`, `ADMIN_USUARIO`, `ADMIN_CLAVE`, `SESION_SECRET`).
4. Genera el dominio público y, en Pey, registra el webhook: `https://TU-DOMINIO/api/webhooks/pey`.
5. Entra con `ADMIN_USUARIO` y `ADMIN_CLAVE`; el usuario se crea solo la primera vez.

Probar la versión de publicación en tu computadora: `cd frontend && npm run build`, y luego `uvicorn app.produccion:web --port 8080`.

## .env (nunca se sube a GitHub)

    PEY_MODO=falso            # "real" cobra dinero de verdad
    PEY_API_KEY=              # solo en modo real
    PEY_WEBHOOK_SECRET=       # secreto del webhook (whsec_...), para POST /webhooks/pey

Sin `.env` la app arranca en modo falso: el botón "Simular pago" hace las veces del cliente.

## Base de datos (SQLite, archivo `cobros.db`)

| Tabla | Qué guarda |
|---|---|
| `comercios` | el negocio |
| `productos` | menú (precio en centavos; `activo` en vez de borrar) |
| `pedidos` / `pedido_detalle` | qué se vendió, con el precio de ese momento |
| `cobros` | el pago CoDi de cada pedido y su estado |
| `eventos_webhook` | avisos de Pey ya recibidos (evita procesar uno dos veces) |

## Endpoints

| | |
|---|---|
| `POST /login` | entrar como empleado; devuelve un token de sesión |
| `GET /productos` | menú (público) |
| `POST /productos`, `PATCH /productos/{id}` | administrar el menú (requiere sesión) |
| `POST /pedidos` | crea pedido + cobro; el total lo calcula el servidor |
| `GET /pedidos`, `POST /pedidos/{id}/cancelar` | ventas recientes y cancelación (requiere sesión) |
| `GET /cobros/{id}` | estado (pregunta a Pey si ya se pagó) |
| `GET /cobros/{id}/qr.png` | imagen del QR |
| `POST /webhooks/pey` | aviso de pago de Pey (verifica firma) |
| `POST /dev/pagar/{id}` | solo modo falso |
