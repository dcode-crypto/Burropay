from decimal import Decimal

from app.domain.entities.cobro import Cobro
from app.domain.ports.outbound.puertos import PasarelaPago, RepoCobros


def crear_cobro(monto: Decimal, concepto: str, repo: RepoCobros, pey: PasarelaPago) -> Cobro:
    cobro = Cobro(monto=monto, concepto=concepto)
    cobro.transaccion_id, cobro.qr = pey.crear_qr(cobro)
    repo.guardar(cobro)
    return cobro


def confirmar_pago(transaccion_id: str, repo: RepoCobros, pey: PasarelaPago) -> None:
    """Idempotente: un aviso repetido no cambia nada."""
    cobro = repo.por_transaccion(transaccion_id)
    if cobro is None or cobro.estado == "pagado":
        return
    pagada, monto = pey.consultar(transaccion_id)  # la API manda, no el webhook
    if pagada:
        cobro.marcar_pagado(monto)
        repo.guardar(cobro)
