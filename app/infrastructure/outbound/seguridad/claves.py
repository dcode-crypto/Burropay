"""Contraseñas con hash (scrypt) y sesiones firmadas. Solo librería estándar."""
import base64
import hashlib
import hmac
import secrets
import time

N, R, P = 2**14, 8, 1
DURACION = 12 * 60 * 60  # una sesión dura 12 horas


def _scrypt(clave: str, sal: bytes) -> bytes:
    return hashlib.scrypt(clave.encode(), salt=sal, n=N, r=R, p=P, dklen=32)


def crear_hash(clave: str) -> str:
    sal = secrets.token_bytes(16)  # distinta para cada contraseña
    return f"scrypt${base64.b64encode(sal).decode()}${base64.b64encode(_scrypt(clave, sal)).decode()}"


def verificar(clave: str, guardado: str) -> bool:
    try:
        metodo, sal, esperado = guardado.split("$")
        if metodo != "scrypt":
            return False
        return hmac.compare_digest(_scrypt(clave, base64.b64decode(sal)), base64.b64decode(esperado))
    except (ValueError, AttributeError):
        return False  # vacío o guardado en texto plano: no entra


def _firma(datos: str, secreto: str) -> str:
    return hmac.new(secreto.encode(), datos.encode(), hashlib.sha256).hexdigest()


def crear_token(empleado_id: int, secreto: str) -> str:
    datos = f"{empleado_id}.{int(time.time()) + DURACION}"
    return f"{datos}.{_firma(datos, secreto)}"


def leer_token(token: str, secreto: str) -> int | None:
    try:
        empleado_id, vence, firma = token.split(".")
        if not hmac.compare_digest(firma.encode(), _firma(f"{empleado_id}.{vence}", secreto).encode()):
            return None
        return int(empleado_id) if int(vence) > time.time() else None
    except ValueError:
        return None
