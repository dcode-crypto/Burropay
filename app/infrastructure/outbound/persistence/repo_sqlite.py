from decimal import Decimal

from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from app.domain.entities.cobro import Cobro


class Base(DeclarativeBase):
    pass


class CobroTabla(Base):
    __tablename__ = "cobros"
    id: Mapped[str] = mapped_column(primary_key=True)
    monto_centavos: Mapped[int]  # dinero en enteros, sin errores de decimales
    concepto: Mapped[str]
    estado: Mapped[str]
    transaccion_id: Mapped[str | None] = mapped_column(unique=True)
    qr: Mapped[str | None]


def a_entidad(f: CobroTabla) -> Cobro:
    return Cobro(
        monto=Decimal(f.monto_centavos) / 100, concepto=f.concepto, id=f.id,
        estado=f.estado, transaccion_id=f.transaccion_id, qr=f.qr,
    )


class RepoSQLite:
    def __init__(self, url: str = "sqlite:///cobros.db"):
        self.engine = create_engine(url)
        Base.metadata.create_all(self.engine)

    def guardar(self, cobro: Cobro) -> None:
        with Session(self.engine) as s, s.begin():
            s.merge(CobroTabla(
                id=cobro.id, monto_centavos=int(cobro.monto * 100), concepto=cobro.concepto,
                estado=cobro.estado, transaccion_id=cobro.transaccion_id, qr=cobro.qr,
            ))

    def por_id(self, cobro_id: str) -> Cobro | None:
        with Session(self.engine) as s:
            fila = s.get(CobroTabla, cobro_id)
            return a_entidad(fila) if fila else None

    def por_transaccion(self, transaccion_id: str) -> Cobro | None:
        with Session(self.engine) as s:
            fila = s.scalar(select(CobroTabla).where(CobroTabla.transaccion_id == transaccion_id))
            return a_entidad(fila) if fila else None
