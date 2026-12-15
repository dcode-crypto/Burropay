from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)


def nuevo():
    return c.post("/pedidos", json={"items": [{"producto_id": 1, "cantidad": 1}]}).json()


def estado(pedido_id):
    return next(p["estado"] for p in c.get("/pedidos?limite=100").json() if p["pedido_id"] == pedido_id)


def test_cancelar_pedido_sin_pagar():
    p = nuevo()
    assert c.post(f"/pedidos/{p['pedido_id']}/cancelar").status_code == 200
    assert estado(p["pedido_id"]) == "cancelado"


def test_no_cancela_un_pedido_pagado():
    p = nuevo()
    c.post(f"/dev/pagar/{p['cobro_id']}")
    assert c.post(f"/pedidos/{p['pedido_id']}/cancelar").status_code == 409
    assert estado(p["pedido_id"]) == "pagado"


def test_si_pagan_despues_de_cancelar_queda_pagado():
    p = nuevo()
    c.post(f"/pedidos/{p['pedido_id']}/cancelar")
    c.post(f"/dev/pagar/{p['cobro_id']}")
    assert estado(p["pedido_id"]) == "pagado"


def test_cancelar_pedido_que_no_existe():
    assert c.post("/pedidos/99999/cancelar").status_code == 404
