import * as admin from "firebase-admin";
import { NAVIDAD_COLLECTION, NavidadDisenoId } from "../config/navidad";

// storage.ts ya llama a initializeApp; se repite la guarda por si este módulo
// se carga primero.
if (!admin.apps.length) {
  admin.initializeApp();
}

export interface NavidadParticipante {
  nombre?: string;
  celular?: string;
  correo?: string;
  empresa?: string;
  diseno: NavidadDisenoId;
  disenoNombre: string;
  originalImageUrl: string;
  /** Personas recortadas, en PNG, por si hay que re-componer la postal. */
  cutoutUrl: string;
  resultImageUrl: string;
  /** Fracción del cuadro ocupada por personas: ayuda a revisar fotos raras. */
  ocupacion: number;
  requestId: string;
  model: string;
}

/**
 * Guarda el registro del participante junto con las URLs de su postal.
 *
 * Nunca lanza: si Firestore falla, la postal ya está hecha y no queremos que
 * el visitante se quede sin ella por un error de base de datos.
 */
export const saveNavidadParticipante = async (
  data: NavidadParticipante,
): Promise<string | null> => {
  try {
    const doc = await admin
      .firestore()
      .collection(NAVIDAD_COLLECTION)
      .add({
        ...data,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        campaign: "claro-empresas-navidad-2026",
      });

    console.log(`[NAVIDAD] 🗄️  Registro guardado en Firestore: ${doc.id}`);
    return doc.id;
  } catch (error) {
    console.error("[NAVIDAD] ⚠️  No se pudo guardar el registro en Firestore:", error);
    return null;
  }
};
