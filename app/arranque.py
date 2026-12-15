"""Primer usuario al publicar: sin terminal, con las variables ADMIN_USUARIO y ADMIN_CLAVE."""
import logging
from pathlib import Path

from app.infrastructure.outbound.seguridad.claves import crear_hash

log = logging.getLogger("uvicorn.error")
SCRIPT = Path(__file__).resolve().parent.parent / "bd_alex" / "cobro_bd_tablas_faltantes.sql"


def crear_admin_inicial(engine, empleados, usuario: str, clave: str, nombre: str | None = None) -> None:
    """Crea las tablas de empleados (si faltan) y el usuario, solo si todavía no existe."""
    if len(clave) < 8:
        log.error("ADMIN_CLAVE debe tener al menos 8 caracteres: no se creó el usuario")
        return
    if not empleados.hay_tabla():
        if engine.dialect.name != "sqlite" or not SCRIPT.exists():
            log.error("No existe la tabla EMPLEADO y no se pudo crear desde %s", SCRIPT)
            return
        conexion = engine.raw_connection()
        try:
            conexion.driver_connection.executescript(SCRIPT.read_text(encoding="utf-8"))
            conexion.commit()
        finally:
            conexion.close()
    if empleados.por_usuario(usuario) is None:  # nunca pisa una contraseña ya guardada
        empleados.guardar(usuario, nombre or usuario, crear_hash(clave))
        log.info("Usuario inicial creado: %s", usuario.strip().lower())
