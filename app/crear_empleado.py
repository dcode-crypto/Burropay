"""Crea un empleado o le cambia la contraseña:  python -m app.crear_empleado"""
import os
import secrets
import sys
from getpass import getpass
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine

from app.infrastructure.outbound.persistence.repo_empleados import RepoEmpleados
from app.infrastructure.outbound.seguridad.claves import crear_hash


def main():
    load_dotenv()
    empleados = RepoEmpleados(create_engine(os.getenv("DB_URL", "sqlite:///cobros.db")))
    if not empleados.hay_tabla():
        sys.exit("No existe la tabla EMPLEADO. Primero corre el script de bd_alex.")

    nombre = input("Nombre: ").strip()
    usuario = input("Usuario: ").strip()
    clave = getpass("Contraseña (mínimo 8, no se ve al escribir): ")
    if not usuario or len(clave) < 8:
        sys.exit("Falta el usuario o la contraseña tiene menos de 8 caracteres.")
    if clave != getpass("Repite la contraseña: "):
        sys.exit("Las contraseñas no coinciden.")
    empleados.guardar(usuario, nombre, crear_hash(clave))

    # Clave para firmar las sesiones: se genera una vez y se queda en .env
    env = Path(".env")
    actual = env.read_text() if env.exists() else ""
    if "SESION_SECRET=" not in actual:
        separador = "" if not actual or actual.endswith("\n") else "\n"
        env.write_text(f"{actual}{separador}SESION_SECRET={secrets.token_hex(32)}\n")

    print(f"Listo, ya puedes entrar con el usuario {usuario.lower()}")


if __name__ == "__main__":
    main()
