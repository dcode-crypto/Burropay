"""Guarda las fotos de los productos: valida que sean imágenes, las reduce y las convierte a JPG."""
import io
import re
import secrets
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

FORMATOS = {"JPEG", "PNG", "WEBP"}
MAX_PIXELES = 40_000_000  # evita imágenes "bomba" que gastan toda la memoria
TAMANO = (800, 600)
NOMBRE_VALIDO = re.compile(r"[0-9a-f]{16}\.jpg")


class AlmacenFotos:
    def __init__(self, carpeta: str):
        self.carpeta = Path(carpeta)
        self.carpeta.mkdir(parents=True, exist_ok=True)

    def guardar(self, datos: bytes) -> str:
        """Devuelve el nombre del archivo guardado. ValueError si no es una imagen válida."""
        try:
            with Image.open(io.BytesIO(datos)) as img:
                if img.format not in FORMATOS or img.width * img.height > MAX_PIXELES:
                    raise ValueError("Imagen no válida")
                img = ImageOps.exif_transpose(img).convert("RGBA")  # respeta la orientación del celular
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as e:
            raise ValueError("Imagen no válida") from e
        fondo = Image.new("RGB", img.size, "white")  # los PNG transparentes quedan sobre blanco
        fondo.paste(img, mask=img.getchannel("A"))
        foto = ImageOps.fit(fondo, TAMANO)
        nombre = f"{secrets.token_hex(8)}.jpg"
        foto.save(self.carpeta / nombre, "JPEG", quality=82, optimize=True)
        return nombre

    def borrar(self, nombre: str | None) -> None:
        if nombre and NOMBRE_VALIDO.fullmatch(nombre):  # nunca borra rutas raras
            (self.carpeta / nombre).unlink(missing_ok=True)
