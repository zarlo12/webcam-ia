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
exports.componerPostal = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const sharp_1 = __importDefault(require("sharp"));
const navidad_1 = require("../config/navidad");
/**
 * Arma la postal navideña:
 *
 *     fondo fijo  +  personas recortadas  +  marco
 *
 * Las personas se pegan con sus píxeles originales: no se recolorean, no se
 * difuminan, no se les aplica ningún filtro. El marco va encima, pero está
 * diseñado para no pisar caras: el logo arriba, la felicitación abajo y los
 * destellos solo en la franja superior y los bordes extremos.
 *
 * Es el mismo montaje que hace scripts/prepare-navidad-assets.py para las
 * vistas previas del kiosco, así que lo que el visitante ve al elegir diseño
 * es exactamente lo que recibe.
 */
const { width: W, height: H } = navidad_1.NAVIDAD_LIENZO;
/**
 * __dirname apunta a lib/utils en producción y a src/utils al compilar en
 * local; en los dos casos subir dos niveles cae en backend/functions/.
 */
const DIR = path.resolve(__dirname, "..", "..", "assets", "navidad");
/** Fondo y marco de cada diseño, leídos una vez por instancia. */
const cache = new Map();
const cargar = (id) => {
    const listo = cache.get(id);
    if (listo)
        return listo;
    const diseno = navidad_1.NAVIDAD_DISENOS[id];
    const pendiente = (async () => {
        const [fondoBruto, marco] = await Promise.all([
            fs.readFile(path.join(DIR, diseno.fondo)),
            fs.readFile(path.join(DIR, diseno.marco)),
        ]);
        // El fondo ya viene a la medida, pero se normaliza por si alguien cambia
        // el arte sin correr el script.
        const fondo = await (0, sharp_1.default)(fondoBruto)
            .resize(W, H, { fit: "cover" })
            .toBuffer();
        return { fondo, marco };
    })().catch((error) => {
        cache.delete(id);
        throw error;
    });
    cache.set(id, pendiente);
    return pendiente;
};
/**
 * Proporción de píxeles que son persona en el recorte.
 *
 * Se mide sobre una versión pequeña del canal alfa: no hace falta precisión,
 * solo distinguir "hay alguien" de "el recorte quedó vacío".
 */
const medirOcupacion = async (recorte) => {
    const { data, info } = await (0, sharp_1.default)(recorte)
        .resize(108, 135, { fit: "cover" })
        .ensureAlpha()
        .extractChannel("alpha")
        .raw()
        .toBuffer({ resolveWithObject: true });
    let opacos = 0;
    for (let i = 0; i < data.length; i++)
        if (data[i] > 128)
            opacos++;
    return opacos / (info.width * info.height);
};
const componerPostal = async (disenoId, recortePng) => {
    const { fondo, marco } = await cargar(disenoId);
    // La cámara del kiosco captura en 4:5, la misma proporción que la postal,
    // así que `cover` solo escala: las personas caen donde se vieron en pantalla.
    const personas = await (0, sharp_1.default)(recortePng)
        .resize(W, H, { fit: "cover" })
        .ensureAlpha()
        .png()
        .toBuffer();
    const [jpeg, ocupacion] = await Promise.all([
        (0, sharp_1.default)(fondo)
            .composite([
            { input: personas, left: 0, top: 0 },
            { input: marco, left: 0, top: 0 },
        ])
            .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
            .toBuffer(),
        medirOcupacion(personas),
    ]);
    return { jpeg, ocupacion };
};
exports.componerPostal = componerPostal;
//# sourceMappingURL=navidadComposer.js.map