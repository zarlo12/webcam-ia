import { useCallback, useEffect, useRef, useState } from "react";
import "./Kiosko.scss";
import Fondo from "../../components/ranchera/Fondo";
import MarcoFoto from "../../components/ranchera/MarcoFoto";
import Obturador from "../../components/ranchera/Obturador";
import Sello from "../../components/ranchera/Sello";
import TarjetaQr, { type Subida } from "../../components/ranchera/TarjetaQr";
import Celebracion from "../../components/ranchera/Celebracion";
import Icono from "../../components/ranchera/Icono";
import type { EstadoCamara, WebcamHandle } from "../../components/Webcam/Webcam";
import { despertar, listo, obturador, pitido } from "../../components/ranchera/sonido";
import { subirFoto } from "../../services/rancheraService";
import useFullscreen from "../../hooks/useFullscreen";
import { CUENTA_SEGUNDOS, ESPERA_QR_MS, ESPERA_REVISION_MS } from "../../config/ranchera";

/**
 * Ranchera · Foto con marco — el kiosco.
 *
 *   cámara → cuenta 3·2·1 → revisión → QR
 *     ↑                        │         │
 *     └──── repetir ───────────┘         │
 *     └──── nueva foto (o solo, al minuto) ┘
 *
 * Una sola pantalla que se reacomoda: la foto con su marco está siempre ahí
 * —en vivo, congelada o pegada junto al QR— y alrededor cambian el titular y
 * los botones. Sin registro y sin pasos de más: tocar, posar, llevársela.
 */

type Fase = "camara" | "cuenta" | "revision" | "qr";

interface Captura {
  blob: Blob;
  url: string;
}

const TITULARES: Record<Fase, { titulo: string; sub: string }> = {
  camara: { titulo: "¡Todos al marco!", sub: "Acomódense para que se les vea la cara y toquen el botón" },
  cuenta: { titulo: "¡Miren a la cámara!", sub: "La cámara está arriba de la pantalla" },
  revision: { titulo: "¡Quedó de película!", sub: "¿Te la llevas o la repetimos?" },
  qr: { titulo: "¡Llévatela!", sub: "Escanea el código con la cámara de tu celular" },
};

const PASOS = [
  { icono: "celular", texto: "Abre la cámara de tu celular" },
  { icono: "qr", texto: "Apunta al código" },
  { icono: "guardar", texto: "Toca el enlace y guarda tu foto" },
] as const;

const Kiosko = () => {
  const webcamRef = useRef<WebcamHandle>(null);
  const [camara, setCamara] = useState<EstadoCamara>("cargando");
  const [fase, setFase] = useState<Fase>("camara");
  const [cuenta, setCuenta] = useState<number | null>(null);
  const [destello, setDestello] = useState(false);
  const [captura, setCaptura] = useState<Captura | null>(null);
  const [subida, setSubida] = useState<Subida | null>(null);
  /** Cada subida lleva un turno: si el visitante sigue de largo, su respuesta se ignora. */
  const turno = useRef(0);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  // La URL de la foto se libera cuando se reemplaza o se descarta.
  useEffect(() => () => {
    if (captura) URL.revokeObjectURL(captura.url);
  }, [captura]);

  const tomarFoto = () => {
    if (camara !== "lista" || fase !== "camara") return;
    despertar(); // el audio solo arranca dentro de un toque
    setFase("cuenta");
    setCuenta(CUENTA_SEGUNDOS);
  };

  // Cuenta regresiva: un número por segundo; en cero, la foto.
  useEffect(() => {
    if (cuenta === null) return;

    if (cuenta > 0) {
      pitido(cuenta === 1);
      const id = window.setTimeout(() => setCuenta(cuenta - 1), 1000);
      return () => window.clearTimeout(id);
    }

    let vigente = true;
    obturador();
    setDestello(true);
    webcamRef.current
      ?.capture()
      .then((blob) => {
        if (!vigente) return;
        setCaptura({ blob, url: URL.createObjectURL(blob) });
        setFase("revision");
      })
      .catch((error) => {
        console.error("No se pudo tomar la foto:", error);
        if (vigente) setFase("camara");
      })
      .finally(() => {
        if (vigente) setCuenta(null);
      });
    return () => {
      vigente = false;
    };
  }, [cuenta]);

  // El destello dura lo que su animación.
  useEffect(() => {
    if (!destello) return;
    const id = window.setTimeout(() => setDestello(false), 450);
    return () => window.clearTimeout(id);
  }, [destello]);

  const repetir = useCallback(() => {
    setCaptura(null);
    setFase("camara");
  }, []);

  const subir = useCallback(async (blob: Blob) => {
    const mio = ++turno.current;
    setSubida({ estado: "subiendo" });
    const respuesta = await subirFoto(blob);
    if (mio !== turno.current) return;

    if (respuesta.success && respuesta.id) {
      setSubida({ estado: "lista", id: respuesta.id });
      listo();
    } else {
      setSubida({ estado: "error", mensaje: respuesta.error || "Inténtalo de nuevo." });
    }
  }, []);

  const llevarmela = () => {
    if (!captura) return;
    setFase("qr");
    void subir(captura.blob);
  };

  const nuevaFoto = useCallback(() => {
    turno.current++;
    setSubida(null);
    setCaptura(null);
    setFase("camara");
  }, []);

  // Si nadie decide en la revisión, se descarta: el kiosco no se queda trabado.
  useEffect(() => {
    if (fase !== "revision") return;
    const id = window.setTimeout(repetir, ESPERA_REVISION_MS);
    return () => window.clearTimeout(id);
  }, [fase, repetir]);

  // El QR queda un minuto y la pantalla vuelve sola a la cámara.
  const esperandoQr = fase === "qr" && subida !== null && subida.estado !== "subiendo";
  useEffect(() => {
    if (!esperandoQr) return;
    const id = window.setTimeout(nuevaFoto, ESPERA_QR_MS);
    return () => window.clearTimeout(id);
  }, [esperandoQr, nuevaFoto]);

  const { titulo, sub } = TITULARES[fase];

  return (
    <div className={`rk rk--${fase}`}>
      <Fondo />

      {/* Las keys llevan prefijo: dos hermanos con la misma key confunden a React y dejan el titular viejo pegado. */}
      <header className="rk__cabeza" key={`cabeza-${fase}`}>
        {fase === "camara" && (
          <p className="rk__kicker">
            <Icono nombre="estrella" />
            Foto Ranchera
            <Icono nombre="estrella" />
          </p>
        )}
        {fase === "cuenta" && <Icono nombre="flechaArriba" className="rk__flecha" />}
        <h1 className="rk__titulo">{titulo}</h1>
        <p className="rk__sub">{sub}</p>
      </header>

      <main className="rk__escenario">
        <MarcoFoto
          webcamRef={webcamRef}
          camara={camara}
          onCamara={setCamara}
          captura={captura?.url}
          cuenta={cuenta}
          className="rk__foto"
        />
      </main>

      <section className="rk__acciones" key={`acciones-${fase === "cuenta" ? "camara" : fase}`}>
        {(fase === "camara" || fase === "cuenta") && (
          <Obturador camara={camara} contando={fase === "cuenta"} onDisparar={tomarFoto} />
        )}

        {fase === "revision" && (
          <div className="rk__botones">
            <Sello variante="crema" icono="repetir" onClick={repetir}>
              Repetir
            </Sello>
            <Sello icono="check" onClick={llevarmela}>
              ¡Me la llevo!
            </Sello>
          </div>
        )}

        {fase === "qr" && subida && (
          <div className="rk__entrega">
            <TarjetaQr subida={subida} onReintentar={() => captura && void subir(captura.blob)} />
            <ol className="rk__pasos">
              {PASOS.map((p, i) => (
                <li key={p.texto} style={{ animationDelay: `${0.35 + i * 0.12}s` }}>
                  <span className="rk__paso-num">{i + 1}</span>
                  <Icono nombre={p.icono} className="rk__paso-icono" />
                  {p.texto}
                </li>
              ))}
            </ol>
            <Sello
              variante="crema"
              icono="camara"
              onClick={nuevaFoto}
              className="rk__nueva"
              key={esperandoQr ? "contando" : "quieto"}
              cuentaAtrasMs={esperandoQr ? ESPERA_QR_MS : undefined}
            >
              Nueva foto
            </Sello>
          </div>
        )}
      </section>

      {destello && <span className="rk__destello" aria-hidden="true" />}
      {subida?.estado === "lista" && <Celebracion key={subida.id} />}

      {/* Herramienta del operador, no del visitante: discreta en la esquina. */}
      <button
        type="button"
        className="rk__pantalla"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
      >
        <Icono nombre="pantallaCompleta" />
      </button>
    </div>
  );
};

export default Kiosko;
