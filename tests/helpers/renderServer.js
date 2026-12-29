import { createServer } from 'vite'

export function createRenderServer({ envDir } = {}) {
  return createServer({
    envDir,
    // Different HMR settings invalidate Vite's shared optimizer cache. Keep
    // SSR tests off the dev server's files and skip scanning browser entries.
    cacheDir: 'node_modules/.vite-render-tests',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
}
