import { useEffect, useState } from "react";
import "./Descarga.scss";
import logo from "../../assets/ranchera/logo.webp";
import Sello from "../../components/ranchera/Sello";
import Icono from "../../components/ranchera/Icono";
import { archivoFoto } from "../../config/ranchera";
import { POLITICA_URL, RESPONSABLE } from "../../config/habeasData";

type Estado =
  | { tipo: "cargando" }
  | { tipo: "lista"; url: string; archivo: File }
  | { tipo: "no-existe" }
  | { tipo: "error" };

/**
 * Página del celular: lo que abre el QR.
 *
 * La foto se pide una sola vez al mismo dominio (/foto/<id>.jpg, que Hosting
 * pasa a rancheraFoto) y con ese mismo archivo se muestra y se guarda. Al
 * estar ya en memoria, el botón puede abrir el menú de compartir del celular
 * en el acto —iOS no lo permite si antes hay que esperar una descarga—, y ahí
 * está "Guardar imagen", que la deja en Fotos. Donde no hay menú de
 * compartir (computador), se descarga como archivo.
 */
/** `id` es null si la dirección no trae un id válido: ni se consulta al servidor. */
const Descarga = ({ id }: { id: string | null }) => {
  const [estado, setEstado] = useState<Estado>(id ? { tipo: "cargando" } : { tipo: "no-existe" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!id) return;
    let vigente = true;
    let url: string | null = null;
    setEstado({ tipo: "cargando" });

    fetch(archivoFoto(id))
      .then(async (respuesta) => {
        if (respuesta.status === 404) {
          if (vigente) setEstado({ tipo: "no-existe" });
          return;
        }
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const blob = await respuesta.blob();
        if (!vigente) return;
        url = URL.createObjectURL(blob);
        setEstado({ tipo: "lista", url, archivo: new File([blob], `ranchera-${id}.jpg`, { type: "image/jpeg" }) });
      })
      .catch((error) => {
        console.error("No se pudo cargar la foto:", error);
        if (vigente) setEstado({ tipo: "error" });
      });

    return () => {
      vigente = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, intento]);

  const puedeCompartir =
    estado.tipo === "lista" && typeof navigator.canShare === "function" && navigator.canShare({ files: [estado.archivo] });

  const guardar = async () => {
    if (estado.tipo !== "lista") return;

    if (puedeCompartir) {
      try {
        await navigator.share({ files: [estado.archivo] });
        return;
      } catch (error) {
        // Cerrar el menú no es un error; cualquier otro fallo cae a la descarga.
        if ((error as DOMException).name === "AbortError") return;
      }
    }

    const enlace = document.createElement("a");
    enlace.href = estado.url;
    enlace.download = estado.archivo.name;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  };

  return (
    <div className="rd">
      <header className="rd__cabeza">
        <img src={logo} alt="Ranchera" className="rd__logo" />
      </header>

      <main className="rd__cuerpo">
        {(estado.tipo === "cargando" || estado.tipo === "lista") && (
          <>
            <h1 className="rd__titulo">¡Aquí está tu foto!</h1>
            <div className="rd__foto">
              {estado.tipo === "lista" ? (
                <img src={estado.url} alt="Tu foto con el marco de Ranchera" />
              ) : (
                <div className="rd__esqueleto" aria-label="Cargando tu foto" />
              )}
            </div>
            <Sello icono="guardar" onClick={guardar} disabled={estado.tipo !== "lista"} className="rd__guardar">
              Guardar foto
            </Sello>
            <p className="rd__ayuda">
              {puedeCompartir
                ? "Se abrirá el menú de tu celular: elige «Guardar imagen»."
                : "Si no se descarga, mantén presionada la foto y elige «Guardar imagen»."}
            </p>
          </>
        )}

        {estado.tipo === "no-existe" && (
          <div className="rd__aviso">
            <Icono nombre="herradura" className="rd__aviso-icono" />
            <h1 className="rd__titulo">No encontramos esta foto</h1>
            <p>Revisa que hayas escaneado el código completo, o vuelve a escanearlo en el kiosco.</p>
          </div>
        )}

        {estado.tipo === "error" && (
          <div className="rd__aviso">
            <Icono nombre="herradura" className="rd__aviso-icono" />
            <h1 className="rd__titulo">No pudimos cargar tu foto</h1>
            <p>Puede ser la señal. Inténtalo otra vez en un momento.</p>
            <Sello icono="repetir" onClick={() => setIntento((n) => n + 1)}>
              Reintentar
            </Sello>
          </div>
        )}
      </main>

      <footer className="rd__pie">
        <a href="https://ranchera.com.co" target="_blank" rel="noopener noreferrer">
          ranchera.com.co
        </a>
        <p className="rd__datos">
          Tu foto se trata según la{" "}
          <a href={POLITICA_URL} target="_blank" rel="noopener noreferrer">
            Política de Tratamiento de Datos Personales
          </a>{" "}
          de {RESPONSABLE.nombre} ¿Quieres que la borremos? Escribe a{" "}
          <a href={`mailto:${RESPONSABLE.correo}`}>{RESPONSABLE.correo}</a>
        </p>
      </footer>
    </div>
  );
};

export default Descarga;
