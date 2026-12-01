import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backendTarget = 'https://grant-management-bn.onrender.com'

const apiProxy = {
  '/api/auth': {
    target: backendTarget,
    changeOrigin: true,
    secure: true,
  },
  '/api/platform/auth': {
    target: backendTarget,
    changeOrigin: true,
    secure: true,
  },
  '/api': {
    target: 'http://localhost:3001',
    changeOrigin: true,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    extensions: ['.mjs', '.mts', '.ts', '.tsx', '.js', '.jsx', '.json'],
  },
  server: {
    proxy: apiProxy,
  },
  preview: {
    proxy: apiProxy,
  },
})
