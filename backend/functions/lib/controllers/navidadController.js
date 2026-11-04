"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listNavidadParticipantes = exports.navidadHealthCheck = exports.generateNavidadImage = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const navidadService_1 = __importDefault(require("../services/navidadService"));
const proveedores_1 = require("../services/proveedores");
const navidad_1 = require("../config/navidad");
const multipart_1 = require("../utils/multipart");
const limpiar = (v, max = 120) => v?.trim().slice(0, max) || undefined;
/** Valida el payload y devuelve la request lista, o un mensaje de error. */
function construirPeticion(imageData, payload) {
    const diseno = Number(payload.diseno);
    if (!(0, navidad_1.isNavidadDisenoId)(diseno)) {
        return {
            error: `El campo 'diseno' es obligatorio y debe ser 1, 2 o 3. Se recibió: ${JSON.stringify(payload.diseno)}`,
        };
    }
    const pedido = payload.provider?.trim().toLowerCase();
    let provider;
    if (pedido) {
        if (!(0, proveedores_1.esProveedorValido)(pedido)) {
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
exports.generateNavidadImage = (0, https_1.onRequest)({
    cors: true,
    // El recorte tarda segundos; el tope solo corta cuelgues del proveedor.
    timeoutSeconds: 120,
    memory: "1GiB",
    maxInstances: 10,
    region: "us-central1",
}, async (req, res) => {
    console.log("\n🎄 ===== NAVIDAD · CREAR POSTAL =====");
    try {
        if (req.method !== "POST") {
            res.status(405).json({ success: false, error: "Método no permitido. Usa POST." });
            return;
        }
        const contentType = req.get("content-type") || "";
        let imageData;
        let payload;
        if (contentType.includes("multipart/form-data")) {
            const boundary = (0, multipart_1.getBoundary)(contentType);
            if (!boundary) {
                res.status(400).json({ success: false, error: "No se encontró el boundary en el content-type" });
                return;
            }
            const { fields, files } = (0, multipart_1.parseMultipartData)(await (0, multipart_1.readRequestBody)(req), boundary);
            const imagen = files.image;
            if (!imagen || imagen.length === 0) {
                res.status(400).json({ success: false, error: "No se recibió la foto. Envíala en el campo 'image'." });
                return;
            }
            imageData = `data:${(0, multipart_1.detectImageMime)(imagen)};base64,${imagen.toString("base64")}`;
            payload = fields;
            console.log(`🎄 Foto recibida: ${imagen.length} bytes`);
        }
        else if (contentType.includes("application/json")) {
            const { imageData: datos, ...resto } = req.body || {};
            if (typeof datos !== "string" || !datos.startsWith("data:image/")) {
                res.status(400).json({ success: false, error: "imageData debe ser una data URL base64 de imagen" });
                return;
            }
            imageData = datos;
            payload = resto;
        }
        else {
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
        const resultado = await navidadService_1.default.generate(request);
        console.log(`🎄 ===== FIN (${resultado.success ? "OK" : resultado.codigo ?? "ERROR"}) =====\n`);
        // SIN_PERSONAS no es un fallo del servidor: es la foto la que hay que repetir.
        res.status(resultado.success ? 200 : resultado.codigo ? 422 : 400).json(resultado);
    }
    catch (error) {
        console.error("🎄 ❌ Error no controlado:", error);
        res.status(500).json({ success: false, error: "Error interno creando la postal" });
    }
});
exports.navidadHealthCheck = (0, https_1.onRequest)({ cors: true, maxInstances: 10, timeoutSeconds: 30, memory: "256MiB", region: "us-central1" }, async (_req, res) => {
    res.status(200).json({
        success: true,
        service: "Claro empresas · Postal navideña",
        message: "🎄 Servicio activo",
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        // Lo primero que hay que poder ver en una caída: quién está recortando.
        provider: (0, proveedores_1.proveedorActivo)(),
        falKeyConfigurada: !!process.env.FAL_KEY,
        replicateTokenConfigurado: !!process.env.REPLICATE_API_TOKEN,
        metodo: "recorte de personas + composición sobre fondo fijo (sin IA generativa)",
        lienzo: navidad_1.NAVIDAD_LIENZO,
        storage: navidad_1.NAVIDAD_STORAGE,
        collection: navidad_1.NAVIDAD_COLLECTION,
        disenos: Object.values(navidad_1.NAVIDAD_DISENOS),
    });
});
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
exports.listNavidadParticipantes = (0, https_1.onRequest)({ cors: true, maxInstances: 10, timeoutSeconds: 60, memory: "512MiB", region: "us-central1" }, async (req, res) => {
    // Para proteger el panel, descomentar:
    // if (req.query.token !== process.env.PANEL_TOKEN) {
    //   res.status(401).json({ success: false, error: "No autorizado" });
    //   return;
    // }
    try {
        const limit = Math.min(Number(req.query.limit) || 500, 1000);
        const cursor = req.query.cursor;
        let query = admin
            .firestore()
            .collection(navidad_1.NAVIDAD_COLLECTION)
            .orderBy("createdAt", "desc")
            .orderBy(admin.firestore.FieldPath.documentId(), "desc");
        if (cursor) {
            const [millis, id] = cursor.split("|");
            query = query.startAfter(admin.firestore.Timestamp.fromMillis(Number(millis)), id);
        }
        const snapshot = await query.limit(limit).get();
        const items = snapshot.docs.map((doc) => {
            const d = doc.data();
            const createdAt = d.createdAt;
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
        const lastCreatedAt = last?.get("createdAt");
        res.status(200).json({
            success: true,
            collection: navidad_1.NAVIDAD_COLLECTION,
            count: items.length,
            nextCursor: snapshot.size === limit && last && lastCreatedAt
                ? `${lastCreatedAt.toMillis()}|${last.id}`
                : null,
            items,
        });
    }
    catch (error) {
        console.error("🎄 Error listando participantes:", error);
        res.status(500).json({ success: false, error: "No se pudo leer el listado de participantes" });
    }
});
//# sourceMappingURL=navidadController.js.map