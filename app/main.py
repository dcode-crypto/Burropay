import os
import secrets
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from fastapi.responses import FileResponse

from app.infrastructure.inbound.api.cobros import crear_router
from app.infrastructure.inbound.api.pedidos import crear_router_pedidos
from app.infrastructure.inbound.api.sesion import crear_sesion
from app.infrastructure.inbound.api.webhooks import crear_router_webhooks
from app.infrastructure.outbound.persistence.repo_empleados import RepoEmpleados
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

app = FastAPI(title="Cobros CoDi")
router_sesion, requiere_sesion = crear_sesion(
    RepoEmpleados(repo.engine), os.getenv("SESION_SECRET") or secrets.token_hex(32)
)
app.include_router(router_sesion)
app.include_router(crear_router(repo, pey))
app.include_router(crear_router_pedidos(RepoMenu(repo.engine), repo, pey, Depends(requiere_sesion)))
app.include_router(crear_router_webhooks(repo, RepoEventos(repo.engine), pey, os.getenv("PEY_WEBHOOK_SECRET")))


@app.get("/config", include_in_schema=False)
def config():
    return {"modo": "real" if isinstance(pey, PeyReal) else "falso"}


@app.get("/", include_in_schema=False)
def inicio():
    return FileResponse(Path(__file__).parent / "static" / "index.html")
