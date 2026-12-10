# Cobros CoDi (demo: taquitos)

Backend FastAPI con arquitectura hexagonal para cobrar con CoDi usando la API de Pey.

## Correr

    python3 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python -m uvicorn app.main:app --reload

- Pantalla de cobro: http://127.0.0.1:8000/
- Documentación de la API: http://127.0.0.1:8000/docs
- Pruebas: `.venv/bin/python -m pytest`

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
| `GET /productos`, `POST /productos`, `PATCH /productos/{id}` | ver y administrar el menú |
| `POST /pedidos` | crea pedido + cobro; el total lo calcula el servidor |
| `GET /pedidos` | ventas recientes |
| `GET /cobros/{id}` | estado (pregunta a Pey si ya se pagó) |
| `GET /cobros/{id}/qr.png` | imagen del QR |
| `POST /webhooks/pey` | aviso de pago de Pey (verifica firma) |
| `POST /dev/pagar/{id}` | solo modo falso |
