import * as fs from "fs/promises";
import * as path from "path";
import sharp from "sharp";
import {
  RANCHERA_CALIDAD_JPEG,
  RANCHERA_LADO_MINIMO,
  RANCHERA_LIENZO,
  RANCHERA_MARCO,
  RANCHERA_VENTANA,
} from "../config/ranchera";

/**
 * Pone el marco de Ranchera a una foto:
 *
 *     lienzo 2500×1665  ←  foto (cubre la VENTANA)  ←  marco encima
 *
 * La foto no se toca: ni filtros, ni color, ni retoque. Solo se escala para
 * cubrir la ventana; el kiosco ya la manda recortada con esa proporción, así
 * que en la práctica no se pierde nada más.
 *
 * Es el mismo montaje que scripts/prepare-ranchera-assets.py usa para la
 * muestra, y el kiosco lo imita en pantalla con el mismo marco y los mismos
 * números: lo que el visitante ve al revisar es lo que descarga.
 */

const { width: W, height: H } = RANCHERA_LIENZO;

/**
 * __dirname apunta a lib/utils en producción y a src/utils en local; en los
 * dos casos subir dos niveles cae en backend/functions/.
 */
const DIR = path.resolve(__dirname, "..", "..", "assets", "ranchera");

/** El marco se lee una vez por instancia. */
let marco: Promise<Buffer> | null = null;
const cargarMarco = () => {
  if (!marco) {
    marco = fs.readFile(path.join(DIR, RANCHERA_MARCO)).catch((error) => {
      marco = null; // que el siguiente intento lo vuelva a leer
      throw error;
    });
  }
  return marco;
};

export class FotoInvalida extends Error {}

/** Revisa que lo recibido sea una foto de verdad, antes de gastar CPU en ella. */
export const validarFoto = async (captura: Buffer): Promise<{ width: number; height: number }> => {
  let meta: sharp.Metadata;
  try {
    meta = await sharp(captura).metadata();
  } catch {
    throw new FotoInvalida("El archivo no es una imagen válida");
  }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
    throw new FotoInvalida(`Formato no soportado: ${meta.format ?? "desconocido"}. Usa JPEG, PNG o WebP.`);
  }
  const { width = 0, height = 0 } = meta;
  if (Math.min(width, height) < RANCHERA_LADO_MINIMO) {
    throw new FotoInvalida(`La foto es muy pequeña (${width}×${height}).`);
  }
  return { width, height };
};

/** Devuelve el JPEG final con el marco puesto. */
export const ponerMarco = async (captura: Buffer): Promise<Buffer> => {
  const { x, y, width, height } = RANCHERA_VENTANA;

  const [foto, marcoPng] = await Promise.all([
    sharp(captura)
      .rotate() // respeta la orientación EXIF si viniera de un celular
      .resize(width, height, { fit: "cover", position: "centre" })
      .toBuffer(),
    cargarMarco(),
  ]);

  return sharp({
    create: { width: W, height: H, channels: 3, background: { r: 42, g: 22, b: 5 } },
  })
    .composite([
      { input: foto, left: x, top: y },
      { input: marcoPng, left: 0, top: 0 },
    ])
    .jpeg({
      quality: RANCHERA_CALIDAD_JPEG,
      mozjpeg: true,
      progressive: true,
      // Sin submuestreo de color: el rojo del logo y las rayas queda nítido.
      chromaSubsampling: "4:4:4",
    })
    .toBuffer();
};
