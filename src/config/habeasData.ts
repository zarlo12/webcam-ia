/**
 * Habeas Data · autorización para el tratamiento de la imagen (Ley 1581 de 2012).
 *
 * Sin esta autorización el kiosco no toma la foto, y el servidor no la guarda.
 * El texto cubre lo que la Política de Tratamiento de Datos Personales del
 * Grupo Empresarial Nutresa (13 de junio de 2022, cap. V) exige informar al
 * pedir la autorización:
 *   (i) tratamiento y finalidad · (ii) que es voluntaria y lo de los menores ·
 *   (iii) derechos y canales · (iv) quién es el responsable · (v) dónde está la política.
 *
 * ⚠️  Si cambias el texto, cambia también VERSION (habeas-AAAA-MM-DD): es lo que
 * queda guardado como prueba con cada foto, y el texto de cada versión es el
 * que está en el historial de git de este archivo.
 */

export const VERSION = "habeas-2026-11-30";

export const RESPONSABLE = {
  nombre: "Industria de Alimentos Zenú S.A.S.",
  nit: "811.035.741-2",
  direccion: "Carrera 64C No. 104-03, Medellín",
  correo: "servicioalcliente@negociocarnico.com.co",
  linea: "018000 519 368",
} as const;

/** La política completa: la misma que enlaza el pie de ranchera.com.co. */
export const POLITICA_URL =
  "https://data.gruponutresa.com/prosperidad/politica_de_tratamiento_de_datos_personales.pdf";

/** Lo que dice la casilla junto al botón de la foto. */
export const CASILLA = "Acepto el tratamiento de mis datos personales";

/**
 * La autorización completa, en primera persona: la declara quien toca "Acepto".
 * Cada párrafo es una lista de trozos; los `fuerte` van en negrita.
 */
export type Trozo = string | { fuerte: string };

export const AUTORIZACION: Trozo[][] = [
  [
    "Al tocar «Acepto» autorizo de manera previa, expresa e informada a ",
    { fuerte: `${RESPONSABLE.nombre} (NIT ${RESPONSABLE.nit})` },
    ", compañía del Grupo Empresarial Nutresa, para tratar mi imagen y la de quienes aparecen conmigo en la foto con el fin de ",
    { fuerte: "tomar la fotografía en esta activación de Ranchera, ponerle el marco de la marca, guardarla de forma segura y entregármela por un código QR" },
    ".",
  ],
  [
    "Autorizar es ",
    { fuerte: "voluntario" },
    ": si no acepto, no se toma la foto. Si en ella aparecen menores de edad, declaro ser su representante legal o contar con su autorización.",
  ],
  [
    "Puedo conocer, actualizar, rectificar y suprimir mis datos, pedir prueba de esta autorización o revocarla escribiendo a ",
    { fuerte: RESPONSABLE.correo },
    " o llamando a la línea gratuita ",
    { fuerte: RESPONSABLE.linea },
    ` (${RESPONSABLE.direccion}).`,
  ],
  [
    "El tratamiento se rige por la ",
    { fuerte: "Política de Tratamiento de Datos Personales del Grupo Empresarial Nutresa" },
    ", que puedes leer escaneando el código.",
  ],
];
