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
Object.defineProperty(exports, "__esModule", { value: true });
exports.leerFoto = exports.guardarFotoNueva = exports.nuevoId = exports.rutaFoto = void 0;
const admin = __importStar(require("firebase-admin"));
const crypto_1 = require("crypto");
const config_1 = require("../config");
const ranchera_1 = require("../config/ranchera");
if (!admin.apps.length) {
    admin.initializeApp();
}
/**
 * Fotos de Ranchera en Storage.
 *
 * A diferencia de las otras campañas, los archivos NO se hacen públicos: son
 * fotos de personas y solo se llega a ellas por rancheraFoto con el id del QR.
 * Así tampoco hace falta tocar el CORS del bucket, que comparten todas las
 * campañas: la página de descarga pide la foto a su mismo dominio.
 */
const bucket = () => admin.storage().bucket(config_1.firebaseConfig.bucketName);
const rutaFoto = (id) => `${ranchera_1.RANCHERA_STORAGE}/${id}.jpg`;
exports.rutaFoto = rutaFoto;
const nuevoId = () => {
    const { alfabeto, largo } = ranchera_1.RANCHERA_ID;
    let id = "";
    for (let i = 0; i < largo; i++)
        id += alfabeto[(0, crypto_1.randomInt)(alfabeto.length)];
    return id;
};
exports.nuevoId = nuevoId;
/**
 * Guarda la foto con un id nuevo y lo devuelve.
 *
 * `ifGenerationMatch: 0` hace la creación atómica: si el id ya existiera, GCS
 * responde 412 en vez de pisar la foto de otra persona, y se prueba con otro.
 * `extra` va a los metadatos del archivo (la prueba de la autorización viaja
 * con la foto).
 */
const guardarFotoNueva = async (jpeg, extra = {}) => {
    for (let intento = 0; intento < 5; intento++) {
        const id = (0, exports.nuevoId)();
        try {
            await bucket()
                .file((0, exports.rutaFoto)(id))
                .save(jpeg, {
                resumable: false,
                preconditionOpts: { ifGenerationMatch: 0 },
                metadata: {
                    contentType: "image/jpeg",
                    metadata: { ...extra, campaign: "ranchera-fotos", creadaEn: new Date().toISOString() },
                },
            });
            return id;
        }
        catch (error) {
            if (error.code === 412)
                continue;
            throw error;
        }
    }
    throw new Error("No se pudo reservar un id libre para la foto");
};
exports.guardarFotoNueva = guardarFotoNueva;
/** La foto, o null si no existe. */
const leerFoto = async (id) => {
    try {
        const [datos] = await bucket().file((0, exports.rutaFoto)(id)).download();
        return datos;
    }
    catch (error) {
        if (error.code === 404)
            return null;
        throw error;
    }
};
exports.leerFoto = leerFoto;
//# sourceMappingURL=rancheraStorage.js.map