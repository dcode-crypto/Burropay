"""Lee la tabla EMPLEADO (la crea el script bd_alex/cobro_bd_tablas_faltantes.sql)."""
from datetime import datetime

from sqlalchemy import func, inspect, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class BaseEmpleados(DeclarativeBase):  # aparte, para no crear la tabla sin querer
    pass


class EmpleadoTabla(BaseEmpleados):
    __tablename__ = "EMPLEADO"
    id: Mapped[int] = mapped_column("Empleado_Id", primary_key=True)
    nombre: Mapped[str | None] = mapped_column("Nombre")
    usuario: Mapped[str | None] = mapped_column("Usuario")
    contrasenia: Mapped[str | None] = mapped_column("Contrasenia")  # aquí va el hash
    fecha_baja: Mapped[datetime | None] = mapped_column("Fecha_Baja")


class RepoEmpleados:
    def __init__(self, engine):
        self.engine = engine

    def hay_tabla(self) -> bool:
        return inspect(self.engine).has_table("EMPLEADO")

    def por_usuario(self, usuario: str):
        """Empleado activo con ese usuario, o None."""
        with Session(self.engine) as s:
            return s.scalar(select(EmpleadoTabla).where(
                func.lower(EmpleadoTabla.usuario) == usuario.strip().lower(),
                EmpleadoTabla.fecha_baja.is_(None),
            ))

    def por_id(self, empleado_id: int):
        with Session(self.engine) as s:
            e = s.get(EmpleadoTabla, empleado_id)
            return e if e and e.fecha_baja is None else None

    def guardar(self, usuario: str, nombre: str, hash_clave: str) -> None:
        """Crea el empleado, o le cambia la contraseña si ya existe."""
        usuario = usuario.strip().lower()
        with Session(self.engine) as s, s.begin():
            e = s.scalar(select(EmpleadoTabla).where(func.lower(EmpleadoTabla.usuario) == usuario))
            if e is None:
                e = EmpleadoTabla(usuario=usuario)
                s.add(e)
            e.nombre = nombre
            e.contrasenia = hash_clave
