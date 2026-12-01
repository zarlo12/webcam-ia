import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import "./Webcam.scss";

export interface WebcamHandle {
  /** Devuelve exactamente el encuadre que se está viendo, en JPEG. */
  capture: () => Promise<Blob>;
}

export type EstadoCamara = "cargando" | "lista" | "error";

/** "user": la frontal (selfie). "environment": la trasera de tablets y celulares. */
export type LadoCamara = "user" | "environment";

interface WebcamProps {
  /** Lado mayor de la captura. Nunca se agranda por encima de lo que da la cámara. */
  ladoMayor?: number;
  lado?: LadoCamara;
  onEstado?: (estado: EstadoCamara) => void;
  /** Cuántas cámaras tiene el equipo (se sabe tras el permiso). */
  onCamaras?: (cuantas: number) => void;
}

/**
 * Se piden resoluciones de mayor a menor: algunas webcams de Windows rechazan
 * `facingMode` y otras no llegan a 1080p, y sin esta escalera la cámara
 * simplemente no arranca. El primer intento exige el lado pedido (algunos
 * Android ignoran el `facingMode` "ideal" y abren siempre la frontal).
 */
const intentos = (lado: LadoCamara): MediaStreamConstraints[] => [
  { video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: { exact: lado } } },
  { video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: lado } },
  { video: { width: { ideal: 1280 }, height: { ideal: 720 } } },
  { video: true },
];

const abrirCamara = async (lado: LadoCamara): Promise<MediaStream> => {
  let ultimoError: unknown;

  for (const constraints of intentos(lado)) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      ultimoError = error;
    }
  }

  throw ultimoError instanceof Error ? ultimoError : new Error("No se pudo abrir la cámara");
};

/**
 * Vista de la cámara.
 *
 * Llena su contenedor con `object-fit: cover`, y la captura repite ese mismo
 * recorte: lo que el visitante ve dentro del marco es lo que se fotografía.
 *
 * Sin espejo en ningún lado. Espejar la vista previa se siente natural —uno se
 * encuadra como frente a un espejo— pero entonces la foto tomada aparece
 * volteada respecto a lo que se acababa de ver, y se lee como un error. Además
 * cualquier texto de la ropa saldría al revés en la imagen final.
 */
const Webcam = forwardRef<WebcamHandle, WebcamProps>(({ ladoMayor = 1600, lado = "user", onEstado, onCamaras }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onEstadoRef = useRef(onEstado);
  onEstadoRef.current = onEstado;
  const onCamarasRef = useRef(onCamaras);
  onCamarasRef.current = onCamaras;

  // Al cambiar de lado, la limpieza apaga la cámara anterior antes de abrir la
  // otra: iOS no deja tener dos abiertas a la vez.
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelado = false;
    onEstadoRef.current?.("cargando");

    abrirCamara(lado)
      .then((s) => {
        if (cancelado) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        // Con el permiso ya dado, el navegador dice cuántas cámaras hay.
        navigator.mediaDevices
          .enumerateDevices()
          .then((d) => !cancelado && onCamarasRef.current?.(d.filter((x) => x.kind === "videoinput").length))
          .catch(() => {});
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = s;
        // "Lista" cuando ya hay imagen, no cuando llegó el permiso: antes de
        // eso la captura saldría negra.
        video.addEventListener("loadeddata", () => !cancelado && onEstadoRef.current?.("lista"), { once: true });
      })
      .catch((e) => {
        console.error("No se pudo acceder a la cámara:", e);
        if (!cancelado) onEstadoRef.current?.("error");
      });

    return () => {
      cancelado = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [lado]);

  useImperativeHandle(ref, () => ({
    capture: async () => {
      const video = videoRef.current;
      if (!video || !video.videoWidth) {
        throw new Error("La cámara todavía no está lista");
      }

      const { width: cajaAncho, height: cajaAlto } = video.getBoundingClientRect();
      const proporcion = cajaAncho / cajaAlto;

      // Mismo recorte que hace `object-fit: cover` en pantalla.
      let ancho = video.videoWidth;
      let alto = video.videoHeight;
      if (ancho / alto > proporcion) {
        ancho = alto * proporcion;
      } else {
        alto = ancho / proporcion;
      }
      const x = (video.videoWidth - ancho) / 2;
      const y = (video.videoHeight - alto) / 2;

      const escala = Math.min(1, ladoMayor / Math.max(ancho, alto));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(ancho * escala);
      canvas.height = Math.round(alto * escala);

      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No se pudo preparar la captura");

      ctx.drawImage(video, x, y, ancho, alto, 0, 0, canvas.width, canvas.height);

      return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo generar la foto"))),
          "image/jpeg",
          0.94,
        );
      });
    },
  }));

  return (
    <div className="webcam">
      <video ref={videoRef} className="webcam__video" autoPlay playsInline muted />
    </div>
  );
});

Webcam.displayName = "Webcam";

export default Webcam;
