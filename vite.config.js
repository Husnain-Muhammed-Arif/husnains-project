import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { small } from './scripts/small_models.mjs'

// The app gets the small copies of the model files, also while we work on it, so that we test what goes online.
// The exact files in public/models never change.
function smallModels() {
  let out
  const made = new Map()
  return {
    name: 'small-models',
    configResolved(config) {
      out = join(config.root, config.build.outDir, 'models')
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = decodeURIComponent(request.url.split('?')[0])
        if (!/^\/models\/[\w-]+\/[\w-]+\.glb$/.test(path)) return next()
        const file = join(server.config.publicDir, path)
        const changed = statSync(file, { throwIfNoEntry: false })?.mtimeMs
        if (!changed) return next()
        if (made.get(file)?.changed !== changed) made.set(file, { changed, data: small(readFileSync(file)) })
        response.setHeader('Content-Type', 'model/gltf-binary')
        response.setHeader('Cache-Control', 'no-cache')
        response.end(made.get(file).data)
      })
    },
    closeBundle() {
      const files = readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.glb'))
      let before = 0, after = 0
      for (const file of files) {
        const exact = readFileSync(join(out, file))
        const data = small(exact)
        writeFileSync(join(out, file), data)
        before += exact.length
        after += data.length
      }
      const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`
      console.log(`${files.length} model files: ${mb(before)} made ${mb(after)}`)
    },
  }
}

export default defineConfig({
  plugins: [react(), smallModels()],
})
