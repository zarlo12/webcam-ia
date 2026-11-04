"use strict";
/**
 * Configuración de la postal navideña de Claro empresas.
 *
 * Esta activación es distinta de todas las anteriores en un punto clave: las
 * personas NO pasan por un modelo generativo. Se recortan del fondo y se pegan,
 * con sus píxeles originales, sobre una escena navideña fija. Un modelo que
 * "re-dibuja" la foto nunca puede garantizar que la cara y la ropa queden
 * idénticas; un recorte sí, porque literalmente no las toca.
 *
 *     fondo fijo  +  personas recortadas  +  marco con logo y felicitación
 *
 * Los tres fondos se generaron una sola vez y viven en el paquete de la
 * función (ver referencias_04/fondos/PROMPTS.md): todos los visitantes reciben
 * siempre las mismas tres escenas.
 *
 * Namespacing: el proyecto de Firebase (imagen-ia-845a3) hospeda varias
 * campañas, y claro-tech-summit y claro-datatech están en producción. Todo lo
 * de esta va prefijado para no pisarlas.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isNavidadDisenoId = exports.NAVIDAD_DISENOS = exports.NAVIDAD_MINIMO_PERSONAS = exports.NAVIDAD_LIENZO = exports.NAVIDAD_STORAGE = exports.NAVIDAD_COLLECTION = void 0;
/** Colección de Firestore. No la comparte ninguna otra campaña. */
exports.NAVIDAD_COLLECTION = "claro_empresas_navidad_participantes";
/** Carpetas de Storage, todas bajo el mismo prefijo. */
exports.NAVIDAD_STORAGE = {
    originals: "claro-empresas-navidad/originales",
    /** Las personas recortadas, en PNG: sirven para re-componer sin repetir la foto. */
    cutouts: "claro-empresas-navidad/recortes",
    generated: "claro-empresas-navidad/postales",
};
/** Medida de la postal: 4:5, el formato vertical de Instagram. */
exports.NAVIDAD_LIENZO = { width: 1080, height: 1350 };
/**
 * Por debajo de este porcentaje de la foto ocupado por personas, se asume que
 * no hay nadie en cuadro y se avisa en vez de entregar una postal vacía.
 */
exports.NAVIDAD_MINIMO_PERSONAS = 0.02;
exports.NAVIDAD_DISENOS = {
    1: { id: 1, nombre: "Gala Dorada", fondo: "fondo-1.jpg", marco: "marco-1.png" },
    2: { id: 2, nombre: "Rojo Claro", fondo: "fondo-2.jpg", marco: "marco-2.png" },
    3: { id: 3, nombre: "Invierno Mágico", fondo: "fondo-3.jpg", marco: "marco-3.png" },
};
const isNavidadDisenoId = (v) => v === 1 || v === 2 || v === 3;
exports.isNavidadDisenoId = isNavidadDisenoId;
//# sourceMappingURL=navidad.js.map