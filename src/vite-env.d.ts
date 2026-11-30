/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base de las Cloud Functions (por defecto, las de producción). */
  readonly VITE_RANCHERA_FUNCTIONS_URL?: string;
  /** Dominio al que apunta el QR (por defecto, el del propio sitio). */
  readonly VITE_RANCHERA_URL_PUBLICA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
