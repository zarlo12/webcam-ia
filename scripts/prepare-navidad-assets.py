#!/usr/bin/env python3
"""
Prepara los assets de la postal navideña de Claro empresas.

Entrada:  referencias_04/
Salida:   backend/functions/assets/navidad/   (fondos y marcos que compone el backend)
          src/assets/navidad/                  (vistas previas, logo, fuentes y ambiente del kiosco)

Es idempotente: se puede volver a correr cuando cambie un marco o el logo.

    python3 scripts/prepare-navidad-assets.py

Cómo se arma cada postal (y por qué así):

    fondo fijo  +  personas recortadas  +  marco

Las personas NO pasan por un modelo generativo: se recortan y se pegan con sus
píxeles originales, así que ni la cara ni la ropa pueden cambiar. Los tres
fondos se generaron una sola vez (ver referencias_04/fondos/PROMPTS.md) y son
siempre los mismos. El marco lleva el logo, la felicitación y los destellos de
los bordes, que son lo que integra a las personas con la escena.

Las vistas previas de la pantalla de selección se generan con este mismo
montaje sobre una foto de grupo de muestra, así que el visitante ve
exactamente lo que va a recibir.
"""

from __future__ import annotations

import math
import random
import shutil
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "referencias_04"
OUT_BACK = ROOT / "backend" / "functions" / "assets" / "navidad"
OUT_FRONT = ROOT / "src" / "assets" / "navidad"

#: Medida de la postal: 4:5, el formato vertical de Instagram. Más ancho que
#: 9:16, que en una foto de grupo deja a los de los extremos fuera de cuadro.
W, H = 1080, 1350

FUENTE_SCRIPT = SRC / "fuentes" / "GreatVibes-Regular.ttf"
FUENTE_SANS = SRC / "fuentes" / "Montserrat[wght].ttf"
FUENTE_SERIF = SRC / "fuentes" / "PlayfairDisplay[wght].ttf"


@dataclass(frozen=True)
class Diseno:
    id: int
    clave: str
    nombre: str
    #: Color de las líneas, la felicitación y los destellos.
    acento: tuple[int, int, int]
    #: Segundo tono del degradado del texto.
    acento2: tuple[int, int, int]
    #: Sombra bajo el texto del pie, para que se lea sobre la ropa.
    sombra: tuple[int, int, int]
    #: Sobre el rojo, el logo a color se perdería: va en blanco.
    logo_blanco: bool
    #: "bokeh" (círculos de luz) o "nieve" (copos).
    particulas: str


DISENOS = [
    Diseno(1, "1-gala-dorada", "Gala Dorada", (236, 201, 122), (190, 145, 60), (24, 14, 4), False, "bokeh"),
    Diseno(2, "2-rojo-claro", "Rojo Claro", (255, 236, 200), (240, 200, 120), (60, 4, 8), True, "bokeh"),
    Diseno(3, "3-invierno-magico", "Invierno Mágico", (240, 246, 255), (190, 214, 245), (6, 14, 34), False, "nieve"),
]


def log(msg: str) -> None:
    print(f"  {msg}")


def fuente(ruta: Path, tam: int, peso: str | None = None) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(ruta), tam)
    if peso:
        f.set_variation_by_name(peso)
    return f


# --------------------------------------------------------------------- piezas


def texto_degradado(texto: str, f: ImageFont.FreeTypeFont, arriba, abajo) -> Image.Image:
    """Texto relleno con un degradado vertical, como un dorado de imprenta."""
    caja = f.getbbox(texto)
    w, h = caja[2] - caja[0] + 8, caja[3] - caja[1] + 8
    mascara = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mascara).text((4 - caja[0], 4 - caja[1]), texto, font=f, fill=255)

    t = np.linspace(0, 1, h)[:, None]
    rgb = (np.array(arriba)[None, None, :] * (1 - t[..., None]) + np.array(abajo)[None, None, :] * t[..., None])
    rgb = np.repeat(rgb, w, axis=1).astype(np.uint8)
    capa = Image.fromarray(np.dstack([rgb, np.array(mascara)]), "RGBA")
    return capa


def con_sombra(capa: Image.Image, color, radio: int, opacidad: float) -> Image.Image:
    """Halo difuso bajo un elemento, para que se lea sobre cualquier fondo."""
    m = radio * 3
    lienzo = Image.new("RGBA", (capa.width + 2 * m, capa.height + 2 * m), (0, 0, 0, 0))
    alfa = Image.new("L", lienzo.size, 0)
    alfa.paste(capa.split()[3], (m, m))
    alfa = alfa.filter(ImageFilter.GaussianBlur(radio)).point(lambda v: int(min(255, v * opacidad)))
    sombra = Image.new("RGBA", lienzo.size, color + (255,))
    sombra.putalpha(alfa)
    lienzo.alpha_composite(sombra)
    lienzo.alpha_composite(capa, (m, m))
    return lienzo


def estrella(d: ImageDraw.ImageDraw, cx: float, cy: float, r: float, color, grosor: int = 2) -> None:
    """Destello de cuatro puntas, el adorno de esquina."""
    largo, corto = r, r * 0.22
    puntos = []
    for i in range(8):
        ang = math.pi / 4 * i - math.pi / 2
        rad = largo if i % 2 == 0 else corto
        puntos.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    d.polygon(puntos, fill=color)


def particulas(diseno: Diseno, semilla: int) -> Image.Image:
    """
    Destellos o copos en la franja SUPERIOR y en los bordes extremos.

    Dan profundidad —unas luces "por delante" de la escena— pero se mantienen
    fuera de donde suelen caer las personas: en una foto de grupo la gente
    ocupa casi todo el ancho de la mitad inferior, y la regla del proyecto es
    que nada se pinte encima de ellas. Por eso la franja lateral es de apenas
    un 7 %, no un cuarto del cuadro.
    """
    rnd = random.Random(semilla)
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    for _ in range(110 if diseno.particulas == "nieve" else 60):
        if rnd.random() < 0.62:
            # Franja superior, por encima de las cabezas.
            x = rnd.uniform(0, W)
            y = rnd.uniform(0, H * 0.20)
        else:
            # Bordes extremos, a lo alto.
            x = rnd.uniform(0, W * 0.07) if rnd.random() < 0.5 else rnd.uniform(W * 0.93, W)
            y = rnd.uniform(0, H * 0.78)

        if diseno.particulas == "nieve":
            r = rnd.choice([2, 2, 3, 3, 4, 5, 7])
            borroso = 0 if r < 5 else 2
            alfa = rnd.randint(110, 230)
            color = (255, 255, 255)
        else:
            r = rnd.choice([4, 6, 9, 14, 20, 28])
            borroso = max(1, r // 3)
            alfa = rnd.randint(40, 120) if r > 12 else rnd.randint(90, 200)
            color = diseno.acento

        punto = Image.new("RGBA", (r * 4 + 8, r * 4 + 8), (0, 0, 0, 0))
        dp = ImageDraw.Draw(punto)
        c = punto.width // 2
        dp.ellipse((c - r, c - r, c + r, c + r), fill=color + (alfa,))
        if borroso:
            punto = punto.filter(ImageFilter.GaussianBlur(borroso))
        capa.alpha_composite(punto, (int(x - c), int(y - c)))

    return capa


def marco(diseno: Diseno, logo: Image.Image) -> Image.Image:
    """
    Capa superior de la postal: degradados, filete, logo, felicitación y
    destellos. Todo lo que no es fondo ni persona.
    """
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    # 1. Degradados arriba y abajo: dan aire al logo y legibilidad al pie, que
    #    cae sobre la ropa. Suaves, para que no se note una franja.
    grad = np.zeros((H, W, 4), dtype=np.uint8)
    grad[..., :3] = diseno.sombra
    y = np.arange(H)[:, None]
    arriba = np.clip(1 - y / (H * 0.17), 0, 1) ** 1.6 * 0.55
    abajo = np.clip((y - H * 0.70) / (H * 0.30), 0, 1) ** 1.4 * 0.82
    grad[..., 3] = (np.maximum(arriba, abajo) * 255).astype(np.uint8).repeat(W, axis=1)
    capa.alpha_composite(Image.fromarray(grad, "RGBA"))

    # 2. Destellos o nieve en los bordes.
    capa.alpha_composite(particulas(diseno, semilla=diseno.id * 97))

    # 3. Filete doble, como el borde de una tarjeta de regalo.
    d = ImageDraw.Draw(capa)
    for margen, grosor, alfa in ((30, 3, 230), (40, 1, 160)):
        d.rounded_rectangle(
            (margen, margen, W - margen, H - margen),
            radius=22,
            outline=diseno.acento + (alfa,),
            width=grosor,
        )
    # Destellos en las cuatro esquinas del filete.
    for cx, cy in ((30, 30), (W - 30, 30), (30, H - 30), (W - 30, H - 30)):
        estrella(d, cx, cy, 20, diseno.acento + (255,))
        estrella(d, cx, cy, 9, (255, 255, 255, 255))

    # 4. Logo arriba al centro, con halo para que se lea sobre las luces.
    ancho_logo = 236
    lg = logo.copy()
    lg = lg.resize((ancho_logo, round(lg.height * ancho_logo / lg.width)), Image.LANCZOS)
    lg = con_sombra(lg, diseno.sombra, radio=14, opacidad=1.4)
    capa.alpha_composite(lg, ((W - lg.width) // 2, 66 - (lg.height - round(logo.height * ancho_logo / logo.width)) // 2))

    # 5. Felicitación: "Feliz Navidad" en caligrafía y la línea de año nuevo.
    feliz = texto_degradado("Feliz Navidad", fuente(FUENTE_SCRIPT, 132), (255, 252, 240), diseno.acento2 if diseno.id != 3 else diseno.acento2)
    feliz = con_sombra(feliz, diseno.sombra, radio=10, opacidad=1.6)
    capa.alpha_composite(feliz, ((W - feliz.width) // 2, H - 268))

    sub_f = fuente(FUENTE_SANS, 25, "SemiBold")
    sub = "Y UN PRÓSPERO 2027"
    # Espaciado amplio a mano: Pillow no tiene letter-spacing.
    letras = [sub_f.getbbox(ch) for ch in sub]
    paso = 7
    ancho_sub = sum((b[2] - b[0]) if ch != " " else 12 for ch, b in zip(sub, letras)) + paso * (len(sub) - 1)
    linea = Image.new("RGBA", (ancho_sub + 20, 50), (0, 0, 0, 0))
    dl = ImageDraw.Draw(linea)
    x = 10
    for ch, b in zip(sub, letras):
        if ch == " ":
            x += 12 + paso
            continue
        dl.text((x - b[0], 10), ch, font=sub_f, fill=diseno.acento + (255,))
        x += (b[2] - b[0]) + paso
    linea = con_sombra(linea, diseno.sombra, radio=6, opacidad=1.5)
    capa.alpha_composite(linea, ((W - linea.width) // 2, H - 128))

    # Pequeño adorno entre la caligrafía y la línea.
    cy = H - 140
    d.line((W // 2 - 70, cy, W // 2 - 16, cy), fill=diseno.acento + (200,), width=2)
    d.line((W // 2 + 16, cy, W // 2 + 70, cy), fill=diseno.acento + (200,), width=2)
    estrella(d, W // 2, cy, 9, diseno.acento + (255,))

    return capa


# --------------------------------------------------------------------- montaje


def cubrir(im: Image.Image) -> Image.Image:
    """Ajusta a 1080×1350 recortando lo mínimo, centrado."""
    return ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, 0.5))


def componer(fondo: Image.Image, recorte: Image.Image, capa_marco: Image.Image) -> Image.Image:
    """El mismo montaje que hace el backend con sharp, en el mismo orden."""
    lienzo = cubrir(fondo).convert("RGBA")
    lienzo.alpha_composite(cubrir(recorte).convert("RGBA"))
    lienzo.alpha_composite(capa_marco)
    return lienzo.convert("RGB")


def main() -> int:
    if not SRC.exists():
        print(f"❌ No encuentro {SRC}")
        return 1
    for carpeta in (OUT_BACK, OUT_FRONT):
        carpeta.mkdir(parents=True, exist_ok=True)

    print("\n🎄 Claro empresas · Navidad — preparando assets\n")

    logo_color = Image.open(SRC / "logo" / "claro-empresas.png").convert("RGBA")
    logo_blanco = Image.open(SRC / "logo" / "claro-empresas-blanco.png").convert("RGBA")
    recorte_muestra = Image.open(SRC / "muestra" / "grupo-recorte.png").convert("RGBA")

    print("── Fondos, marcos y vistas previas ──")
    for dz in DISENOS:
        fondo = Image.open(SRC / "fondos" / f"{dz.clave}.png").convert("RGB")

        # Fondo: el backend lo usa tal cual, ya a la medida de la postal.
        cubrir(fondo).save(OUT_BACK / f"fondo-{dz.id}.jpg", quality=92, optimize=True)

        capa = marco(dz, logo_blanco if dz.logo_blanco else logo_color)
        capa.save(OUT_BACK / f"marco-{dz.id}.png", optimize=True)
        # El kiosco pinta el mismo marco sobre el video en vivo, para que cada
        # quien se acomode viendo dónde caen el logo y la felicitación.
        capa.save(OUT_FRONT / f"marco-{dz.id}.png", optimize=True)

        # Vista previa: la postal real con el grupo de muestra.
        muestra = componer(fondo, recorte_muestra, capa)
        prev = muestra.copy()
        prev.thumbnail((640, 800), Image.LANCZOS)
        prev.save(OUT_FRONT / f"diseno-{dz.id}.jpg", quality=86, optimize=True)

        log(
            f"{dz.nombre:17s} fondo {(OUT_BACK / f'fondo-{dz.id}.jpg').stat().st_size / 1024:.0f} KB · "
            f"marco {(OUT_BACK / f'marco-{dz.id}.png').stat().st_size / 1024:.0f} KB · "
            f"vista previa {(OUT_FRONT / f'diseno-{dz.id}.jpg').stat().st_size / 1024:.0f} KB"
        )

    print("\n── Kiosco ──")
    # Ambiente: la gala dorada muy desenfocada y oscurecida, de fondo de pantalla.
    amb = Image.open(SRC / "fondos" / "1-gala-dorada.png").convert("RGB")
    amb = ImageOps.fit(amb, (1080, 1920), Image.LANCZOS).filter(ImageFilter.GaussianBlur(26))
    amb = Image.blend(amb, Image.new("RGB", amb.size, (8, 6, 12)), 0.55)
    amb.save(OUT_FRONT / "ambiente.jpg", quality=84, optimize=True)
    log(f"ambiente.jpg               {(OUT_FRONT / 'ambiente.jpg').stat().st_size / 1024:.0f} KB")

    for nombre in ("claro-empresas.png", "claro-empresas-blanco.png"):
        shutil.copyfile(SRC / "logo" / nombre, OUT_FRONT / nombre)
    log("logos                      color y blanco")

    fuentes = OUT_FRONT / "fuentes"
    fuentes.mkdir(exist_ok=True)
    for f in ("Montserrat[wght].ttf", "PlayfairDisplay[wght].ttf", "PlayfairDisplay-Italic[wght].ttf", "OFL.txt"):
        destino = f.replace("[wght]", "-variable")
        shutil.copyfile(SRC / "fuentes" / f, fuentes / destino)
    log("fuentes                    Montserrat, Playfair e itálica (OFL)")

    print("\n✅ Listo\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
