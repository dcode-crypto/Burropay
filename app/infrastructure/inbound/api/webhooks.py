import base64
import hashlib
import hmac
import json
import time

import httpx
from fastapi import APIRouter, HTTPException, Request

from app.application.use_cases.cobros import confirmar_pago

TOLERANCIA_SEGUNDOS = 300


def firma_valida(secreto: str, webhook_id: str, timestamp: str, cuerpo: bytes, firmas: str) -> bool:
    """Standard Webhooks: HMAC-SHA256 de 'id.timestamp.cuerpo' con el secreto (whsec_...)."""
    try:
        if abs(time.time() - int(timestamp)) > TOLERANCIA_SEGUNDOS:
            return False
        llave = base64.b64decode(secreto.removeprefix("whsec_"))
    except ValueError:
        return False
    mensaje = f"{webhook_id}.{timestamp}.".encode() + cuerpo
    esperada = base64.b64encode(hmac.new(llave, mensaje, hashlib.sha256).digest()).decode()
    for candidata in firmas.split():
        version, _, valor = candidata.partition(",")
        if version == "v1" and hmac.compare_digest(valor, esperada):
            return True
    return False


def crear_router_webhooks(repo_cobros, eventos, pey, secreto: str | None) -> APIRouter:
    r = APIRouter()

    @r.post("/webhooks/pey", status_code=202)
    async def recibir(request: Request):
        if not secreto:
            raise HTTPException(503, "Falta PEY_WEBHOOK_SECRET en el .env")
        cuerpo = await request.body()  # la firma se calcula sobre el cuerpo ORIGINAL
        h = request.headers
        if not firma_valida(secreto, h.get("webhook-id", ""), h.get("webhook-timestamp", ""),
                            cuerpo, h.get("webhook-signature", "")):
            raise HTTPException(401, "Firma inválida")
        try:
            evento = json.loads(cuerpo)
        except ValueError:
            raise HTTPException(400, "JSON inválido")
        if not eventos.registrar(h["webhook-id"], str(evento.get("type", "")), cuerpo.decode()):
            return {"estado": "repetido"}  # Pey reintentó; ya lo procesamos
        datos = evento.get("data", evento)  # por si Pey lo envuelve en "data"
        qr_id = datos.get("codiQrId")
        if qr_id:
            try:
                # El aviso solo despierta al servidor; la API de Pey confirma el pago y el monto.
                confirmar_pago(qr_id, repo_cobros, pey)
            except httpx.HTTPError:
                pass  # el GET /cobros/{id} lo volverá a verificar
        return {"estado": "ok"}

    return r
