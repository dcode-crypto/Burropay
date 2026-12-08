from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, func, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.domain.entities.pedido import Producto
from app.infrastructure.outbound.persistence.repo_sqlite import Base


class ComercioTabla(Base):
    __tablename__ = "comercios"
    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str]


class ProductoTabla(Base):
    __tablename__ = "productos"
    id: Mapped[int] = mapped_column(primary_key=True)
    comercio_id: Mapped[int] = mapped_column(ForeignKey("comercios.id"))
    nombre: Mapped[str]
    precio_centavos: Mapped[int]
    activo: Mapped[bool] = mapped_column(default=True)


class PedidoTabla(Base):
    __tablename__ = "pedidos"
    id: Mapped[int] = mapped_column(primary_key=True)
    comercio_id: Mapped[int] = mapped_column(ForeignKey("comercios.id"))
    cobro_id: Mapped[str] = mapped_column(ForeignKey("cobros.id"), unique=True)
    creado_en: Mapped[datetime] = mapped_column(server_default=func.now())


class DetalleTabla(Base):
    __tablename__ = "pedido_detalle"
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id"), primary_key=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id"), primary_key=True)
    cantidad: Mapped[int]
    precio_centavos: Mapped[int]


MENU_EJEMPLO = [("Orden de pastor", 5000), ("Orden de suadero", 5500), ("Refresco", 2000)]


def a_producto(f):
    return Producto(f.id, f.nombre, Decimal(f.precio_centavos) / 100)


class RepoMenu:
    def __init__(self, engine):
        self.engine = engine
        Base.metadata.create_all(engine)
        with Session(engine) as s, s.begin():
            if s.get(ComercioTabla, 1) is None:  # datos de ejemplo la primera vez
                s.add(ComercioTabla(id=1, nombre="Taquitos"))
                s.flush()
                s.add_all(ProductoTabla(comercio_id=1, nombre=n, precio_centavos=p) for n, p in MENU_EJEMPLO)

    def productos(self):
        with Session(self.engine) as s:
            return [a_producto(f) for f in s.scalars(select(ProductoTabla).where(ProductoTabla.activo))]

    def producto(self, producto_id):
        with Session(self.engine) as s:
            f = s.get(ProductoTabla, producto_id)
            return a_producto(f) if f and f.activo else None

    def guardar_pedido(self, lineas, cobro_id) -> int:
        with Session(self.engine) as s, s.begin():
            pedido = PedidoTabla(comercio_id=1, cobro_id=cobro_id)
            s.add(pedido)
            s.flush()
            s.add_all(DetalleTabla(
                pedido_id=pedido.id, producto_id=l.producto.id, cantidad=l.cantidad,
                precio_centavos=int(l.producto.precio * 100),
            ) for l in lineas)
            return pedido.id
