from decimal import Decimal

from app.application.use_cases.cobros import confirmar_pago, crear_cobro
from app.domain.entities.pedido import Linea


def crear_pedido(items: dict[int, int], menu, repo_cobros, pey, notas: dict[int, str] | None = None):
    """items = {producto_id: cantidad}. El total lo calcula el servidor, no el cliente."""
    notas = notas or {}
    lineas = []
    for producto_id, cantidad in items.items():
        producto = menu.producto(producto_id)
        if producto is None:
            raise ValueError(f"No existe el producto {producto_id}")
        lineas.append(Linea(producto, cantidad, notas.get(producto_id)))
    total = sum((l.subtotal for l in lineas), Decimal("0"))
    cobro = crear_cobro(total, "Pedido de taquitos", repo_cobros, pey)
    return menu.guardar_pedido(lineas, cobro.id), cobro


def cancelar_pedido(pedido_id: int, menu, repo_cobros, pey) -> None:
    cobro_id = menu.cobro_de(pedido_id)
    if cobro_id is None:
        raise LookupError("No existe el pedido")
    # Antes de cancelar preguntamos a Pey: quizá el cliente acaba de pagar
    confirmar_pago(repo_cobros.por_id(cobro_id).transaccion_id, repo_cobros, pey)
    cobro = repo_cobros.por_id(cobro_id)
    cobro.cancelar()
    repo_cobros.guardar(cobro)
