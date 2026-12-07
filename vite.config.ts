/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { acaContent } from './scripts/vite-plugin-aca-content.ts'
import { resolveContentMode, resolveRepository } from './scripts/lib/build-env.ts'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const contentMode = resolveContentMode(process.env.ACA_CONTENT_MODE, command)
  const base = normalizeBase(process.env.ACA_BASE_PATH)

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      acaContent({ mode: contentMode }),
      {
        // Preview builds contain unreviewed drafts: keep them out of search engines.
        name: 'aca-preview-noindex',
        transformIndexHtml: (html) =>
          contentMode === 'preview' ? html.replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>') : html,
      },
    ],
    define: {
      __ACA_CONTENT_MODE__: JSON.stringify(contentMode),
      __ACA_BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __ACA_COMMIT__: JSON.stringify((process.env.ACA_COMMIT || process.env.GITHUB_SHA || 'local').slice(0, 7)),
      __ACA_REPOSITORY__: JSON.stringify(resolveRepository(process.env.ACA_REPOSITORY)),
    },
    build: {
      target: 'es2022',
      sourcemap: true,
      chunkSizeWarningLimit: 1200,
    },
    test: {
      environment: 'jsdom',
      include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/node/**/*.test.ts'],
      setupFiles: ['tests/unit/setup.ts'],
    },
  }
})

function normalizeBase(value: string | undefined): string {
  if (!value || value === '/') return '/'
  const withLeading = value.startsWith('/') ? value : `/${value}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}
