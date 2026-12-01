/**
 * Ranchera · Foto con marco — configuración del kiosco.
 *
 * Sin IA y sin registro: foto → marco → QR. El marco se pinta aquí encima del
 * video en vivo con los mismos números que usa el servidor para componer la
 * foto final, así que lo que se ve en pantalla es lo que se descarga.
 */

/** Medida del marco maestro (MarcoFotosRanchera_cv2.png). */
export const LIENZO = { width: 2500, height: 1665 } as const;

/**
 * Dónde va la foto dentro del marco, en px del lienzo (ventana transparente +
 * 16 px de sangrado). Medido por scripts/prepare-ranchera-assets.py, que
 * verifica que coincida con el arte y con backend/functions/src/config/ranchera.ts.
 */
export const VENTANA = { x: 136, y: 168, width: 2225, height: 1326 } as const;

/** La ventana en % del marco, para posicionar el video encima. */
export const VENTANA_CSS = {
  left: `${(VENTANA.x / LIENZO.width) * 100}%`,
  top: `${(VENTANA.y / LIENZO.height) * 100}%`,
  width: `${(VENTANA.width / LIENZO.width) * 100}%`,
  height: `${(VENTANA.height / LIENZO.height) * 100}%`,
} as const;

/**
 * Lado mayor de la foto que se manda al servidor. La ventana mide 2225 px de
 * ancho: con esto la foto llega a su resolución nativa sin agrandarse de más.
 */
export const LADO_MAYOR_CAPTURA = 2225;

/** Segundos de cuenta regresiva antes de la foto. */
export const CUENTA_SEGUNDOS = 3;

/** En la revisión, sin que nadie toque nada, se descarta y vuelve a la cámara. */
export const ESPERA_REVISION_MS = 45_000;

/** Tiempo que el QR queda en pantalla antes de volver solo a la cámara. */
export const ESPERA_QR_MS = 60_000;

/**
 * La autorización de datos es de quien la dio: si en este tiempo nadie toma la
 * foto, se borra para que el siguiente grupo no llegue con la casilla marcada.
 */
export const ESPERA_AUTORIZACION_MS = 90_000;

/** El aviso de datos se cierra solo si nadie lo atiende. */
export const ESPERA_AVISO_MS = 60_000;

/** El "¡Sin problema!" tras no aceptar dura esto en pantalla. */
export const ESPERA_RECHAZO_MS = 9_000;

/** Pitidos de la cuenta y sonido de obturador. */
export const SONIDO = true;

const PRODUCCION = "https://ranchera-fotos.web.app";

/** Cloud Functions de la activación (prefijo "ranchera"). */
export const URL_FUNCIONES =
  import.meta.env.VITE_RANCHERA_FUNCTIONS_URL || "https://us-central1-imagen-ia-845a3.cloudfunctions.net";

/**
 * Dominio público al que apunta el QR. En el kiosco desplegado es el mismo
 * sitio; en desarrollo (localhost) el celular no podría abrirlo, así que se
 * usa el de producción.
 */
const enLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
export const URL_PUBLICA =
  import.meta.env.VITE_RANCHERA_URL_PUBLICA || (enLocal ? PRODUCCION : window.location.origin);

/** Página de descarga para el celular: es lo que codifica el QR. */
export const enlaceDescarga = (id: string) => `${URL_PUBLICA}/f/${id}`;

/**
 * El JPEG final, servido por Hosting → rancheraFoto en el mismo dominio
 * (ver firebase.json). `descargar` lo pide como adjunto.
 */
export const archivoFoto = (id: string, descargar = false) =>
  `/foto/${id}.jpg${descargar ? "?descargar=1" : ""}`;

/** Ids válidos: los mismos que genera el servidor. */
export const ID_VALIDO = /^[23456789abcdefghjkmnpqrstuvwxyz]{10}$/;
