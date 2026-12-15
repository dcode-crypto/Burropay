from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, func, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.domain.entities.pedido import Producto
from app.infrastructure.outbound.persistence.repo_sqlite import Base, CobroTabla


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


MENU_EJEMPLO = [
    ("Orden de pastor", 5000),
    ("Orden de suadero", 5500),
    ("Refresco", 2000),
    ("Agua de horchata", 1800),
]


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

    def crear_producto(self, nombre: str, precio_centavos: int) -> Producto:
        with Session(self.engine) as s, s.begin():
            f = ProductoTabla(comercio_id=1, nombre=nombre, precio_centavos=precio_centavos)
            s.add(f)
            s.flush()
            return a_producto(f)

    def actualizar_producto(self, producto_id: int, nombre=None, precio_centavos=None, activo=None):
        with Session(self.engine) as s, s.begin():
            f = s.get(ProductoTabla, producto_id)
            if f is None:
                return None
            if nombre is not None:
                f.nombre = nombre
            if precio_centavos is not None:
                f.precio_centavos = precio_centavos
            if activo is not None:
                f.activo = activo
            return a_producto(f)

    def cobro_de(self, pedido_id: int) -> str | None:
        with Session(self.engine) as s:
            pedido = s.get(PedidoTabla, pedido_id)
            return pedido.cobro_id if pedido else None

    def listar_pedidos(self, limite: int = 20) -> list[dict]:
        """Los más recientes primero, con total, estado del pago y resumen de lo vendido."""
        with Session(self.engine) as s:
            pedidos = s.execute(
                select(PedidoTabla, CobroTabla)
                .join(CobroTabla, CobroTabla.id == PedidoTabla.cobro_id)
                .order_by(PedidoTabla.id.desc())
                .limit(limite)
            ).all()
            salida = []
            for pedido, cobro in pedidos:
                filas = s.execute(
                    select(ProductoTabla.nombre, DetalleTabla.cantidad)
                    .join(ProductoTabla, ProductoTabla.id == DetalleTabla.producto_id)
                    .where(DetalleTabla.pedido_id == pedido.id)
                ).all()
                salida.append({
                    "pedido_id": pedido.id,
                    "cobro_id": cobro.id,
                    "total": Decimal(cobro.monto_centavos) / 100,
                    "estado": cobro.estado,
                    "creado_en": pedido.creado_en.isoformat(),
                    "resumen": ", ".join(f"{c}× {n}" for n, c in filas),
                })
            return salida
