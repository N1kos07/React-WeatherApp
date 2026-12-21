import { handleApi } from './api.js'

// Pack the build into a single Worker. Serve each image or font only on request.
const files = import.meta.glob('../dist/client/**/*.{js,html,svg,css}', { query: '?raw', eager: true, import: 'default' })
const binary = import.meta.glob('../dist/client/**/*.{webp,woff2}', {
  query: '?url&inline', eager: true, import: 'default',
})
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' }

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      const body = request.method === 'POST' ? await request.text() : undefined
      const result = await handleApi(url, env.OPENWEATHER_API_KEY, body)
      return Response.json(result, {
        headers: { 'Cache-Control': result.data && body === undefined ? 'private, max-age=300' : 'no-store' },
      })
    }
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    const asset = binary['../dist/client' + path]
    if (asset) {
      const bytes = Uint8Array.from(atob(asset.split(',')[1]), ch => ch.charCodeAt(0))
      return new Response(bytes, { headers: {
        'Content-Type': path.endsWith('.webp') ? 'image/webp' : 'font/woff2',
        'Cache-Control': 'public, max-age=86400',
      } })
    }
    const file = files['../dist/client' + path]
    if (!file) return new Response('Not found', { status: 404 })
    const type = types[path.split('.').pop()]
    return new Response(file, { headers: { 'Content-Type': type + '; charset=utf-8' } })
  },
}
