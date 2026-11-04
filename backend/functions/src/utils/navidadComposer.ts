import * as fs from "fs/promises";
import * as path from "path";
import sharp from "sharp";
import {
  NAVIDAD_DISENOS,
  NAVIDAD_LIENZO,
  NavidadDisenoId,
} from "../config/navidad";

/**
 * Arma la postal navideña:
 *
 *     fondo fijo  +  personas recortadas  +  marco
 *
 * Las personas se pegan con sus píxeles originales: no se recolorean, no se
 * difuminan, no se les aplica ningún filtro. El marco va encima, pero está
 * diseñado para no pisar caras: el logo arriba, la felicitación abajo y los
 * destellos solo en la franja superior y los bordes extremos.
 *
 * Es el mismo montaje que hace scripts/prepare-navidad-assets.py para las
 * vistas previas del kiosco, así que lo que el visitante ve al elegir diseño
 * es exactamente lo que recibe.
 */

const { width: W, height: H } = NAVIDAD_LIENZO;

/**
 * __dirname apunta a lib/utils en producción y a src/utils al compilar en
 * local; en los dos casos subir dos niveles cae en backend/functions/.
 */
const DIR = path.resolve(__dirname, "..", "..", "assets", "navidad");

/** Fondo y marco de cada diseño, leídos una vez por instancia. */
const cache = new Map<NavidadDisenoId, Promise<{ fondo: Buffer; marco: Buffer }>>();

const cargar = (id: NavidadDisenoId) => {
  const listo = cache.get(id);
  if (listo) return listo;

  const diseno = NAVIDAD_DISENOS[id];
  const pendiente = (async () => {
    const [fondoBruto, marco] = await Promise.all([
      fs.readFile(path.join(DIR, diseno.fondo)),
      fs.readFile(path.join(DIR, diseno.marco)),
    ]);
    // El fondo ya viene a la medida, pero se normaliza por si alguien cambia
    // el arte sin correr el script.
    const fondo = await sharp(fondoBruto)
      .resize(W, H, { fit: "cover" })
      .toBuffer();
    return { fondo, marco };
  })().catch((error) => {
    cache.delete(id);
    throw error;
  });

  cache.set(id, pendiente);
  return pendiente;
};

export interface Postal {
  jpeg: Buffer;
  /** Fracción del cuadro ocupada por personas (0–1). */
  ocupacion: number;
}

/**
 * Proporción de píxeles que son persona en el recorte.
 *
 * Se mide sobre una versión pequeña del canal alfa: no hace falta precisión,
 * solo distinguir "hay alguien" de "el recorte quedó vacío".
 */
const medirOcupacion = async (recorte: Buffer): Promise<number> => {
  const { data, info } = await sharp(recorte)
    .resize(108, 135, { fit: "cover" })
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });

  let opacos = 0;
  for (let i = 0; i < data.length; i++) if (data[i] > 128) opacos++;
  return opacos / (info.width * info.height);
};

export const componerPostal = async (
  disenoId: NavidadDisenoId,
  recortePng: Buffer,
): Promise<Postal> => {
  const { fondo, marco } = await cargar(disenoId);

  // La cámara del kiosco captura en 4:5, la misma proporción que la postal,
  // así que `cover` solo escala: las personas caen donde se vieron en pantalla.
  const personas = await sharp(recortePng)
    .resize(W, H, { fit: "cover" })
    .ensureAlpha()
    .png()
    .toBuffer();

  const [jpeg, ocupacion] = await Promise.all([
    sharp(fondo)
      .composite([
        { input: personas, left: 0, top: 0 },
        { input: marco, left: 0, top: 0 },
      ])
      .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
      .toBuffer(),
    medirOcupacion(personas),
  ]);

  return { jpeg, ocupacion };
};
