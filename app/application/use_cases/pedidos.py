from decimal import Decimal

from app.application.use_cases.cobros import crear_cobro
from app.domain.entities.pedido import Linea


def crear_pedido(items: dict[int, int], menu, repo_cobros, pey):
    """items = {producto_id: cantidad}. El total lo calcula el servidor, no el cliente."""
    lineas = []
    for producto_id, cantidad in items.items():
        producto = menu.producto(producto_id)
        if producto is None:
            raise ValueError(f"No existe el producto {producto_id}")
        lineas.append(Linea(producto, cantidad))
    total = sum((l.subtotal for l in lineas), Decimal("0"))
    cobro = crear_cobro(total, "Pedido de taquitos", repo_cobros, pey)
    return menu.guardar_pedido(lineas, cobro.id), cobro
