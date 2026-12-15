from dataclasses import dataclass, field
from decimal import Decimal
from uuid import uuid4


@dataclass
class Cobro:
    monto: Decimal
    concepto: str
    id: str = field(default_factory=lambda: uuid4().hex)
    estado: str = "pendiente"
    transaccion_id: str | None = None
    qr: str | None = None

    def cancelar(self) -> None:
        if self.estado == "pagado":
            raise ValueError("El pedido ya está pagado, no se puede cancelar")
        self.estado = "cancelado"

    def marcar_pagado(self, monto_recibido: Decimal) -> None:
        if monto_recibido != self.monto:
            raise ValueError("El monto no coincide")
        self.estado = "pagado"
