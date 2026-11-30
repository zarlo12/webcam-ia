import { onRequest } from "firebase-functions/v2/https";
import {
  RANCHERA_COLLECTION,
  RANCHERA_LIENZO,
  RANCHERA_MAX_BYTES,
  RANCHERA_STORAGE,
  RANCHERA_VENTANA,
  esIdRanchera,
} from "../config/ranchera";
import { FotoInvalida, ponerMarco, validarFoto } from "../utils/rancheraComposer";
import { guardarFotoNueva, leerFoto, rutaFoto } from "../utils/rancheraStorage";
import { registrarFoto } from "../utils/rancheraFirestore";
import { getBoundary, parseMultipartData, readRequestBody } from "../utils/multipart";

/**
 * Ranchera · Foto con marco.
 *
 * Endpoints con prefijo propio para no chocar con las otras campañas del mismo
 * proyecto de Firebase:
 *   - rancheraSubirFoto     POST  foto → marco → Storage → { id }
 *   - rancheraFoto          GET   /foto/<id>.jpg (por Hosting) → el JPEG
 *   - rancheraHealthCheck   GET   estado
 */

/** La foto viene en el campo "foto" de un multipart, o como cuerpo crudo image/*. */
const extraerFoto = async (req: { get(h: string): string | undefined }, cuerpo: Buffer): Promise<Buffer | null> => {
  const tipo = req.get("content-type") || "";
  if (tipo.startsWith("image/")) return cuerpo;
  if (tipo.includes("multipart/form-data")) {
    const boundary = getBoundary(tipo);
    if (!boundary) return null;
    const { files } = parseMultipartData(cuerpo, boundary);
    return files.foto ?? null;
  }
  return null;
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

      const captura = await extraerFoto(req, cuerpo);
      if (!captura || captura.length === 0) {
        res.status(400).json({
          success: false,
          error: "No se recibió la foto. Envíala en el campo 'foto' (multipart) o como image/jpeg.",
        });
        return;
      }

      const medida = await validarFoto(captura);
      const jpeg = await ponerMarco(captura);
      const id = await guardarFotoNueva(jpeg);
      const ms = Date.now() - inicio;

      await registrarFoto(id, {
        ruta: rutaFoto(id),
        bytes: jpeg.length,
        ancho: RANCHERA_LIENZO.width,
        alto: RANCHERA_LIENZO.height,
        capturaAncho: medida.width,
        capturaAlto: medida.height,
        ms,
      });

      console.log(`[RANCHERA] 📸 ${id}  ${medida.width}×${medida.height} → ${(jpeg.length / 1024).toFixed(0)} KB en ${ms} ms`);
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
      version: "1.0.0",
      metodo: "marco fijo compuesto en el servidor (sin IA)",
      lienzo: RANCHERA_LIENZO,
      ventana: RANCHERA_VENTANA,
      storage: RANCHERA_STORAGE,
      collection: RANCHERA_COLLECTION,
    });
  },
);
