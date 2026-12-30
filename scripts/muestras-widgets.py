"""Pasa las imágenes que deja MuestrasTest a las vistas previas del selector de widgets.

    adb exec-out run-as com.fiao.panama tar c -C files muestras | tar x -C <carpeta>
    python scripts/muestras-widgets.py <carpeta>/muestras
"""
import sys
from pathlib import Path

from PIL import Image

RES = Path(__file__).resolve().parent.parent / "android/app/src/main/res"
CARPETAS = {
    "es-dia": "drawable-xxhdpi",
    "es-noche": "drawable-night-xxhdpi",
    "en-dia": "drawable-en-xxhdpi",
    "en-noche": "drawable-en-night-xxhdpi",
    "zh-Hans-dia": "drawable-b+zh+Hans-xxhdpi",
    "zh-Hans-noche": "drawable-b+zh+Hans-night-xxhdpi",
    "zh-Hant-TW-dia": "drawable-b+zh+Hant+TW-xxhdpi",
    "zh-Hant-TW-noche": "drawable-b+zh+Hant+TW-night-xxhdpi",
}

for sufijo, carpeta in CARPETAS.items():
    (RES / carpeta).mkdir(exist_ok=True)
    for widget in ("resumen", "anotar", "cobrar", "dia"):
        Image.open(Path(sys.argv[1]) / f"muestra_{widget}-{sufijo}.png").save(RES / carpeta / f"muestra_{widget}.webp", lossless=True, method=6)
