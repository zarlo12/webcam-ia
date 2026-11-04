# Claro empresas · Postal navideña

Kiosco de postales navideñas. El visitante deja su nombre, celular, correo y
empresa, elige una de tres escenas, se toma una foto —solo o con todo su
equipo— y recibe una postal con un QR para descargarla en el celular.

```
registro → escenas → cámara → generando → postal → QR
```

- Kiosco: **https://claro-empresas-navidad.web.app**
- Panel de registros: **https://claro-empresas-navidad.web.app/panel**

## La regla de esta campaña: las personas no se tocan

A diferencia de las campañas anteriores, aquí **no hay IA generativa sobre las
personas**. Un modelo que "re-dibuja" la foto nunca puede garantizar que la
cara y la ropa queden idénticas. En cambio, la postal se arma así:

```
fondo fijo  +  personas recortadas  +  marco con logo y felicitación
```

1. **Recorte** — un modelo de segmentación (BiRefNet) solo decide qué píxeles
   son persona y cuáles fondo. Los de la persona salen tal cual entraron.
   Funciona con varias personas a la vez y descarta a la gente que pasa por
   detrás en el evento.
2. **Composición** — con `sharp`, sobre una de las tres escenas fijas.
3. **Marco** — logo arriba, "Feliz Navidad" abajo y destellos solo en la
   franja superior y los bordes extremos, para no pintar nunca encima de una
   cara.

Tarda unos 5–6 s por postal.

### Las tres escenas son fijas

| | Escena | |
|---|---|---|
| 1 | **Gala Dorada** | cortina de luces doradas entre dos árboles de gala |
| 2 | **Rojo Claro** | esferas brillantes y un árbol de luz, en el rojo de la marca |
| 3 | **Invierno Mágico** | sendero nevado iluminado por faroles |

Se generaron **una sola vez** y viven como archivos en el repo: todos los
visitantes reciben siempre las mismas. Los prompts exactos están en
[`referencias_04/fondos/PROMPTS.md`](referencias_04/fondos/PROMPTS.md), por si
algún día hay que rehacer una.

## Assets

Los de `src/assets/navidad/` y `backend/functions/assets/navidad/` **no se
editan a mano**: se derivan de `referencias_04/` con

```bash
npm run assets          # python3 scripts/prepare-navidad-assets.py
```

El script dibuja los tres marcos y genera las vistas previas de la pantalla de
selección **con el mismo montaje que hace el backend** sobre una foto de grupo
de muestra: el visitante ve exactamente lo que va a recibir.

### ⚠️ El logo de Claro empresas es provisional

No se encontró el archivo oficial en alta. El lockup actual
(`referencias_04/logo/claro-empresas.png`) usa el "Claro" con el destello
**auténtico**, extraído del logo de Claro sports, y "empresas" compuesto en
Montserrat — la tipografía oficial es la propia de Claro.

Para cambiarlo por el oficial: reemplazar `claro-empresas.png` (versión a
color, "empresas" en blanco) y `claro-empresas-blanco.png` (todo blanco, para
la escena roja) en `referencias_04/logo/`, correr `npm run assets` y
redesplegar functions y hosting.

## Backend

Cloud Functions en el proyecto de Firebase `imagen-ia-845a3`, que hospeda
varias activaciones a la vez. **`claro-tech-summit` y `claro-datatech` están en
producción**, así que todo lo de esta va con nombre propio:

| | |
|---|---|
| Funciones | `generateNavidadImage`, `navidadHealthCheck`, `listNavidadParticipantes` |
| Colección Firestore | `claro_empresas_navidad_participantes` |
| Storage | `claro-empresas-navidad/{originales,recortes,postales}` |
| Hosting | sitio `claro-empresas-navidad` |

`deploy-navidad.sh` despliega por nombre a propósito: un
`firebase deploy --only functions` sin filtro rompería las otras campañas.

### Proveedor del recorte

Sigue a `IMAGE_PROVIDER` en el `.env` de las funciones, igual que las otras
campañas:

| | fal.ai (por defecto) | Replicate |
|---|---|---|
| Modelo | BiRefNet v2, 2048 px, bordes refinados | BiRefNet |
| Tiempo | ~1,2 s | ~6 s |

El refinado de bordes de fal quita el halo gris que deja el fondo original en
el pelo; por eso es el principal. Para probar el otro sin redesplegar, se manda
`provider=replicate` en la petición.

## Panel de registros

Tabla de participantes con la foto original y la postal, filtros, cifras y
exportación a Excel y CSV.

> ⚠️ **El panel no tiene contraseña** y muestra nombre, celular, correo y
> empresa. Para cerrarlo: descomentar el bloque `PANEL_TOKEN` en
> [`navidadController.ts`](backend/functions/src/controllers/navidadController.ts),
> poner `PANEL_TOKEN=...` en el `.env`, redesplegar y entrar con `/panel?token=...`.

## Comandos

```bash
npm install
npm run dev                      # frontend en local
npm run build                    # compila y empaqueta
npm run assets                   # regenera marcos y vistas previas

cd backend/functions
./deploy-navidad.sh              # despliega SOLO las funciones de esta activación

./test-navidad.sh foto.jpg 3     # prueba los endpoints contra producción
```

Hosting (desde la raíz del proyecto, no desde `backend/`):

```bash
firebase deploy --only hosting
```

## Otras campañas en este repo

Cada una vive en su propia rama y comparte el proyecto de Firebase, con todo
prefijado para no chocar:

| Rama | Activación | Colección |
|---|---|---|
| `navidad-claro-empresas` | Claro empresas · Postal navideña | `claro_empresas_navidad_participantes` |
| `proyecto-03` | Claro media · DATA TECH | `claro_datatech_participantes` |
| `claro-tech-summit` | Claro Tech Summit 2026 | `claro_tech_summit_participantes` |
| `feria-flores` | Feria de las Flores | `feria_colombia_participantes` |
