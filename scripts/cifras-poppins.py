"""Genera "FIAO Cifras": las diez cifras de Poppins con el mismo ancho, para que los importes alineen en columna.
Poppins no trae la función tnum. El 1 lleva un pie corto: sin él, al ensancharlo, quedaba suelto entre las demás. Licencia SIL OFL 1.1 (docs/licencias/Poppins-OFL.txt), que permite modificarla.
Uso, desde la raíz del repositorio: python scripts/cifras-poppins.py   (necesita: pip install fonttools brotli)
"""
from pathlib import Path
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

SRC = Path("node_modules/@fontsource/poppins/files")
OUT = Path("src/assets/fonts")
WEIGHTS = {400: 65, 500: 78, 600: 90, 700: 110, 800: 125}  # peso: grosor del pie del 1
SIDE = 0.035     # aire mínimo a cada lado, en proporción a la letra
WIDTH = 0.86     # del ancho del 0
FOOT = 0.80      # ancho del pie que se añade al 1, del ancho común


def digits(weight):
    font = TTFont(SRC / f"poppins-latin-{weight}-normal.woff2")
    options = subset.Options(layout_features=[], name_IDs=[0, 1, 4, 6, 13, 14], hinting=False, notdef_outline=True)
    s = subset.Subsetter(options)
    s.populate(text="0123456789")
    s.subset(font)
    return font


def bounds(glyphs, name):
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    return pen.bounds


def build(weight, foot):
    font = digits(weight)
    upm, cmap, glyphs = font["head"].unitsPerEm, font.getBestCmap(), font.getGlyphSet()
    names = {c: cmap[ord(c)] for c in "0123456789"}
    width = round(font["hmtx"][names["0"]][0] * WIDTH)
    room = width - 2 * SIDE * upm
    drawn = {}
    for char, name in names.items():
        x0, y0, x1, y1 = bounds(glyphs, name)
        scale = min(1, room / (x1 - x0))
        shift = (width - (x1 - x0) * scale) / 2 - x0 * scale
        record = DecomposingRecordingPen(glyphs)
        glyphs[name].draw(TransformPen(record, (scale, 0, 0, 1, shift, 0)))
        if char == "1":
            half = width * FOOT / 2
            stem = stem_center(record, y0)
            mid = min(max(stem, half + SIDE * upm), width - half - SIDE * upm)
            box = [(mid - half, 0), (mid - half, foot), (mid + half, foot), (mid + half, 0)]
            record.moveTo(box[0])
            for point in box[1:]:
                record.lineTo(point)
            record.closePath()
        drawn[name] = record
    for name, record in drawn.items():
        pen = TTGlyphPen(None)
        record.replay(pen)
        glyph = font["glyf"][name] = pen.glyph()
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (width, glyph.xMin)
    for record in font["name"].names:
        if record.nameID in (1, 4, 6):
            record.string = "FIAO Cifras" if record.nameID != 6 else "FIAOCifras"
    font["name"].setName("This Font Software is licensed under the SIL Open Font License, Version 1.1.", 13, 3, 1, 0x409)
    return font, width


def stem_center(record, y0):
    xs = [p[0] for op, pts in record.value for p in pts if abs(p[1] - y0) < 2]
    return (min(xs) + max(xs)) / 2


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for w, foot in WEIGHTS.items():
        font, width = build(w, foot)
        font.flavor = "woff2"
        path = OUT / f"fiao-cifras-{w}.woff2"
        font.save(path)
        print(path, width, path.stat().st_size, "bytes")
