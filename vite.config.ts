import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { prerenderSeoOutputs } from './scripts/seoHtmlBuilder.mjs';

function seoPrerenderPlugin() {
  return {
    name: 'trimurti-seo-prerender',
    apply: 'build',
    async closeBundle() {
      await prerenderSeoOutputs({
        rootDir: __dirname,
        distDir: path.resolve(__dirname, 'dist'),
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), seoPrerenderPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          icons: ['lucide-react'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
});
