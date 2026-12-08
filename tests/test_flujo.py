from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)


def test_flujo():
    cobro = c.post("/cobros", json={"monto": "0.01", "concepto": "prueba"}).json()
    assert cobro["estado"] == "pendiente"
    for _ in range(2):
        assert c.post(f"/dev/pagar/{cobro['id']}").json()["estado"] == "pagado"
    assert c.get(f"/cobros/{cobro['id']}").json()["estado"] == "pagado"


def test_errores():
    assert c.post("/cobros", json={"monto": 0, "concepto": "x"}).status_code == 422
    assert c.get("/cobros/nada").status_code == 404
