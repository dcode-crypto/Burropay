from decimal import Decimal
from uuid import uuid4


class PeyFalso:
    """El monto va dentro del id, para que funcione aun después de reiniciar."""

    def __init__(self):
        self.pagadas: set[str] = set()

    def crear_qr(self, cobro):
        tx = f"tx_{uuid4().hex[:10]}_{cobro.monto}"
        return tx, f"QR-FALSO:{tx}"

    def consultar(self, transaccion_id):
        if transaccion_id not in self.pagadas:
            return False, Decimal("0")
        return True, Decimal(transaccion_id.split("_")[2])

    def simular_pago(self, transaccion_id):
        self.pagadas.add(transaccion_id)
