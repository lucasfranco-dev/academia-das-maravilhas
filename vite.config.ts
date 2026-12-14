import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/academia-das-maravilhas/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'], // fontes também offline
        importScripts: ['compartilhar.js'], // recebe arquivos do Compartilhar (Android)
        runtimeCaching: [
          {
            // GIFs dos exercícios: guardados no aparelho na primeira vez que carregam.
            // ponytail: respostas opacas (CDN sem CORS) contam mais na cota; ok para ~100 exercícios.
            urlPattern: ({ url }) => url.hostname === 'static.exercisedb.dev',
            handler: 'CacheFirst',
            options: {
              cacheName: 'gifs',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 400 },
            },
          },
        ],
      },
      manifest: {
        name: 'Academia das Maravilhas',
        short_name: 'Academia',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#1d2321',
        theme_color: '#eef0ee',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // aparece no Compartilhar do Android: WhatsApp > arquivo > Compartilhar > Academia
        share_target: {
          action: '/academia-das-maravilhas/compartilhar',
          method: 'POST',
          enctype: 'multipart/form-data',
          params: { files: [{ name: 'arquivo', accept: ['application/json', 'text/plain', 'application/octet-stream', '.json'] }] },
        },
      },
    }),
  ],
})
