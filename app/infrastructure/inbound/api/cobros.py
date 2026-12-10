from decimal import Decimal
from io import BytesIO

import httpx
import qrcode
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

from app.application.use_cases.cobros import confirmar_pago, crear_cobro


class NuevoCobro(BaseModel):
    monto: Decimal = Field(gt=0, decimal_places=2)
    concepto: str = Field(min_length=1, max_length=40)


def crear_router(repo, pey) -> APIRouter:
    r = APIRouter()

    def buscar(cobro_id: str):
        cobro = repo.por_id(cobro_id)
        if cobro is None:
            raise HTTPException(404, "No existe")
        return cobro

    @r.post("/cobros", status_code=201)
    def nuevo(datos: NuevoCobro):
        try:
            return crear_cobro(datos.monto, datos.concepto, repo, pey)
        except httpx.HTTPStatusError as e:
            raise HTTPException(502, f"Pey respondió {e.response.status_code}: {e.response.text}")

    @r.get("/cobros/{cobro_id}")
    def ver(cobro_id: str):
        cobro = buscar(cobro_id)
        try:
            confirmar_pago(cobro.transaccion_id, repo, pey)  # pregunta si ya se pagó
        except httpx.HTTPError:
            pass  # si Pey no contesta ahorita, regresamos el estado que ya tenemos
        return buscar(cobro_id)

    @r.get("/cobros/{cobro_id}/qr.png")
    def imagen(cobro_id: str):
        salida = BytesIO()
        qrcode.make(buscar(cobro_id).qr).save(salida, format="PNG")
        return Response(salida.getvalue(), media_type="image/png")

    # Solo existe con el Pey falso
    if hasattr(pey, "simular_pago"):
        @r.post("/dev/pagar/{cobro_id}")
        def simular(cobro_id: str):
            cobro = buscar(cobro_id)
            pey.simular_pago(cobro.transaccion_id)
            confirmar_pago(cobro.transaccion_id, repo, pey)
            return buscar(cobro_id)

    return r
