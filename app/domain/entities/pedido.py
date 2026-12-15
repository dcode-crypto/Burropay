from dataclasses import dataclass
from decimal import Decimal


@dataclass
class Producto:
    id: int
    nombre: str
    precio: Decimal
    foto: str | None = None  # nombre del archivo guardado


@dataclass
class Linea:
    producto: Producto
    cantidad: int
    notas: str | None = None  # ej. "sin cebolla"

    @property
    def subtotal(self) -> Decimal:
        return self.producto.precio * self.cantidad
