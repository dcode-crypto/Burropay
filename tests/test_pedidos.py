from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)


def test_pedido():
    assert len(c.get("/productos").json()) == 3
    r = c.post("/pedidos", json={"items": [{"producto_id": 1, "cantidad": 3}, {"producto_id": 3, "cantidad": 1}]})
    assert r.status_code == 201
    assert float(r.json()["total"]) == 170
    assert c.post("/pedidos", json={"items": [{"producto_id": 99, "cantidad": 1}]}).status_code == 422
