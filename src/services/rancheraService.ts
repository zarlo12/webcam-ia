import axios from "axios";
import { URL_FUNCIONES } from "../config/ranchera";

/**
 * Cliente de rancheraSubirFoto.
 *
 * Se manda la foto tal cual la tomó la cámara, ya recortada a la proporción
 * de la ventana del marco; el servidor pone el marco y la guarda. Es un
 * multipart y no un image/jpeg crudo para que el navegador no tenga que hacer
 * la consulta previa de CORS: una ida y vuelta menos en cada foto.
 */

export interface SubidaRespuesta {
  success: boolean;
  id?: string;
  error?: string;
}

/** La autorización de Habeas Data que acompaña a la foto. Sin ella el servidor la rechaza. */
export interface Autorizacion {
  version: string;
  /** Cuándo tocaron "Acepto" (ISO). */
  en: string;
}

export const subirFoto = async (foto: Blob, autorizacion: Autorizacion): Promise<SubidaRespuesta> => {
  try {
    const datos = new FormData();
    datos.append("autorizacion", autorizacion.version);
    datos.append("autorizadaEn", autorizacion.en);
    datos.append("foto", foto, "foto.jpg");
    const { data } = await axios.post<SubidaRespuesta>(`${URL_FUNCIONES}/rancheraSubirFoto`, datos, {
      timeout: 45_000,
      validateStatus: (s) => s < 500,
    });
    return data;
  } catch (error) {
    console.error("🤠 Error subiendo la foto:", error);
    if (axios.isAxiosError(error)) {
      if (error.code === "ECONNABORTED") return { success: false, error: "La conexión está muy lenta." };
      return { success: false, error: error.response?.data?.error || "Revisa la conexión a internet." };
    }
    return { success: false, error: "Ocurrió un error inesperado." };
  }
};
