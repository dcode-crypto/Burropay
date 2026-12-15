"""Una sola app para publicar: la API en /api y el frontend (frontend/dist) en todo lo demás.

    uvicorn app.produccion:web --host 0.0.0.0 --port 8000
"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.main import app as api

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


class PaginaWeb(StaticFiles):
    """Sirve el frontend; cualquier ruta de la app (/comprobante/..) devuelve index.html."""

    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as e:
            if e.status_code == 404:
                return await super().get_response("index.html", scope)
            raise


web = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
web.mount("/api", api)
web.mount("/", PaginaWeb(directory=DIST, html=True), name="web")
