import time

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from app.infrastructure.outbound.seguridad.claves import crear_hash, crear_token, leer_token, verificar

MAX_FALLOS, ESPERA = 5, 5 * 60
HASH_DE_RELLENO = crear_hash("relleno")  # así tarda igual si el usuario no existe


class Credenciales(BaseModel):
    usuario: str = Field(min_length=1, max_length=50)
    contrasenia: str = Field(min_length=1, max_length=128)


def crear_sesion(empleados, secreto: str):
    """Devuelve el router de /login y la función que protege las rutas del vendedor."""
    r = APIRouter()
    fallos: dict[str, list[float]] = {}

    @r.post("/login")
    def login(datos: Credenciales):
        if not empleados.hay_tabla():
            raise HTTPException(503, "Falta crear la tabla EMPLEADO")
        usuario = datos.usuario.strip().lower()
        recientes = [t for t in fallos.get(usuario, []) if time.time() - t < ESPERA]
        if len(recientes) >= MAX_FALLOS:
            raise HTTPException(429, "Demasiados intentos, espera 5 minutos")
        empleado = empleados.por_usuario(usuario)
        correcta = verificar(datos.contrasenia, empleado.contrasenia if empleado else HASH_DE_RELLENO)
        if not (empleado and correcta):
            fallos[usuario] = recientes + [time.time()]
            raise HTTPException(401, "Usuario o contraseña incorrectos")
        fallos.pop(usuario, None)
        return {"token": crear_token(empleado.id, secreto), "nombre": empleado.nombre}

    bearer = HTTPBearer(auto_error=False)

    def requiere_sesion(credencial: HTTPAuthorizationCredentials | None = Depends(bearer)):
        empleado_id = leer_token(credencial.credentials, secreto) if credencial else None
        if empleado_id is None or empleados.por_id(empleado_id) is None:
            raise HTTPException(401, "Inicia sesión")

    return r, requiere_sesion
