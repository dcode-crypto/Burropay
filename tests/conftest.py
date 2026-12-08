import os
import tempfile

os.environ["PEY_MODO"] = "falso"  # las pruebas nunca cobran de verdad
os.environ["DB_URL"] = f"sqlite:///{tempfile.mkdtemp()}/pruebas.db"  # no toca tus datos
