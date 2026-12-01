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
exports.registrarFoto = void 0;
const admin = __importStar(require("firebase-admin"));
const ranchera_1 = require("../config/ranchera");
if (!admin.apps.length) {
    admin.initializeApp();
}
/**
 * Registra la foto en Firestore, con el id del QR como id del documento.
 *
 * Sin nombre, correo ni teléfono: la activación no tiene registro. Guarda la
 * prueba de la autorización, y sirve para contar fotos por hora y encontrar
 * una si alguien pide que se borre.
 *
 * Nunca lanza: la foto ya está guardada (con la autorización en sus
 * metadatos) y el QR funciona sin este registro, así que una caída de
 * Firestore no debe dejar a nadie sin su foto.
 */
const registrarFoto = async (id, datos) => {
    try {
        await admin
            .firestore()
            .collection(ranchera_1.RANCHERA_COLLECTION)
            .doc(id)
            .set({
            ...datos,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            campaign: "ranchera-fotos-2026",
        });
        return true;
    }
    catch (error) {
        console.error(`[RANCHERA] ⚠️  No se pudo registrar ${id} en Firestore:`, error);
        return false;
    }
};
exports.registrarFoto = registrarFoto;
//# sourceMappingURL=rancheraFirestore.js.map