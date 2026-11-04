import { onRequest } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import navidadService, { NavidadRequest } from "../services/navidadService";
import { esProveedorValido, proveedorActivo } from "../services/proveedores";
import { SummitProvider } from "../config/summit";
import {
  NAVIDAD_COLLECTION,
  NAVIDAD_DISENOS,
  NAVIDAD_LIENZO,
  NAVIDAD_STORAGE,
  isNavidadDisenoId,
} from "../config/navidad";
import {
  detectImageMime,
  getBoundary,
  parseMultipartData,
  readRequestBody,
} from "../utils/multipart";

/**
 * Claro empresas · Postal navideña.
 *
 * Endpoints con nombre propio para no chocar con las otras campañas del mismo
 * proyecto de Firebase (claro-tech-summit y claro-datatech están en producción):
 *   - generateNavidadImage
 *   - navidadHealthCheck
 *   - listNavidadParticipantes
 */

interface NavidadPayload {
  diseno: unknown;
  provider?: string;
  nombre?: string;
  celular?: string;
  correo?: string;
  empresa?: string;
}

const limpiar = (v?: string, max = 120) => v?.trim().slice(0, max) || undefined;

/** Valida el payload y devuelve la request lista, o un mensaje de error. */
function construirPeticion(
  imageData: string,
  payload: NavidadPayload,
): { request?: NavidadRequest; error?: string } {
  const diseno = Number(payload.diseno);
  if (!isNavidadDisenoId(diseno)) {
    return {
      error: `El campo 'diseno' es obligatorio y debe ser 1, 2 o 3. Se recibió: ${JSON.stringify(payload.diseno)}`,
    };
  }

  const pedido = payload.provider?.trim().toLowerCase();
  let provider: SummitProvider | undefined;
  if (pedido) {
    if (!esProveedorValido(pedido)) {
      return { error: `'provider' debe ser 'replicate' o 'fal'. Se recibió: ${pedido}` };
    }
    provider = pedido;
  }

  return {
    request: {
      imageData,
      diseno,
      provider,
      nombre: limpiar(payload.nombre, 80),
      celular: limpiar(payload.celular, 20)?.replace(/\D/g, ""),
      correo: limpiar(payload.correo, 120)?.toLowerCase(),
      empresa: limpiar(payload.empresa, 120),
    },
  };
}

export const generateNavidadImage = onRequest(
  {
    cors: true,
    // El recorte tarda segundos; el tope solo corta cuelgues del proveedor.
    timeoutSeconds: 120,
    memory: "1GiB",
    maxInstances: 10,
    region: "us-central1",
  },
  async (req, res) => {
    console.log("\n🎄 ===== NAVIDAD · CREAR POSTAL =====");

    try {
      if (req.method !== "POST") {
        res.status(405).json({ success: false, error: "Método no permitido. Usa POST." });
        return;
      }

      const contentType = req.get("content-type") || "";
      let imageData: string;
      let payload: NavidadPayload;

      if (contentType.includes("multipart/form-data")) {
        const boundary = getBoundary(contentType);
        if (!boundary) {
          res.status(400).json({ success: false, error: "No se encontró el boundary en el content-type" });
          return;
        }

        const { fields, files } = parseMultipartData(await readRequestBody(req), boundary);
        const imagen = files.image;
        if (!imagen || imagen.length === 0) {
          res.status(400).json({ success: false, error: "No se recibió la foto. Envíala en el campo 'image'." });
          return;
        }

        imageData = `data:${detectImageMime(imagen)};base64,${imagen.toString("base64")}`;
        payload = fields as unknown as NavidadPayload;
        console.log(`🎄 Foto recibida: ${imagen.length} bytes`);
      } else if (contentType.includes("application/json")) {
        const { imageData: datos, ...resto } = req.body || {};
        if (typeof datos !== "string" || !datos.startsWith("data:image/")) {
          res.status(400).json({ success: false, error: "imageData debe ser una data URL base64 de imagen" });
          return;
        }
        imageData = datos;
        payload = resto as NavidadPayload;
      } else {
        res.status(400).json({
          success: false,
          error: "Content-Type no soportado. Usa multipart/form-data o application/json.",
        });
        return;
      }

      const { request, error } = construirPeticion(imageData, payload);
      if (!request) {
        res.status(400).json({ success: false, error });
        return;
      }

      const resultado = await navidadService.generate(request);
      console.log(`🎄 ===== FIN (${resultado.success ? "OK" : resultado.codigo ?? "ERROR"}) =====\n`);
      // SIN_PERSONAS no es un fallo del servidor: es la foto la que hay que repetir.
      res.status(resultado.success ? 200 : resultado.codigo ? 422 : 400).json(resultado);
    } catch (error) {
      console.error("🎄 ❌ Error no controlado:", error);
      res.status(500).json({ success: false, error: "Error interno creando la postal" });
    }
  },
);

export const navidadHealthCheck = onRequest(
  { cors: true, maxInstances: 10, timeoutSeconds: 30, memory: "256MiB", region: "us-central1" },
  async (_req, res) => {
    res.status(200).json({
      success: true,
      service: "Claro empresas · Postal navideña",
      message: "🎄 Servicio activo",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      // Lo primero que hay que poder ver en una caída: quién está recortando.
      provider: proveedorActivo(),
      falKeyConfigurada: !!process.env.FAL_KEY,
      replicateTokenConfigurado: !!process.env.REPLICATE_API_TOKEN,
      metodo: "recorte de personas + composición sobre fondo fijo (sin IA generativa)",
      lienzo: NAVIDAD_LIENZO,
      storage: NAVIDAD_STORAGE,
      collection: NAVIDAD_COLLECTION,
      disenos: Object.values(NAVIDAD_DISENOS),
    });
  },
);

/**
 * Listado de participantes para el panel de registros.
 *
 * Mismo patrón que en las otras campañas: lee con el Admin SDK, así que las
 * reglas de Firestore siguen cerradas y lo único expuesto es lo que devuelve
 * este endpoint.
 *
 * OJO: devuelve nombre, celular, correo y empresa. Para cerrarlo basta con
 * exigir un token: descomentar el bloque de PANEL_TOKEN y definir la variable.
 */
export const listNavidadParticipantes = onRequest(
  { cors: true, maxInstances: 10, timeoutSeconds: 60, memory: "512MiB", region: "us-central1" },
  async (req, res) => {
    // Para proteger el panel, descomentar:
    // if (req.query.token !== process.env.PANEL_TOKEN) {
    //   res.status(401).json({ success: false, error: "No autorizado" });
    //   return;
    // }

    try {
      const limit = Math.min(Number(req.query.limit) || 500, 1000);
      const cursor = req.query.cursor as string | undefined;

      let query = admin
        .firestore()
        .collection(NAVIDAD_COLLECTION)
        .orderBy("createdAt", "desc")
        .orderBy(admin.firestore.FieldPath.documentId(), "desc");

      if (cursor) {
        const [millis, id] = cursor.split("|");
        query = query.startAfter(admin.firestore.Timestamp.fromMillis(Number(millis)), id);
      }

      const snapshot = await query.limit(limit).get();

      const items = snapshot.docs.map((doc) => {
        const d = doc.data();
        const createdAt = d.createdAt as admin.firestore.Timestamp | undefined;
        return {
          id: doc.id,
          nombre: d.nombre ?? "",
          celular: d.celular ?? "",
          correo: d.correo ?? "",
          empresa: d.empresa ?? "",
          diseno: d.diseno ?? null,
          disenoNombre: d.disenoNombre ?? "",
          originalImageUrl: d.originalImageUrl ?? "",
          resultImageUrl: d.resultImageUrl ?? "",
          cutoutUrl: d.cutoutUrl ?? "",
          createdAt: createdAt ? createdAt.toDate().toISOString() : null,
        };
      });

      const last = snapshot.docs[snapshot.docs.length - 1];
      const lastCreatedAt = last?.get("createdAt") as admin.firestore.Timestamp | undefined;

      res.status(200).json({
        success: true,
        collection: NAVIDAD_COLLECTION,
        count: items.length,
        nextCursor:
          snapshot.size === limit && last && lastCreatedAt
            ? `${lastCreatedAt.toMillis()}|${last.id}`
            : null,
        items,
      });
    } catch (error) {
      console.error("🎄 Error listando participantes:", error);
      res.status(500).json({ success: false, error: "No se pudo leer el listado de participantes" });
    }
  },
);
