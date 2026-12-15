from decimal import Decimal

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.application.use_cases.pedidos import cancelar_pedido, crear_pedido


class Item(BaseModel):
    producto_id: int
    cantidad: int = Field(gt=0, le=100)


class NuevoPedido(BaseModel):
    items: list[Item] = Field(min_length=1)


class NuevoProducto(BaseModel):
    nombre: str = Field(min_length=1, max_length=40)
    precio: Decimal = Field(gt=0, le=10000, decimal_places=2)


class CambiosProducto(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=40)
    precio: Decimal | None = Field(default=None, gt=0, le=10000, decimal_places=2)
    activo: bool | None = None


def crear_router_pedidos(menu, repo_cobros, pey, sesion) -> APIRouter:
    r = APIRouter()
    solo_vendedor = [sesion]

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

    @r.get("/pedidos", dependencies=solo_vendedor)
    def listar(limite: int = 20):
        return menu.listar_pedidos(min(max(limite, 1), 100))

    @r.post("/pedidos/{pedido_id}/cancelar", dependencies=solo_vendedor)
    def cancelar(pedido_id: int):
        try:
            cancelar_pedido(pedido_id, menu, repo_cobros, pey)
        except LookupError as e:
            raise HTTPException(404, str(e))
        except ValueError as e:
            raise HTTPException(409, str(e))
        except httpx.HTTPError:
            raise HTTPException(502, "No pudimos consultar a Pey; el pedido no se canceló")
        return {"estado": "cancelado"}

    @r.post("/productos", status_code=201, dependencies=solo_vendedor)
    def crear_producto(datos: NuevoProducto):
        return menu.crear_producto(datos.nombre, int(datos.precio * 100))

    @r.patch("/productos/{producto_id}", dependencies=solo_vendedor)
    def cambiar_producto(producto_id: int, datos: CambiosProducto):
        precio = int(datos.precio * 100) if datos.precio is not None else None
        producto = menu.actualizar_producto(producto_id, datos.nombre, precio, datos.activo)
        if producto is None:
            raise HTTPException(404, "No existe")
        return producto

    return r
