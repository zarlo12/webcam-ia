import { SummitProvider } from "../config/summit";
import {
  clienteReplicate,
  proveedorActivo,
  urlDesdeReplicate,
} from "./proveedores";

/**
 * Recorte de personas: quita el fondo y devuelve un PNG con transparencia.
 *
 * Es la pieza que hace posible la regla de la campaña navideña —"no cambies
 * nada de las personas"—: el modelo solo decide qué píxeles son persona y
 * cuáles fondo, y los de la persona salen tal cual entraron.
 *
 * Funciona con varias personas a la vez y descarta a la gente que pasa por
 * detrás: se probó con un grupo de tres delante de un pabellón de feria lleno.
 *
 * Sigue a IMAGE_PROVIDER, igual que la generación, para poder cambiar de
 * proveedor si uno se cae en pleno evento:
 *
 *   · fal.ai    → BiRefNet v2 a 2048 px con refinado de bordes (~1,2 s). Es el
 *                 mejor de cuatro modelos probados con pelo rizado: el refinado
 *                 quita el halo gris que deja el fondo original en los bordes
 *                 semitransparentes del pelo.
 *   · Replicate → BiRefNet (~6 s). Mismo recorte, sin refinado de bordes.
 */

const FAL_MODELO = "fal-ai/birefnet/v2";
const FAL_PARAMETROS = {
  model: "General Use (Heavy)",
  operating_resolution: "2048x2048",
  refine_foreground: true,
  output_format: "png",
};

const REPLICATE_MODELO =
  "men1scus/birefnet:f74986db0355b58403ed20963af156525e2891ea3c2d499bfbfb2a28cd87c5d7";

/** Tope propio; el recorte tarda segundos, así que esto solo corta cuelgues. */
const TIEMPO_LIMITE_MS = 90_000;

export interface Recorte {
  /** URL del PNG con transparencia que devolvió el proveedor. */
  url: string;
  proveedor: SummitProvider;
  modelo: string;
}

const recortarConFal = async (imageUrl: string): Promise<string> => {
  const clave = process.env.FAL_KEY;
  if (!clave) throw new Error("Falta FAL_KEY");

  const corte = new AbortController();
  const alarma = setTimeout(() => corte.abort(), TIEMPO_LIMITE_MS);

  let respuesta: Response;
  try {
    respuesta = await fetch(`https://fal.run/${FAL_MODELO}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${clave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ image_url: imageUrl, ...FAL_PARAMETROS }),
      signal: corte.signal,
    });
  } finally {
    clearTimeout(alarma);
  }

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    throw new Error(
      `fal.ai (recorte) respondió ${respuesta.status}: ${detalle.slice(0, 400) || respuesta.statusText}`,
    );
  }

  const datos = (await respuesta.json()) as { image?: { url?: string } };
  const url = datos.image?.url;
  if (!url) throw new Error("fal.ai no devolvió el recorte");
  return url;
};

const recortarConReplicate = async (imageUrl: string): Promise<string> => {
  const salida = await clienteReplicate().run(REPLICATE_MODELO as any, {
    input: { image: imageUrl },
  });
  return urlDesdeReplicate(salida);
};

/**
 * Recorta a las personas de la foto.
 *
 * @param imageUrl URL pública de la foto del visitante.
 * @param forzado Proveedor alterno para pruebas, sin redesplegar.
 */
export const recortarPersonas = async (
  imageUrl: string,
  forzado?: SummitProvider,
): Promise<Recorte> => {
  const proveedor = forzado || proveedorActivo();

  if (proveedor === "fal") {
    return { url: await recortarConFal(imageUrl), proveedor, modelo: FAL_MODELO };
  }
  return {
    url: await recortarConReplicate(imageUrl),
    proveedor,
    modelo: REPLICATE_MODELO.split(":")[0],
  };
};
