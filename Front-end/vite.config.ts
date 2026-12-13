import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

// Sous Vitest, Papicons doit être transformé par Vite (son export
// `./components/Papicons` est écrit sans extension `.js`, incompatible avec
// Node ESM). Ses sourcemaps pointent hors paquet : on masque ces warnings,
// propres au paquet, pour garder une sortie de test lisible.
const isTest = Boolean(process.env.VITEST)

// https://vite.dev/config/
export default defineConfig({
  logLevel: isTest ? 'error' : 'info',
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    // Même origine en dev : le navigateur envoie le cookie httpOnly
    // (SameSite=Lax) sans passer par CORS. Vite relaie /api vers Django.
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    server: { deps: { inline: ['@getpapillon/papicons'] } },
  },
})
