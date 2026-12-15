from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)


def test_las_notas_se_guardan_y_se_listan():
    r = c.post("/pedidos", json={"items": [
        {"producto_id": 1, "cantidad": 3, "notas": "sin cebolla"},
        {"producto_id": 3, "cantidad": 1},
    ]})
    assert r.status_code == 201
    p = next(x for x in c.get("/pedidos?limite=100").json() if x["pedido_id"] == r.json()["pedido_id"])
    assert p["items"][0] == {"cantidad": 3, "nombre": "Orden de pastor", "notas": "sin cebolla"}
    assert p["items"][1]["notas"] is None
    assert "3× Orden de pastor (sin cebolla)" in p["resumen"]


def test_nota_demasiado_larga_se_rechaza():
    r = c.post("/pedidos", json={"items": [{"producto_id": 1, "cantidad": 1, "notas": "x" * 81}]})
    assert r.status_code == 422


def test_misma_nota_en_producto_repetido_no_se_duplica():
    r = c.post("/pedidos", json={"items": [
        {"producto_id": 1, "cantidad": 1, "notas": "sin cebolla"},
        {"producto_id": 1, "cantidad": 2, "notas": "sin cebolla"},
        {"producto_id": 1, "cantidad": 1, "notas": "con todo"},
    ]})
    p = next(x for x in c.get("/pedidos?limite=100").json() if x["pedido_id"] == r.json()["pedido_id"])
    assert p["items"] == [{"cantidad": 4, "nombre": "Orden de pastor", "notas": "sin cebolla; con todo"}]
