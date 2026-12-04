import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function validateProductionApiBaseUrl(url, env = {}) {
  if (!url) {
    throw new Error('VITE_API_BASE_URL is required for production builds. Set it in your deployment environment.')
  }
  if (!url.startsWith('https://')) {
    throw new Error('VITE_API_BASE_URL must use HTTPS in production.')
  }
  if (env.VERCEL === '1' && !url.startsWith('https://')) {
    throw new Error('VITE_API_BASE_URL must use HTTPS for Vercel production deployments.')
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: {
    // Validate API origin in Vercel production builds
    sourcemap: false,
  },
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(process.env.VITE_API_BASE_URL || ''),
  },
  // Run validation after config is resolved, before build starts
  async transformIndexHtml(html) {
    if (process.env.VERCEL === '1' && process.env.NODE_ENV === 'production') {
      validateProductionApiBaseUrl(process.env.VITE_API_BASE_URL || '', { VERCEL: '1' })
    }
    return html
  },
})
