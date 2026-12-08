from decimal import Decimal

import httpx

from app.domain.entities.cobro import Cobro
from app.infrastructure.outbound.pey.pey import PeyReal


def responder(req):
    assert req.headers["Authorization"] == "Bearer llave"
    if req.method == "POST":
        return httpx.Response(201, json={"id": "qr1", "qrString": "datos"})
    return httpx.Response(200, json={"items": [{"status": "PAID", "amount": 0.01}], "nextToken": None})


def test_adaptador():
    pey = PeyReal("llave", transport=httpx.MockTransport(responder))
    assert pey.crear_qr(Cobro(Decimal("0.01"), "x")) == ("qr1", "datos")
    assert pey.consultar("qr1") == (True, Decimal("0.01"))
