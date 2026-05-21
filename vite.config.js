import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'public',
      filename: 'sw.js',
      injectManifest: {
        injectionPoint: undefined,
      },
      manifest: false,
      registerType: 'autoUpdate',
      devOptions: { enabled: false },
    }),
  ],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 100000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        manualChunks: undefined,
        entryFileNames: 'app.[hash].js',
        chunkFileNames: 'app.[hash].js',
        assetFileNames: 'assets/[name].[hash][extname]',
      },
    },
  },
})
