```mermaid
erDiagram
    comercios ||--o{ productos : tiene
    comercios ||--o{ pedidos : recibe
    cobros ||--|| pedidos : "se paga con"
    pedidos ||--o{ pedido_detalle : contiene
    productos ||--o{ pedido_detalle : "se vende en"

    comercios {
        int id PK
        string nombre
    }
    productos {
        int id PK
        int comercio_id FK
        string nombre
        int precio_centavos
        bool activo
    }
    pedidos {
        int id PK
        int comercio_id FK
        string cobro_id FK
        datetime creado_en
    }
    pedido_detalle {
        int pedido_id PK
        int producto_id PK
        int cantidad
        int precio_centavos
    }
    cobros {
        string id PK
        int monto_centavos
        string concepto
        string estado
        string transaccion_id
        string qr
    }
    eventos_webhook {
        string webhook_id PK
        string tipo
        string payload
        datetime recibido_en
    }
```
