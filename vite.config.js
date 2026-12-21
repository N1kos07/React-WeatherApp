import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handleApi } from './server/api.js'

export default defineConfig(({ mode, isSsrBuild }) => {
  const { OPENWEATHER_API_KEY } = loadEnv(mode, process.cwd(), 'OPENWEATHER_')
  function installApi(server) {
    server.middlewares.use('/api', async (req, res) => {
      const url = new URL('/api' + req.url, 'http://localhost')
      let body
      if (req.method === 'POST') {
        body = ''
        for await (const chunk of req) body += chunk
      }
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(await handleApi(url, OPENWEATHER_API_KEY, body)))
    })
  }
  return {
    plugins: [react(), {
      name: 'local-weather-api',
      configureServer: installApi,
      configurePreviewServer: installApi,
    }],
    ssr: { noExternal: ['suncalc'] },
    build: isSsrBuild ? {
      copyPublicDir: false,
      rollupOptions: { output: { entryFileNames: 'index.js' } },
    } : { outDir: 'dist/client', assetsInlineLimit: 0 },
  }
})
