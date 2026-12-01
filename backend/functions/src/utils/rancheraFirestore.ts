import * as admin from "firebase-admin";
import { RANCHERA_COLLECTION } from "../config/ranchera";

if (!admin.apps.length) {
  admin.initializeApp();
}

export interface RancheraFotoRegistro {
  /** Ruta en Storage. */
  ruta: string;
  bytes: number;
  ancho: number;
  alto: number;
  /** Medida de la foto que mandó el kiosco, antes del marco. */
  capturaAncho: number;
  capturaAlto: number;
  /** Tiempo de composición y guardado, para vigilar el rendimiento en el evento. */
  ms: number;
  /** Prueba de la autorización de Habeas Data con la que se tomó la foto. */
  autorizacion: AutorizacionDatos;
}

export interface AutorizacionDatos {
  /** Versión del texto que vio y aceptó la persona (src/config/habeasData.ts). */
  version: string;
  /** Cuándo tocó "Acepto", según el reloj del kiosco (ISO), si llegó. */
  aceptadaEn: string | null;
  responsable: string;
  politica: string;
}

/**
 * Registra la foto en Firestore, con el id del QR como id del documento.
 *
 * Sin nombre, correo ni teléfono: la activación no tiene registro. Guarda la
 * prueba de la autorización, y sirve para contar fotos por hora y encontrar
 * una si alguien pide que se borre.
 *
 * Nunca lanza: la foto ya está guardada (con la autorización en sus
 * metadatos) y el QR funciona sin este registro, así que una caída de
 * Firestore no debe dejar a nadie sin su foto.
 */
export const registrarFoto = async (id: string, datos: RancheraFotoRegistro): Promise<boolean> => {
  try {
    await admin
      .firestore()
      .collection(RANCHERA_COLLECTION)
      .doc(id)
      .set({
        ...datos,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        campaign: "ranchera-fotos-2026",
      });
    return true;
  } catch (error) {
    console.error(`[RANCHERA] ⚠️  No se pudo registrar ${id} en Firestore:`, error);
    return false;
  }
};
