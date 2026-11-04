import axios from "axios";
import type { DisenoId } from "../config/navidad";
import type { RegistroData } from "../screens/navidad/Registro";

/**
 * Cliente de las Cloud Functions de la postal navideña de Claro empresas.
 *
 * Endpoints propios de esta activación: no se comparten con claro-tech-summit
 * ni con claro-datatech, que están en producción en el mismo proyecto.
 */
const BASE_URL =
  import.meta.env.VITE_NAVIDAD_FUNCTIONS_URL ||
  "https://us-central1-imagen-ia-845a3.cloudfunctions.net";

const ENDPOINTS = {
  generate: `${BASE_URL}/generateNavidadImage`,
};

export interface NavidadResponse {
  success: boolean;
  imageUrl?: string;
  error?: string;
  /** El servidor no encontró a nadie en la foto. */
  codigo?: "SIN_PERSONAS";
  requestId?: string;
}

class NavidadService {
  /**
   * Manda la foto, el diseño y el registro.
   *
   * El backend es dueño del fondo y del marco en alta: aquí solo viaja el
   * número de diseño (1–3), así que no se pueden desincronizar.
   */
  async generate(foto: Blob, diseno: DisenoId, registro: RegistroData | null): Promise<NavidadResponse> {
    try {
      const formData = new FormData();
      formData.append("image", foto, "grupo.jpg");
      formData.append("diseno", String(diseno));
      if (registro) {
        formData.append("nombre", registro.nombre);
        formData.append("celular", registro.celular);
        formData.append("correo", registro.correo);
        formData.append("empresa", registro.empresa);
      }

      const { data } = await axios.post<NavidadResponse>(ENDPOINTS.generate, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
        // El 422 de "no hay nadie en la foto" es una respuesta útil, no un fallo.
        validateStatus: (s) => s < 500,
      });
      return data;
    } catch (error) {
      console.error("🎄 Error creando la postal:", error);
      if (axios.isAxiosError(error)) {
        return {
          success: false,
          error: error.response?.data?.error || error.message || "Error de red al contactar el servicio",
        };
      }
      return { success: false, error: "Ocurrió un error inesperado" };
    }
  }
}

export default new NavidadService();
