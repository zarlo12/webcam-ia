"use strict";
/**
 * Configuración de Ranchera · Foto con marco.
 *
 * La activación más simple de todas: SIN inteligencia artificial y SIN
 * registro. El visitante se toma la foto, el servidor le pone el marco de
 * Ranchera y le devuelve un código para descargarla por QR.
 *
 *     foto de la cámara  →  dentro de la VENTANA del marco  +  marco encima
 *
 * El marco se compone aquí y no en el navegador: así cualquier imagen que
 * entre por el endpoint sale con el marco de la marca, y no sirve para alojar
 * imágenes arbitrarias con un enlace de Ranchera.
 *
 * Namespacing: el proyecto de Firebase (imagen-ia-845a3) hospeda varias
 * campañas en producción. Todo lo de esta va prefijado con "ranchera".
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RANCHERA_AUTORIZACION = exports.esIdRanchera = exports.RANCHERA_ID = exports.RANCHERA_LADO_MINIMO = exports.RANCHERA_MAX_BYTES = exports.RANCHERA_CALIDAD_JPEG = exports.RANCHERA_VENTANA = exports.RANCHERA_LIENZO = exports.RANCHERA_MARCO = exports.RANCHERA_STORAGE = exports.RANCHERA_COLLECTION = void 0;
/** Colección de Firestore: un documento por foto, con el id corto del QR. */
exports.RANCHERA_COLLECTION = "ranchera_fotos";
/** Carpeta de Storage. Los archivos NO son públicos: se sirven por rancheraFoto. */
exports.RANCHERA_STORAGE = "ranchera-fotos/fotos";
/** El marco maestro, dentro de backend/functions/assets/ranchera/. */
exports.RANCHERA_MARCO = "marco.png";
/** Medida del marco maestro (MarcoFotosRanchera_cv2.png): 3:2 horizontal. */
exports.RANCHERA_LIENZO = { width: 2500, height: 1665 };
/**
 * Dónde va la foto dentro del marco, en px del lienzo: la ventana
 * transparente más 16 px de sangrado por lado, para que el borde suave del
 * marco nunca deje ver una franja vacía.
 *
 * Medido del canal alfa por scripts/prepare-ranchera-assets.py, que también
 * verifica que este número y el del frontend coincidan con el arte.
 */
exports.RANCHERA_VENTANA = { x: 136, y: 168, width: 2225, height: 1326 };
/** Calidad del JPEG final: casi sin pérdida visible, ~1 MB. */
exports.RANCHERA_CALIDAD_JPEG = 90;
/** Tope de la foto que sube el kiosco. Una captura de 1080p pesa ~400 KB. */
exports.RANCHERA_MAX_BYTES = 12 * 1024 * 1024;
/** Por debajo de esto no es una foto de cámara: se rechaza. */
exports.RANCHERA_LADO_MINIMO = 480;
/**
 * Id corto del QR: 10 caracteres sin letras que se confunden (0/o, 1/l/i).
 * 31^10 ≈ 8·10^14 combinaciones: no se puede adivinar el enlace de otra foto.
 */
exports.RANCHERA_ID = {
    alfabeto: "23456789abcdefghjkmnpqrstuvwxyz",
    largo: 10,
};
const esIdRanchera = (v) => typeof v === "string" && new RegExp(`^[${exports.RANCHERA_ID.alfabeto}]{${exports.RANCHERA_ID.largo}}$`).test(v);
exports.esIdRanchera = esIdRanchera;
/**
 * Habeas Data (Ley 1581 de 2012). Sin autorización no se guarda la foto: el
 * kiosco la pide antes de tomarla y manda la versión del texto que aceptó la
 * persona (src/config/habeasData.ts, versionado en git). La versión y la hora
 * quedan como prueba en el propio archivo de Storage y en Firestore, como pide
 * la política del Grupo Nutresa ("conservarán pruebas de dichas autorizaciones").
 */
exports.RANCHERA_AUTORIZACION = {
    responsable: "Industria de Alimentos Zenú S.A.S. · NIT 811.035.741-2",
    politica: "https://data.gruponutresa.com/prosperidad/politica_de_tratamiento_de_datos_personales.pdf",
    version: /^habeas-\d{4}-\d{2}-\d{2}$/,
};
//# sourceMappingURL=ranchera.js.map