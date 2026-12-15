import pytest
from fastapi.testclient import TestClient

from app.infrastructure.outbound.persistence.repo_empleados import BaseEmpleados, RepoEmpleados
from app.infrastructure.outbound.seguridad.claves import crear_hash, crear_token, leer_token, verificar
from app.main import app, repo, requiere_sesion

c = TestClient(app)


@pytest.fixture(autouse=True)
def con_candado():
    """Las demás pruebas se saltan la sesión; estas no."""
    anterior = app.dependency_overrides.pop(requiere_sesion, None)
    BaseEmpleados.metadata.create_all(repo.engine)
    RepoEmpleados(repo.engine).guardar("Fer", "Fer", crear_hash("taquitos123"))
    yield
    if anterior:
        app.dependency_overrides[requiere_sesion] = anterior


def test_hash_no_guarda_la_contrasenia():
    h = crear_hash("secreta123")
    assert "secreta123" not in h and h != crear_hash("secreta123")
    assert verificar("secreta123", h) and not verificar("otra", h)
    assert not verificar("secreta123", "secreta123")


def test_token_alterado_o_de_otro_secreto_no_sirve():
    token = crear_token(1, "a")
    assert leer_token(token, "a") == 1
    assert leer_token(token, "b") is None
    assert leer_token("2" + token[1:], "a") is None


def test_rutas_del_vendedor_piden_sesion():
    assert c.get("/pedidos").status_code == 401
    assert c.post("/productos", json={"nombre": "x", "precio": 1}).status_code == 401
    assert c.patch("/productos/1", json={"precio": 1}).status_code == 401
    assert c.post("/pedidos/1/cancelar").status_code == 401
    assert c.get("/productos").status_code == 200  # el cliente no necesita sesión


def test_login():
    assert c.post("/login", json={"usuario": "fer", "contrasenia": "mala"}).status_code == 401
    r = c.post("/login", json={"usuario": "fer", "contrasenia": "taquitos123"})
    assert r.status_code == 200
    cabecera = {"Authorization": f"Bearer {r.json()['token']}"}
    assert c.get("/pedidos", headers=cabecera).status_code == 200


def test_bloquea_tras_varios_intentos():
    for _ in range(5):
        c.post("/login", json={"usuario": "intruso", "contrasenia": "x"})
    assert c.post("/login", json={"usuario": "intruso", "contrasenia": "x"}).status_code == 429


def test_admin_inicial_crea_el_usuario_una_sola_vez():
    from sqlalchemy import create_engine
    from app.arranque import crear_admin_inicial

    engine = create_engine("sqlite://")
    BaseEmpleados.metadata.create_all(engine)
    e = RepoEmpleados(engine)
    crear_admin_inicial(engine, e, "Dueña", "clave-larga-1")
    primero = e.por_usuario("dueña").contrasenia
    assert verificar("clave-larga-1", primero)
    crear_admin_inicial(engine, e, "Dueña", "otra-clave-2")  # reiniciar no pisa la contraseña
    assert e.por_usuario("dueña").contrasenia == primero
    crear_admin_inicial(engine, e, "corta", "123")  # contraseña débil: no crea nada
    assert e.por_usuario("corta") is None
