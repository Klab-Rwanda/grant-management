import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backendPort = Number(process.env.BACKEND_PORT || 3000)
const backendTarget = `http://localhost:${backendPort}`
const emailServerTarget = `http://localhost:${process.env.EMAIL_SERVER_PORT || 3001}`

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
  '/api/platform': {
    target: backendTarget,
    changeOrigin: true,
    secure: true,
  },
  '/api/startups': {
    target: backendTarget,
    changeOrigin: true,
    secure: true,
  },
  '/api/institutions': {
    target: backendTarget,
    changeOrigin: true,
    secure: true,
  },
  '/api/invitations': {
    target: backendTarget,
    changeOrigin: true,
    secure: true,
  },
  '/api/email': {
    target: emailServerTarget,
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
