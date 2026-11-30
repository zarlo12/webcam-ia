import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * En desarrollo, /foto/<id>.jpg se pide al sitio publicado: ahí Hosting lo
 * pasa a la función rancheraFoto (ver firebase.json).
 */
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/foto": {
        target: "https://ranchera-fotos.web.app",
        changeOrigin: true,
      },
    },
  },
});
