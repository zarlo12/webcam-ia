#!/usr/bin/env python3
"""
Ranchera · Foto con marco — preparación de assets.

Fuentes (en referencias_05/):
    MarcoFotosRanchera_cv2.png   ← maestro: 2500×1665, ventana transparente
    MarcoFotosRanchera_cv.png      mismo arte a 850×566 (no se usa)
    MarcoFotosRanchera_cv.ai       el mismo marco como raster de 1772×1181
                                   dentro de una mesa con margen café: es el
                                   arte de impresión, más chico que el PNG
    logo/ranchera-logo.png         logo oficial (del sitio ranchera.com.co)
    fuentes/                       Ultra (Apache 2.0) e IBM Plex Sans (OFL)

Salidas:
    backend/functions/assets/ranchera/marco.png   el maestro, para componer en alta
    src/assets/ranchera/marco.webp                 el mismo, liviano, para el kiosco
    src/assets/ranchera/logo.webp                  logo para la página del celular
    src/assets/ranchera/fuentes/*.woff2            subconjunto latino, en woff2
    src/assets/ranchera/borde-*.svg                máscaras de "sello" para botones
    referencias_05/muestra-ranchera.jpg            foto de grupo compuesta, para revisar

La VENTANA (dónde va la foto dentro del marco) se mide del canal alfa y se
compara con src/config/ranchera.ts y backend/functions/src/config/ranchera.ts:
si alguien cambia el arte y no los números, el script falla en vez de dejar
una franja sin foto en producción.

Uso:  python3 scripts/prepare-ranchera-assets.py
"""

from __future__ import annotations

import io
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
SRC = RAIZ / "referencias_05"
OUT_BACK = RAIZ / "backend" / "functions" / "assets" / "ranchera"
OUT_FRONT = RAIZ / "src" / "assets" / "ranchera"
CONFIGS = [
    RAIZ / "src" / "config" / "ranchera.ts",
    RAIZ / "backend" / "functions" / "src" / "config" / "ranchera.ts",
]

MAESTRO = SRC / "MarcoFotosRanchera_cv2.png"
LIENZO = (2500, 1665)

# La foto se extiende un poco por debajo del marco: el borde de la ventana es
# un degradado de ~12 px y, si la foto empezara justo ahí, se vería una línea.
SANGRADO = 16

# Para la vista previa del kiosco: de sobra para una pantalla 4K a lo ancho.
ANCHO_KIOSCO = 1800

# Español completo + puntuación tipográfica. Lo demás no se usa.
UNICODES = "U+0020-007E,U+00A0-00FF,U+0152-0153,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC"


def log(msg: str) -> None:
    print(f"  {msg}")


def medir_ventana(alfa: np.ndarray) -> tuple[int, int, int, int]:
    """Rectángulo que cubre todo lo transparente, más el sangrado."""
    ys, xs = np.where(alfa < 250)
    x0 = max(0, xs.min() - SANGRADO)
    y0 = max(0, ys.min() - SANGRADO)
    x1 = min(alfa.shape[1], xs.max() + 1 + SANGRADO)
    y1 = min(alfa.shape[0], ys.max() + 1 + SANGRADO)
    return int(x0), int(y0), int(x1 - x0), int(y1 - y0)


def verificar_configs(ventana: tuple[int, int, int, int]) -> bool:
    x, y, w, h = ventana
    esperado = f"x: {x}, y: {y}, width: {w}, height: {h}"
    bien = True
    for ruta in CONFIGS:
        if not ruta.exists():
            log(f"⚠️  {ruta.relative_to(RAIZ)} no existe todavía")
            bien = False
            continue
        texto = ruta.read_text()
        m = re.search(r"VENTANA\s*=\s*\{\s*(x:\s*\d+,\s*y:\s*\d+,\s*width:\s*\d+,\s*height:\s*\d+)", texto)
        if not m or " ".join(m.group(1).split()) != esperado:
            log(f"❌ {ruta.relative_to(RAIZ)} no coincide. Debe decir: VENTANA = {{ {esperado} }}")
            bien = False
        else:
            log(f"✅ {ruta.relative_to(RAIZ)} coincide")
    return bien


def componer(foto: Image.Image, marco: Image.Image, ventana: tuple[int, int, int, int], foco_y: float = 0.5) -> Image.Image:
    """
    Mismo montaje que backend/functions/src/utils/rancheraComposer.ts:
    la foto cubre la ventana (recorte centrado) y el marco va encima.
    `foco_y` solo existe para la muestra, que parte de una foto vertical.
    """
    x, y, w, h = ventana
    fw, fh = foto.size
    escala = max(w / fw, h / fh)
    nw, nh = round(fw * escala), round(fh * escala)
    foto = foto.resize((nw, nh), Image.LANCZOS)
    izq = (nw - w) // 2
    arr = min(max(0, round(nh * foco_y - h / 2)), nh - h)
    foto = foto.crop((izq, arr, izq + w, arr + h))

    lienzo = Image.new("RGBA", LIENZO, (42, 22, 5, 255))
    lienzo.paste(foto, (x, y))
    lienzo.alpha_composite(marco)
    return lienzo.convert("RGB")


def fuentes() -> None:
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer

    destino = OUT_FRONT / "fuentes"
    destino.mkdir(parents=True, exist_ok=True)

    def guardar(fuente: TTFont, nombre: str) -> None:
        opciones = subset.Options()
        opciones.flavor = "woff2"
        opciones.layout_features = ["*"]
        opciones.name_IDs = ["*"]
        sub = subset.Subsetter(opciones)
        sub.populate(unicodes=subset.parse_unicodes(UNICODES))
        sub.subset(fuente)
        ruta = destino / nombre
        fuente.flavor = "woff2"
        fuente.save(ruta)
        log(f"{nombre:<28} {ruta.stat().st_size / 1024:.0f} KB")

    guardar(TTFont(SRC / "fuentes" / "Ultra-Regular.ttf"), "Ultra.woff2")

    # Plex viene con dos ejes; el de ancho no se usa: se fija en 100 y queda
    # solo el de peso, de 400 a 700.
    plex = TTFont(SRC / "fuentes" / "IBMPlexSans[wdth,wght].ttf")
    plex = instancer.instantiateVariableFont(plex, {"wdth": 100, "wght": (400, 700)})
    # El instanciador deja tablas a medio cargar que el subsetter no sabe
    # leer; se escribe y se vuelve a abrir para partir de una fuente normal.
    intermedio = io.BytesIO()
    plex.save(intermedio)
    intermedio.seek(0)
    guardar(TTFont(intermedio), "IBMPlexSans.woff2")

    shutil.copyfile(SRC / "fuentes" / "Ultra-LICENSE.txt", destino / "Ultra-LICENSE.txt")
    shutil.copyfile(SRC / "fuentes" / "IBMPlexSans-OFL.txt", destino / "IBMPlexSans-OFL.txt")


def borde_aspero(ancho: int, alto: int, paso: float, amplitud: float, semilla: int) -> str:
    """
    Rectángulo de bordes irregulares, como un sello de tinta o un trazo de
    brocha: el lenguaje de los botones de ranchera.com.co, dibujado aquí.

    Se usa como máscara CSS estirada a la caja (preserveAspectRatio="none").
    Hay una versión ancha (botones) y una casi cuadrada (tarjeta del QR) para
    que el rugoso no se deforme demasiado al estirarse.
    """
    rnd = np.random.default_rng(semilla)
    m = amplitud * 1.6  # margen: los picos nunca se salen de la caja

    def lado(x0, y0, x1, y1, normal):
        largo = max(abs(x1 - x0), abs(y1 - y0))
        n = max(2, int(largo / paso))
        pts = []
        for i in range(n):
            t = i / n
            # Ruido suave más alguna mella ocasional, como la tinta que no agarró.
            j = rnd.normal(0, amplitud * 0.45) + (rnd.random() < 0.08) * -amplitud * 1.2
            pts.append((x0 + (x1 - x0) * t + normal[0] * j, y0 + (y1 - y0) * t + normal[1] * j))
        return pts

    puntos = (
        lado(m, m, ancho - m, m, (0, -1))
        + lado(ancho - m, m, ancho - m, alto - m, (1, 0))
        + lado(ancho - m, alto - m, m, alto - m, (0, 1))
        + lado(m, alto - m, m, m, (-1, 0))
    )
    d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in puntos) + " Z"
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" preserveAspectRatio="none">'
        f'<path d="{d}" fill="#000"/></svg>\n'
    )


def main() -> int:
    print("\n🤠 Ranchera · assets\n")
    OUT_BACK.mkdir(parents=True, exist_ok=True)
    OUT_FRONT.mkdir(parents=True, exist_ok=True)

    marco = Image.open(MAESTRO).convert("RGBA")
    if marco.size != LIENZO:
        log(f"❌ El maestro mide {marco.size}, se esperaba {LIENZO}")
        return 1
    alfa = np.array(marco)[..., 3]
    centro = alfa[LIENZO[1] // 2, LIENZO[0] // 2]
    if centro != 0:
        log("❌ El centro del marco no es transparente: ¿es el archivo correcto?")
        return 1

    ventana = medir_ventana(alfa)
    x, y, w, h = ventana
    log(f"ventana   x {x}  y {y}  {w}×{h}  (proporción {w / h:.4f})")
    log(f"          en %: left {x / LIENZO[0] * 100:.3f}  top {y / LIENZO[1] * 100:.3f}  "
        f"width {w / LIENZO[0] * 100:.3f}  height {h / LIENZO[1] * 100:.3f}")

    # 1. Maestro para el servidor, tal cual (solo se re-comprime sin pérdida).
    marco.save(OUT_BACK / "marco.png", optimize=True)
    log(f"marco.png (servidor)        {(OUT_BACK / 'marco.png').stat().st_size / 1024:.0f} KB")

    # 2. Vista previa del kiosco.
    alto = round(ANCHO_KIOSCO * LIENZO[1] / LIENZO[0])
    marco.resize((ANCHO_KIOSCO, alto), Image.LANCZOS).save(OUT_FRONT / "marco.webp", quality=90, method=6)
    log(f"marco.webp (kiosco)         {(OUT_FRONT / 'marco.webp').stat().st_size / 1024:.0f} KB")

    # 3. Logo para la página del celular.
    logo = Image.open(SRC / "logo" / "ranchera-logo.png").convert("RGBA")
    logo.thumbnail((900, 900), Image.LANCZOS)
    logo.save(OUT_FRONT / "logo.webp", quality=92, method=6)
    log(f"logo.webp                   {(OUT_FRONT / 'logo.webp').stat().st_size / 1024:.0f} KB")

    # 4. Fuentes.
    fuentes()

    # 5. Bordes de sello para botones y tarjeta (semilla fija: siempre iguales).
    (OUT_FRONT / "borde-ancho.svg").write_text(borde_aspero(1000, 260, 9, 3.2, semilla=7))
    (OUT_FRONT / "borde-cuadro.svg").write_text(borde_aspero(600, 680, 9, 3.2, semilla=11))
    log("borde-ancho/cuadro.svg      máscaras de sello")

    # 6. Muestra: una foto de grupo real dentro del marco. La de referencia es
    #    vertical; se recorta a la altura de las caras.
    grupo = SRC.parent / "referencias_04" / "muestra" / "grupo.jpg"
    if grupo.exists():
        muestra = componer(Image.open(grupo).convert("RGB"), marco, ventana, foco_y=0.5)
        muestra.save(SRC / "muestra-ranchera.jpg", quality=88)
        log("muestra-ranchera.jpg        foto de grupo compuesta")

    print()
    ok = verificar_configs(ventana)
    print("\n✅ Listo\n" if ok else "\n⚠️  Actualiza VENTANA en los configs\n")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
