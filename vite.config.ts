import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        admin: 'admin.html',
        tienda: 'tienda.html',
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-fieros-icon.png', 'logo-fieros-header.png'],
      manifest: {
        name: 'Automotriz FIEROS — Agendamiento e Inventario',
        short_name: 'FIEROS',
        description: 'Gestión de citas, cupos de bahías e inventario para Automotriz Fieros.',
        theme_color: '#dc2626',
        background_color: '#f4f6f9',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        icons: [
          {
            src: '/logo-fieros-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
