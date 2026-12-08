from dataclasses import dataclass
from decimal import Decimal


@dataclass
class Producto:
    id: int
    nombre: str
    precio: Decimal


@dataclass
class Linea:
    producto: Producto
    cantidad: int

    @property
    def subtotal(self) -> Decimal:
        return self.producto.precio * self.cantidad
