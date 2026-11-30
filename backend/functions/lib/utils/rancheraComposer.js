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
exports.ponerMarco = exports.validarFoto = exports.FotoInvalida = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const sharp_1 = __importDefault(require("sharp"));
const ranchera_1 = require("../config/ranchera");
/**
 * Pone el marco de Ranchera a una foto:
 *
 *     lienzo 2500×1665  ←  foto (cubre la VENTANA)  ←  marco encima
 *
 * La foto no se toca: ni filtros, ni color, ni retoque. Solo se escala para
 * cubrir la ventana; el kiosco ya la manda recortada con esa proporción, así
 * que en la práctica no se pierde nada más.
 *
 * Es el mismo montaje que scripts/prepare-ranchera-assets.py usa para la
 * muestra, y el kiosco lo imita en pantalla con el mismo marco y los mismos
 * números: lo que el visitante ve al revisar es lo que descarga.
 */
const { width: W, height: H } = ranchera_1.RANCHERA_LIENZO;
/**
 * __dirname apunta a lib/utils en producción y a src/utils en local; en los
 * dos casos subir dos niveles cae en backend/functions/.
 */
const DIR = path.resolve(__dirname, "..", "..", "assets", "ranchera");
/** El marco se lee una vez por instancia. */
let marco = null;
const cargarMarco = () => {
    if (!marco) {
        marco = fs.readFile(path.join(DIR, ranchera_1.RANCHERA_MARCO)).catch((error) => {
            marco = null; // que el siguiente intento lo vuelva a leer
            throw error;
        });
    }
    return marco;
};
class FotoInvalida extends Error {
}
exports.FotoInvalida = FotoInvalida;
/** Revisa que lo recibido sea una foto de verdad, antes de gastar CPU en ella. */
const validarFoto = async (captura) => {
    let meta;
    try {
        meta = await (0, sharp_1.default)(captura).metadata();
    }
    catch {
        throw new FotoInvalida("El archivo no es una imagen válida");
    }
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
        throw new FotoInvalida(`Formato no soportado: ${meta.format ?? "desconocido"}. Usa JPEG, PNG o WebP.`);
    }
    const { width = 0, height = 0 } = meta;
    if (Math.min(width, height) < ranchera_1.RANCHERA_LADO_MINIMO) {
        throw new FotoInvalida(`La foto es muy pequeña (${width}×${height}).`);
    }
    return { width, height };
};
exports.validarFoto = validarFoto;
/** Devuelve el JPEG final con el marco puesto. */
const ponerMarco = async (captura) => {
    const { x, y, width, height } = ranchera_1.RANCHERA_VENTANA;
    const [foto, marcoPng] = await Promise.all([
        (0, sharp_1.default)(captura)
            .rotate() // respeta la orientación EXIF si viniera de un celular
            .resize(width, height, { fit: "cover", position: "centre" })
            .toBuffer(),
        cargarMarco(),
    ]);
    return (0, sharp_1.default)({
        create: { width: W, height: H, channels: 3, background: { r: 42, g: 22, b: 5 } },
    })
        .composite([
        { input: foto, left: x, top: y },
        { input: marcoPng, left: 0, top: 0 },
    ])
        .jpeg({
        quality: ranchera_1.RANCHERA_CALIDAD_JPEG,
        mozjpeg: true,
        progressive: true,
        // Sin submuestreo de color: el rojo del logo y las rayas queda nítido.
        chromaSubsampling: "4:4:4",
    })
        .toBuffer();
};
exports.ponerMarco = ponerMarco;
//# sourceMappingURL=rancheraComposer.js.map