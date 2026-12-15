import io
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app, fotos

c = TestClient(app)


def imagen(formato="PNG", tamano=(1600, 900), color="red"):
    b = io.BytesIO()
    Image.new("RGB", tamano, color).save(b, formato)
    return b.getvalue()


def subir(datos, producto=1, nombre="foto.png"):
    return c.post(f"/productos/{producto}/foto", files={"archivo": (nombre, datos, "image/png")})


def foto_de(producto):
    return next(p for p in c.get("/productos").json() if p["id"] == producto)["foto"]


def test_sube_foto_la_reduce_y_la_sirve():
    r = subir(imagen())
    assert r.status_code == 200
    nombre = r.json()["foto"]
    assert foto_de(1) == nombre and nombre.endswith(".jpg")
    resp = c.get(f"/fotos/{nombre}")
    assert resp.status_code == 200 and resp.headers["content-type"] == "image/jpeg"
    assert Image.open(io.BytesIO(resp.content)).size == (800, 600)


def test_al_cambiar_la_foto_se_borra_la_anterior():
    primera = subir(imagen(), producto=2).json()["foto"]
    segunda = subir(imagen("JPEG", color="blue"), producto=2).json()["foto"]
    assert primera != segunda
    assert not (Path(fotos.carpeta) / primera).exists() and (Path(fotos.carpeta) / segunda).exists()


def test_quitar_foto():
    nombre = subir(imagen(), producto=3).json()["foto"]
    assert c.delete("/productos/3/foto").status_code == 200
    assert foto_de(3) is None and not (Path(fotos.carpeta) / nombre).exists()


def test_rechaza_lo_que_no_es_imagen():
    assert subir(b"esto no es una imagen", nombre="x.png").status_code == 422
    assert subir(b"<svg onload=alert(1)></svg>", nombre="x.svg").status_code == 422
    assert subir(imagen("GIF")).status_code == 422


def test_rechaza_fotos_enormes_y_productos_inexistentes():
    assert subir(b"0" * (8 * 1024 * 1024 + 1)).status_code == 413
    antes = len(list(Path(fotos.carpeta).iterdir()))
    assert subir(imagen(), producto=9999).status_code == 404
    assert len(list(Path(fotos.carpeta).iterdir())) == antes  # no deja archivos huérfanos


def test_no_se_puede_borrar_fuera_de_la_carpeta():
    secreto = Path(fotos.carpeta).parent / "secreto.jpg"
    secreto.write_bytes(b"x")
    fotos.borrar("../secreto.jpg")
    assert secreto.exists()
    secreto.unlink()


def test_subir_fotos_requiere_sesion():
    from app.main import requiere_sesion
    anterior = app.dependency_overrides.pop(requiere_sesion)
    try:
        assert subir(imagen()).status_code == 401
        assert c.delete("/productos/1/foto").status_code == 401
    finally:
        app.dependency_overrides[requiere_sesion] = anterior
