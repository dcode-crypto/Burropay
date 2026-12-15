import os
import secrets
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.arranque import crear_admin_inicial
from app.infrastructure.inbound.api.cobros import crear_router
from app.infrastructure.inbound.api.pedidos import crear_router_pedidos
from app.infrastructure.inbound.api.sesion import crear_sesion
from app.infrastructure.inbound.api.webhooks import crear_router_webhooks
from app.infrastructure.outbound.persistence.repo_empleados import RepoEmpleados
from app.infrastructure.outbound.almacen_fotos import AlmacenFotos
from app.infrastructure.outbound.persistence.repo_menu import RepoMenu
from app.infrastructure.outbound.persistence.repo_eventos import RepoEventos
from app.infrastructure.outbound.persistence.repo_sqlite import RepoSQLite
from app.infrastructure.outbound.pey.pey import PeyReal
from app.infrastructure.outbound.pey.pey_falso import PeyFalso

load_dotenv()

if os.getenv("PEY_MODO") == "real":
    pey = PeyReal(os.environ["PEY_API_KEY"])
else:
    pey = PeyFalso()

repo = RepoSQLite(os.getenv("DB_URL", "sqlite:///cobros.db"))
fotos = AlmacenFotos(os.getenv("FOTOS_DIR", "fotos"))

app = FastAPI(title="Cobros CoDi")
empleados = RepoEmpleados(repo.engine)
if os.getenv("ADMIN_USUARIO") and os.getenv("ADMIN_CLAVE"):
    crear_admin_inicial(repo.engine, empleados, os.environ["ADMIN_USUARIO"], os.environ["ADMIN_CLAVE"], os.getenv("ADMIN_NOMBRE"))
router_sesion, requiere_sesion = crear_sesion(empleados, os.getenv("SESION_SECRET") or secrets.token_hex(32))
app.include_router(router_sesion)
app.include_router(crear_router(repo, pey))
app.include_router(crear_router_pedidos(RepoMenu(repo.engine), repo, pey, Depends(requiere_sesion), fotos))
app.mount("/fotos", StaticFiles(directory=fotos.carpeta), name="fotos")
app.include_router(crear_router_webhooks(repo, RepoEventos(repo.engine), pey, os.getenv("PEY_WEBHOOK_SECRET")))


@app.get("/config", include_in_schema=False)
def config():
    return {"modo": "real" if isinstance(pey, PeyReal) else "falso"}


@app.get("/", include_in_schema=False)
def inicio():
    return FileResponse(Path(__file__).parent / "static" / "index.html")
