# Ranchera · Foto con marco

Kiosco de fotos para Ranchera. **Sin IA y sin registro**: la gente se toma la
foto, sale con el marco de la marca y se la lleva al celular escaneando un QR.

```
cámara en vivo con el marco → 3·2·1 → revisión (repetir / me la llevo) → QR
```

- Kiosco: **https://ranchera-fotos.web.app**
- Página del celular (la abre el QR): `https://ranchera-fotos.web.app/f/<id>`

## Cómo funciona

1. **Cámara** — el video en vivo va dentro de la ventana del marco, así que
   todos ven cómo van a quedar y se acomodan. Sin espejo: la foto sale igual a
   como se vio.
2. **Cuenta 3·2·1** con pitidos, flecha hacia la cámara y destello.
3. **Revisión** — la foto congelada con el marco: *Repetir* o *¡Me la llevo!*.
   Si nadie decide en 45 s, se descarta.
4. **QR** — la foto sube, el servidor le pone el marco en alta (2500×1665) y
   aparece el código. A los 60 s el kiosco vuelve solo a la cámara.
5. **Celular** — el QR abre una página con la foto y un botón *Guardar foto*
   que abre el menú del celular (en iPhone, "Guardar imagen" la deja en Fotos).

Sirve igual en tótem vertical que en pantalla horizontal: la interfaz se
reacomoda sola.

## El marco

El maestro es `referencias_05/MarcoFotosRanchera_cv2.png` (2500×1665, ventana
transparente). Los otros dos archivos del cliente son el mismo arte: el PNG de
850 px es una copia chica y el `.ai` es la versión de impresión (un raster de
1772 px con margen café alrededor).

La **ventana** —dónde va la foto— se mide del canal alfa y vive en dos sitios
que deben coincidir:

- `src/config/ranchera.ts` (para pintar el video en vivo)
- `backend/functions/src/config/ranchera.ts` (para componer la foto final)

Si cambia el arte, basta con reemplazar el PNG y correr:

```bash
python3 scripts/prepare-ranchera-assets.py
```

El script regenera el marco del servidor y del kiosco, las fuentes, los bordes
de sello y una foto de muestra (`referencias_05/muestra-ranchera.jpg`), y
**falla si los números de la ventana no coinciden con el arte**.

Ojo al encuadre: abajo a los lados el marco trae el sello de parrilla y el
granero, que tapan hasta ~30 % del alto. Las caras deben ir del centro hacia
arriba; la vista en vivo lo deja claro.

## Backend (Cloud Functions, prefijo `ranchera`)

| Función | Qué hace |
|---|---|
| `rancheraSubirFoto` | POST multipart (campo `foto`) → pone el marco con sharp → Storage → `{ id }` |
| `rancheraFoto` | GET `/foto/<id>.jpg` (por Hosting) → el JPEG. `?descargar=1` lo entrega como adjunto |
| `rancheraHealthCheck` | Estado |

- El marco se compone **en el servidor**: cualquier imagen que entre sale con
  el marco de Ranchera, así que el endpoint no sirve para alojar otra cosa.
- Storage: `ranchera-fotos/fotos/<id>.jpg`, **privado**. Solo se llega por
  `rancheraFoto` con el id del QR (10 caracteres al azar, imposible de adivinar).
- Firestore: `ranchera_fotos/<id>` con tamaño, medida y tiempo de proceso.
  Sin datos personales. Si Firestore falla, la foto igual se entrega.

El proyecto de Firebase (`imagen-ia-845a3`) es compartido con otras campañas
en producción: por eso todo va prefijado y se despliega por nombre.

## Desplegar

```bash
# 1. Funciones (solo las de Ranchera)
cd backend/functions && ./deploy-ranchera.sh

# 2. Sitio — la primera vez hay que crearlo
cd ../..
firebase hosting:sites:create ranchera-fotos --project imagen-ia-845a3
firebase deploy --only hosting --project imagen-ia-845a3   # compila solo antes de subir

# 3. Prueba de punta a punta
./test-ranchera.sh referencias_04/muestra/grupo.jpg
```

## Desarrollo

```bash
npm install
npm run dev        # kiosco en http://localhost:5173
```

En local el QR apunta al sitio de producción (un celular no puede abrir
`localhost`), y `/foto/...` se pide al sitio publicado por el proxy de Vite.

Ajustes en `src/config/ranchera.ts`: segundos de cuenta regresiva, esperas de
revisión y de QR, y `SONIDO` para apagar pitidos y obturador.

## Estructura

```
src/
├── App.tsx                         # "/" → kiosco · "/f/<id>" → celular
├── config/ranchera.ts              # ventana del marco, tiempos, URLs
├── screens/ranchera/
│   ├── Kiosko.tsx                  # cámara → cuenta → revisión → QR
│   └── Descarga.tsx                # página del celular
├── components/ranchera/            # marco en vivo, obturador, botones de sello,
│                                   # tarjeta QR, fondo con brasas, confeti, sonidos
├── components/Webcam/              # cámara (sin espejo)
└── services/rancheraService.ts     # subida de la foto
backend/functions/src/
├── config/ranchera.ts
├── controllers/rancheraController.ts
└── utils/ranchera{Composer,Storage,Firestore}.ts
```

Fuentes: Ultra (Apache 2.0) para titulares e IBM Plex Sans (OFL), la de
ranchera.com.co, para el texto. El logo es el oficial del sitio.
