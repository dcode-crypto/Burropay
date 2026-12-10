import base64
import hashlib
import hmac
import json
import os
import time

from fastapi.testclient import TestClient

from app.main import app, pey

c = TestClient(app)
SECRETO = base64.b64decode(os.environ["PEY_WEBHOOK_SECRET"].removeprefix("whsec_"))


def firmar(webhook_id, cuerpo: bytes, ts=None):
    ts = str(ts or int(time.time()))
    firma = base64.b64encode(hmac.new(SECRETO, f"{webhook_id}.{ts}.".encode() + cuerpo, hashlib.sha256).digest()).decode()
    return {"webhook-id": webhook_id, "webhook-timestamp": ts, "webhook-signature": f"v1,{firma}",
            "content-type": "application/json"}


def nuevo_pedido():
    return c.post("/pedidos", json={"items": [{"producto_id": 1, "cantidad": 1}]}).json()


def test_webhook_marca_pagado_y_es_idempotente():
    p = nuevo_pedido()
    tx = c.get(f"/cobros/{p['cobro_id']}").json()["transaccion_id"]
    pey.simular_pago(tx)  # el cliente paga en el banco
    cuerpo = json.dumps({"type": "codi.qr.payment_received", "codiQrId": tx, "amount": 50}).encode()
    r = c.post("/webhooks/pey", content=cuerpo, headers=firmar("evt_1", cuerpo))
    assert r.status_code == 202 and r.json()["estado"] == "ok"
    assert c.get(f"/cobros/{p['cobro_id']}").json()["estado"] == "pagado"
    r = c.post("/webhooks/pey", content=cuerpo, headers=firmar("evt_1", cuerpo))  # reintento de Pey
    assert r.json()["estado"] == "repetido"


def test_webhook_rechaza_firmas_malas():
    cuerpo = b'{"type":"x"}'
    mala = firmar("evt_2", cuerpo)
    mala["webhook-signature"] = "v1,AAAA"
    assert c.post("/webhooks/pey", content=cuerpo, headers=mala).status_code == 401
    vieja = firmar("evt_3", cuerpo, ts=int(time.time()) - 3600)
    assert c.post("/webhooks/pey", content=cuerpo, headers=vieja).status_code == 401
    assert c.post("/webhooks/pey", content=cuerpo).status_code == 401


def test_webhook_no_paga_si_pey_dice_que_no():
    p = nuevo_pedido()
    tx = c.get(f"/cobros/{p['cobro_id']}").json()["transaccion_id"]
    cuerpo = json.dumps({"type": "codi.qr.payment_received", "codiQrId": tx}).encode()
    c.post("/webhooks/pey", content=cuerpo, headers=firmar("evt_4", cuerpo))
    assert c.get(f"/cobros/{p['cobro_id']}").json()["estado"] == "pendiente"  # nadie pagó de verdad


def test_menu_y_ventas():
    assert c.get("/").status_code == 200
    assert c.get("/config").json()["modo"] == "falso"
    nuevo = c.post("/productos", json={"nombre": "Gringa", "precio": "65.50"}).json()
    assert nuevo["precio"] == 65.5
    assert c.patch(f"/productos/{nuevo['id']}", json={"activo": False}).json()["id"] == nuevo["id"]
    assert all(p["id"] != nuevo["id"] for p in c.get("/productos").json())
    assert c.patch("/productos/9999", json={"activo": False}).status_code == 404
    assert c.post("/productos", json={"nombre": "x", "precio": "0"}).status_code == 422
    ventas = c.get("/pedidos").json()
    assert ventas and {"pedido_id", "total", "estado", "resumen"} <= ventas[0].keys()
