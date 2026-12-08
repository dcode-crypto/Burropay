import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.application.use_cases.pedidos import crear_pedido


class Item(BaseModel):
    producto_id: int
    cantidad: int = Field(gt=0, le=100)


class NuevoPedido(BaseModel):
    items: list[Item] = Field(min_length=1)


def crear_router_pedidos(menu, repo_cobros, pey) -> APIRouter:
    r = APIRouter()

    @r.get("/productos")
    def productos():
        return menu.productos()

    @r.post("/pedidos", status_code=201)
    def nuevo(datos: NuevoPedido):
        items: dict[int, int] = {}
        for i in datos.items:  # junta productos repetidos
            items[i.producto_id] = items.get(i.producto_id, 0) + i.cantidad
        try:
            pedido_id, cobro = crear_pedido(items, menu, repo_cobros, pey)
        except ValueError as e:
            raise HTTPException(422, str(e))
        except httpx.HTTPStatusError as e:
            raise HTTPException(502, f"Pey respondió {e.response.status_code}: {e.response.text}")
        return {"pedido_id": pedido_id, "total": cobro.monto, "cobro_id": cobro.id,
                "qr_url": f"/cobros/{cobro.id}/qr.png"}

    return r
