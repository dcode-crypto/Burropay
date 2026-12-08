import os

from dotenv import load_dotenv
from fastapi import FastAPI

from app.infrastructure.inbound.api.cobros import crear_router
from app.infrastructure.inbound.api.pedidos import crear_router_pedidos
from app.infrastructure.outbound.persistence.repo_menu import RepoMenu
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
app.include_router(crear_router(repo, pey))
app.include_router(crear_router_pedidos(RepoMenu(repo.engine), repo, pey))
