import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './', // Crucial for Electron to load assets via file://
  css: {
    postcss: './postcss.config.js',
  },
  build: {
    outDir: 'dist',
  },
  server: {
    port: 5173,
  }
})