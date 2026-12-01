import * as admin from "firebase-admin";
import { randomInt } from "crypto";
import { firebaseConfig } from "../config";
import { RANCHERA_ID, RANCHERA_STORAGE } from "../config/ranchera";

if (!admin.apps.length) {
  admin.initializeApp();
}

/**
 * Fotos de Ranchera en Storage.
 *
 * A diferencia de las otras campañas, los archivos NO se hacen públicos: son
 * fotos de personas y solo se llega a ellas por rancheraFoto con el id del QR.
 * Así tampoco hace falta tocar el CORS del bucket, que comparten todas las
 * campañas: la página de descarga pide la foto a su mismo dominio.
 */

const bucket = () => admin.storage().bucket(firebaseConfig.bucketName);

export const rutaFoto = (id: string) => `${RANCHERA_STORAGE}/${id}.jpg`;

export const nuevoId = () => {
  const { alfabeto, largo } = RANCHERA_ID;
  let id = "";
  for (let i = 0; i < largo; i++) id += alfabeto[randomInt(alfabeto.length)];
  return id;
};

/**
 * Guarda la foto con un id nuevo y lo devuelve.
 *
 * `ifGenerationMatch: 0` hace la creación atómica: si el id ya existiera, GCS
 * responde 412 en vez de pisar la foto de otra persona, y se prueba con otro.
 * `extra` va a los metadatos del archivo (la prueba de la autorización viaja
 * con la foto).
 */
export const guardarFotoNueva = async (jpeg: Buffer, extra: Record<string, string> = {}): Promise<string> => {
  for (let intento = 0; intento < 5; intento++) {
    const id = nuevoId();
    try {
      await bucket()
        .file(rutaFoto(id))
        .save(jpeg, {
          resumable: false,
          preconditionOpts: { ifGenerationMatch: 0 },
          metadata: {
            contentType: "image/jpeg",
            metadata: { ...extra, campaign: "ranchera-fotos", creadaEn: new Date().toISOString() },
          },
        });
      return id;
    } catch (error) {
      if ((error as { code?: number }).code === 412) continue;
      throw error;
    }
  }
  throw new Error("No se pudo reservar un id libre para la foto");
};

/** La foto, o null si no existe. */
export const leerFoto = async (id: string): Promise<Buffer | null> => {
  try {
    const [datos] = await bucket().file(rutaFoto(id)).download();
    return datos;
  } catch (error) {
    if ((error as { code?: number }).code === 404) return null;
    throw error;
  }
};
