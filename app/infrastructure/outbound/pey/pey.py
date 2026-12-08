from decimal import Decimal

import httpx


class PeyReal:
    """Adaptador de la API de Pey. Aquí el 'transaccion_id' del cobro es el id del QR."""

    def __init__(self, api_key: str, transport=None):
        self.http = httpx.Client(
            base_url="https://api.pey.mx",
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=15,
            transport=transport,
        )

    def crear_qr(self, cobro):
        r = self.http.post("/codi/qr", json={
            "amount": float(cobro.monto),
            "concept": cobro.concepto,
            "expiration": 900,  # 15 minutos
            "metadata": {"cobroId": cobro.id},
        })
        r.raise_for_status()
        datos = r.json()
        return datos["id"], datos["qrString"]

    def consultar(self, qr_id):
        r = self.http.get(f"/transaction/codi/qr/{qr_id}")
        if r.status_code == 404:  # todavía sin pagos
            return False, Decimal("0")
        r.raise_for_status()
        for t in r.json()["items"]:
            if t["status"] == "PAID":
                return True, Decimal(str(t["amount"]))
        return False, Decimal("0")
