import sharp from "sharp";
import {
  NAVIDAD_DISENOS,
  NAVIDAD_MINIMO_PERSONAS,
  NAVIDAD_STORAGE,
  NavidadDisenoId,
} from "../config/navidad";
import { SummitProvider } from "../config/summit";
import { base64ToBuffer, generateRequestId, retryWithBackoff } from "../utils";
import { uploadToStorage } from "../utils/storage";
import { componerPostal } from "../utils/navidadComposer";
import { saveNavidadParticipante } from "../utils/navidadFirestore";
import { recortarPersonas } from "./recortePersonas";

export interface NavidadRequest {
  /** Foto del visitante en base64 (data URL). */
  imageData: string;
  diseno: NavidadDisenoId;
  /** Proveedor alterno para pruebas, sin redesplegar. */
  provider?: SummitProvider;
  nombre?: string;
  celular?: string;
  correo?: string;
  empresa?: string;
}

export interface NavidadResponse {
  success: boolean;
  /** La postal terminada: es la que se muestra y se descarga. */
  imageUrl?: string;
  message?: string;
  error?: string;
  /** Código para que el kiosco muestre un mensaje a medida. */
  codigo?: "SIN_PERSONAS";
  requestId?: string;
  diseno?: NavidadDisenoId;
  participanteId?: string | null;
  debug?: {
    originalImage?: string;
    cutout?: string;
    finalImage?: string;
    ocupacion?: number;
    provider?: string;
    model?: string;
  };
}

/**
 * La foto se normaliza ANTES de mandarla a recortar: el recorte y la postal
 * salen con su orientación y su tamaño, así que si hubiera que rotarla o
 * escalarla después ya no encajarían.
 */
const normalizarFoto = (buffer: Buffer): Promise<Buffer> =>
  sharp(buffer)
    .rotate() // respeta el EXIF, por si la foto viene de un celular
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 95 })
    .toBuffer();

const descargar = async (url: string): Promise<Buffer> => {
  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new Error(`No se pudo descargar el recorte: ${respuesta.statusText}`);
  }
  return Buffer.from(await respuesta.arrayBuffer());
};

/**
 * Servicio de la postal navideña de Claro empresas.
 *
 *   1. sube la foto (el proveedor la necesita por URL),
 *   2. recorta a las personas,
 *   3. las compone sobre el fondo fijo con el marco,
 *   4. guarda la postal y el registro.
 *
 * Ningún paso es generativo: no hay prompt, no hay modelo que "imagine" nada.
 */
class NavidadService {
  async generate(request: NavidadRequest): Promise<NavidadResponse> {
    const requestId = generateRequestId();
    const diseno = NAVIDAD_DISENOS[request.diseno];

    try {
      console.log(`[NAVIDAD-${requestId}] ▶ Diseño ${diseno.id} (${diseno.nombre})`);

      // 1. Foto original
      const foto = await normalizarFoto(base64ToBuffer(request.imageData));
      const originalImageUrl = await uploadToStorage(
        foto,
        NAVIDAD_STORAGE.originals,
        `visitante_${requestId}.jpg`,
      );
      console.log(`[NAVIDAD-${requestId}] 📤 Foto subida: ${originalImageUrl}`);

      // 2. Recorte de las personas
      const t0 = Date.now();
      const recorte = await retryWithBackoff(
        () => recortarPersonas(originalImageUrl, request.provider),
        3,
        1500,
      );
      const recortePng = await descargar(recorte.url);
      console.log(
        `[NAVIDAD-${requestId}] ✂️  Recorte con ${recorte.proveedor} en ${Date.now() - t0} ms`,
      );

      // 3. Postal
      const { jpeg, ocupacion } = await componerPostal(diseno.id, recortePng);
      console.log(
        `[NAVIDAD-${requestId}] 🎄 Postal compuesta · personas en el ${(ocupacion * 100).toFixed(1)} % del cuadro`,
      );

      if (ocupacion < NAVIDAD_MINIMO_PERSONAS) {
        // Sin nadie en cuadro la "postal" sería solo el fondo: mejor avisar.
        return {
          success: false,
          codigo: "SIN_PERSONAS",
          error: "No encontramos a nadie en la foto. Párense frente a la cámara e inténtenlo de nuevo.",
          requestId: `navidad-${requestId}`,
          diseno: diseno.id,
        };
      }

      // 4. Guardar postal y recorte en paralelo
      const [finalImageUrl, cutoutUrl] = await Promise.all([
        uploadToStorage(
          jpeg,
          NAVIDAD_STORAGE.generated,
          `postal_diseno${diseno.id}_${requestId}.jpg`,
        ),
        uploadToStorage(
          recortePng,
          NAVIDAD_STORAGE.cutouts,
          `recorte_${requestId}.png`,
          "image/png",
        ),
      ]);
      console.log(`[NAVIDAD-${requestId}] ✅ Listo: ${finalImageUrl}`);

      const participanteId = await saveNavidadParticipante({
        nombre: request.nombre,
        celular: request.celular,
        correo: request.correo,
        empresa: request.empresa,
        diseno: diseno.id,
        disenoNombre: diseno.nombre,
        originalImageUrl,
        cutoutUrl,
        resultImageUrl: finalImageUrl,
        ocupacion: Math.round(ocupacion * 1000) / 1000,
        requestId,
        model: `${recorte.proveedor}:${recorte.modelo}`,
      });

      return {
        success: true,
        imageUrl: finalImageUrl,
        message: `Postal ${diseno.nombre} lista`,
        requestId: `navidad-${requestId}`,
        diseno: diseno.id,
        participanteId,
        debug: {
          originalImage: originalImageUrl,
          cutout: cutoutUrl,
          finalImage: finalImageUrl,
          ocupacion,
          provider: recorte.proveedor,
          model: recorte.modelo,
        },
      };
    } catch (error) {
      console.error(`[NAVIDAD-${requestId}] ❌ Falló la postal:`, error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Error desconocido al crear la postal",
        requestId: `navidad-${requestId}`,
        diseno: request.diseno,
      };
    }
  }
}

export default new NavidadService();
