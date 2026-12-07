import { resolve } from 'node:path'
import type { Plugin, ViteDevServer } from 'vite'
import type { ContentMode } from '../src/schema/bundle.ts'
import { bundleForMode, contentPaths, loadContent } from './lib/content.ts'

const VIRTUAL_ID = 'virtual:aca-content'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

/**
 * Exposes validated site content as `virtual:aca-content`.
 *
 * Content is read and schema-checked at build time and filtered by content mode, so a
 * production (`published`) bundle never contains draft or review text. Schema errors fail
 * the build; the full rule set runs in `npm run validate`.
 */
export function acaContent(options: { mode: ContentMode }): Plugin {
  let root = process.cwd()
  let server: ViteDevServer | undefined

  return {
    name: 'aca-content',
    configResolved(config) {
      root = config.root
    },
    configureServer(devServer) {
      server = devServer
      const paths = contentPaths(root)
      const watched = [paths.entries, paths.glossary, paths.models, paths.taxonomy, paths.contributors, paths.animations]
      devServer.watcher.add(watched)
      const onChange = (file: string) => {
        const abs = resolve(file)
        if (!watched.some((w) => abs.startsWith(w))) return
        const mod = devServer.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) devServer.moduleGraph.invalidateModule(mod)
        devServer.ws.send({ type: 'full-reload' })
      }
      devServer.watcher.on('change', onChange)
      devServer.watcher.on('add', onChange)
      devServer.watcher.on('unlink', onChange)
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      const content = loadContent(root)
      for (const file of content.files) this.addWatchFile(file)
      if (content.problems.length > 0) {
        const report = content.problems.map((p) => `  • ${p.file}: ${p.message}`).join('\n')
        const message = `Invalid content files:\n${report}\nRun "npm run validate" for details.`
        if (server) this.warn(message)
        else this.error(message)
      }
      const bundle = bundleForMode(content, options.mode)
      if (!server) {
        this.emitFile({
          type: 'asset',
          fileName: 'aca-manifest.json',
          source: JSON.stringify(
            {
              mode: bundle.mode,
              entries: bundle.entries.map((e) => ({ id: e.id, slug: e.slug, name: e.name, description: e.description })),
              glossary: bundle.glossary.length,
            },
            null,
            2,
          ),
        })
      }
      return `export default ${JSON.stringify(bundle)}`
    },
  }
}
