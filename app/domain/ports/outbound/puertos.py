from decimal import Decimal
from typing import Protocol

from app.domain.entities.cobro import Cobro


class PasarelaPago(Protocol):
    def crear_qr(self, cobro: Cobro) -> tuple[str, str]:
        """Regresa (transaccion_id, qr)."""

    def consultar(self, transaccion_id: str) -> tuple[bool, Decimal]:
        """Regresa (esta_pagada, monto)."""


class RepoCobros(Protocol):
    def guardar(self, cobro: Cobro) -> None: ...
    def por_id(self, cobro_id: str) -> Cobro | None: ...
    def por_transaccion(self, transaccion_id: str) -> Cobro | None: ...
