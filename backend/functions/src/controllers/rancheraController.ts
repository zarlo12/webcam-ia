import { onRequest } from "firebase-functions/v2/https";
import {
  RANCHERA_AUTORIZACION,
  RANCHERA_COLLECTION,
  RANCHERA_LIENZO,
  RANCHERA_MAX_BYTES,
  RANCHERA_STORAGE,
  RANCHERA_VENTANA,
  esIdRanchera,
} from "../config/ranchera";
import { FotoInvalida, ponerMarco, validarFoto } from "../utils/rancheraComposer";
import { guardarFotoNueva, leerFoto, rutaFoto } from "../utils/rancheraStorage";
import { type AutorizacionDatos, registrarFoto } from "../utils/rancheraFirestore";
import { getBoundary, parseMultipartData, readRequestBody } from "../utils/multipart";

/**
 * Ranchera · Foto con marco.
 *
 * Endpoints con prefijo propio para no chocar con las otras campañas del mismo
 * proyecto de Firebase:
 *   - rancheraSubirFoto     POST  foto + autorización → marco → Storage → { id }
 *   - rancheraFoto          GET   /foto/<id>.jpg (por Hosting) → el JPEG
 *   - rancheraHealthCheck   GET   estado
 */

interface Subida {
  foto: Buffer | null;
  campos: Record<string, string>;
}

/**
 * La foto viene en el campo "foto" de un multipart, con la autorización en los
 * campos "autorizacion" y "autorizadaEn". Como cuerpo crudo image/*, la
 * autorización va en las cabeceras X-Ranchera-Autorizacion y
 * X-Ranchera-Autorizada-En.
 */
const leerSubida = (req: { get(h: string): string | undefined }, cuerpo: Buffer): Subida => {
  const tipo = req.get("content-type") || "";
  if (tipo.startsWith("image/")) {
    return {
      foto: cuerpo,
      campos: {
        autorizacion: req.get("x-ranchera-autorizacion") ?? "",
        autorizadaEn: req.get("x-ranchera-autorizada-en") ?? "",
      },
    };
  }
  if (tipo.includes("multipart/form-data")) {
    const boundary = getBoundary(tipo);
    if (!boundary) return { foto: null, campos: {} };
    const { fields, files } = parseMultipartData(cuerpo, boundary);
    return { foto: files.foto ?? null, campos: fields };
  }
  return { foto: null, campos: {} };
};

/** La autorización de Habeas Data que mandó el kiosco, o null si no vino. */
const leerAutorizacion = (campos: Record<string, string>): AutorizacionDatos | null => {
  const version = (campos.autorizacion || "").trim();
  if (!RANCHERA_AUTORIZACION.version.test(version)) return null;
  const en = new Date(campos.autorizadaEn || "");
  return {
    version,
    aceptadaEn: Number.isNaN(en.getTime()) ? null : en.toISOString(),
    responsable: RANCHERA_AUTORIZACION.responsable,
    politica: RANCHERA_AUTORIZACION.politica,
  };
};

export const rancheraSubirFoto = onRequest(
  { cors: true, timeoutSeconds: 60, memory: "1GiB", maxInstances: 10, region: "us-central1" },
  async (req, res) => {
    const inicio = Date.now();
    try {
      if (req.method !== "POST") {
        res.status(405).json({ success: false, error: "Método no permitido. Usa POST." });
        return;
      }

      const cuerpo = await readRequestBody(req);
      if (cuerpo.length > RANCHERA_MAX_BYTES) {
        res.status(413).json({ success: false, error: "La foto pesa demasiado." });
        return;
      }

      const { foto: captura, campos } = leerSubida(req, cuerpo);

      // Habeas Data: sin autorización la foto ni se procesa ni se guarda.
      const autorizacion = leerAutorizacion(campos);
      if (!autorizacion) {
        res.status(403).json({
          success: false,
          error: "Sin la autorización de tratamiento de datos no podemos guardar la foto.",
        });
        return;
      }

      if (!captura || captura.length === 0) {
        res.status(400).json({
          success: false,
          error: "No se recibió la foto. Envíala en el campo 'foto' (multipart) o como image/jpeg.",
        });
        return;
      }

      const medida = await validarFoto(captura);
      const jpeg = await ponerMarco(captura);
      const id = await guardarFotoNueva(jpeg, {
        autorizacion: autorizacion.version,
        autorizadaEn: autorizacion.aceptadaEn ?? "",
      });
      const ms = Date.now() - inicio;

      await registrarFoto(id, {
        ruta: rutaFoto(id),
        bytes: jpeg.length,
        ancho: RANCHERA_LIENZO.width,
        alto: RANCHERA_LIENZO.height,
        capturaAncho: medida.width,
        capturaAlto: medida.height,
        ms,
        autorizacion,
      });

      console.log(
        `[RANCHERA] 📸 ${id}  ${medida.width}×${medida.height} → ${(jpeg.length / 1024).toFixed(0)} KB en ${ms} ms · ${autorizacion.version}`,
      );
      res.status(200).json({ success: true, id });
    } catch (error) {
      if (error instanceof FotoInvalida) {
        res.status(400).json({ success: false, error: error.message });
        return;
      }
      console.error("[RANCHERA] ❌ Error guardando la foto:", error);
      res.status(500).json({ success: false, error: "No pudimos guardar la foto. Inténtalo de nuevo." });
    }
  },
);

/**
 * Sirve la foto. Se llama a través de Hosting (`/foto/<id>.jpg`), para que la
 * página de descarga la pida a su mismo dominio: así puede convertirla en
 * archivo y abrir el menú de compartir del celular ("Guardar imagen").
 *
 * `?descargar=1` la entrega como adjunto, para el botón de descarga.
 * Las fotos no cambian nunca: el CDN de Hosting las cachea un año.
 */
export const rancheraFoto = onRequest(
  { maxInstances: 10, timeoutSeconds: 30, memory: "256MiB", region: "us-central1" },
  async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.status(405).send("Método no permitido");
      return;
    }

    // Por Hosting llega /foto/<id>.jpg; directo a la función, ?id=<id>.
    const delPath = req.path.split("/").pop()?.replace(/\.jpe?g$/i, "");
    const id = (req.query.id as string | undefined) ?? delPath;

    if (!esIdRanchera(id)) {
      res.status(404).set("Cache-Control", "no-store").send("Foto no encontrada");
      return;
    }

    try {
      const foto = await leerFoto(id);
      if (!foto) {
        res.status(404).set("Cache-Control", "no-store").send("Foto no encontrada");
        return;
      }

      const adjunto = req.query.descargar !== undefined;
      res
        .status(200)
        .set({
          "Content-Type": "image/jpeg",
          "Content-Length": String(foto.length),
          "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
          "Content-Disposition": `${adjunto ? "attachment" : "inline"}; filename="ranchera-${id}.jpg"`,
        })
        .send(foto);
    } catch (error) {
      console.error(`[RANCHERA] ❌ Error leyendo ${id}:`, error);
      res.status(500).set("Cache-Control", "no-store").send("Error leyendo la foto");
    }
  },
);

export const rancheraHealthCheck = onRequest(
  { cors: true, maxInstances: 10, timeoutSeconds: 30, memory: "256MiB", region: "us-central1" },
  async (_req, res) => {
    res.status(200).json({
      success: true,
      service: "Ranchera · Foto con marco",
      message: "🤠 Servicio activo",
      timestamp: new Date().toISOString(),
      version: "1.1.0",
      metodo: "marco fijo compuesto en el servidor (sin IA)",
      habeasData: "obligatoria: sin autorización no se guarda la foto",
      lienzo: RANCHERA_LIENZO,
      ventana: RANCHERA_VENTANA,
      storage: RANCHERA_STORAGE,
      collection: RANCHERA_COLLECTION,
    });
  },
);
