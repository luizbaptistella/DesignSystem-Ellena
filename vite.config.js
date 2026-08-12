import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import path from 'path'
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Plugin Vite que copia artefatos estáticos para `dist/` após o build.
 * Mantém o contrato do `package.json` `exports` honesto:
 *   - dist/tokens.css        (CSS puro, sem build, consumível em <link>)
 *   - dist/components-index.json (índice leve para RAG/tooling)
 */
function copyStaticAssets() {
  return {
    name: 'copy-static-assets',
    closeBundle() {
      if (!existsSync('dist')) mkdirSync('dist', { recursive: true })

      // tokens.css — só as custom properties, sem diretivas de build
      const themes = ['onebox', 'fintech', 'ecommerce']
      for (const theme of themes) {
        const src = `src/themes/theme-${theme}.css`
        if (existsSync(src)) {
          copyFileSync(src, `dist/theme-${theme}.css`)
        }
      }
      // Alias canônico: tokens.css = theme-onebox.css
      copyFileSync('src/themes/theme-onebox.css', 'dist/tokens.css')

      // components-index.json — gerado pelo generate:manifest, mas fallback
      const indexPath = 'dist/components-index.json'
      if (!existsSync(indexPath)) {
        const manifestPath = 'dist/manifest.json'
        if (existsSync(manifestPath)) {
          const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
          const index = {
            version: manifest.version,
            generatedAt: new Date().toISOString(),
            components: manifest.components.map((c) => ({
              name: c.name,
              category: c.category,
              tags: c.tags || [],
              doc: c.doc || null,
              manifest: `manifest.json#/components/${c.name}`,
            })),
          }
          writeFileSync(indexPath, JSON.stringify(index, null, 2))
        }
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    dts({
      insertTypesEntry: true,
      include: ['src/**/*.ts', 'src/**/*.tsx', 'src/**/*.js', 'src/**/*.jsx'],
      exclude: ['**/*.stories.ts', '**/*.stories.tsx', '**/*.stories.js', '**/*.stories.jsx', '**/*.test.*'],
      outDir: 'dist',
      rollupConfig: {
        output: {
          preserveEntrySignatures: 'exports'
        }
      }
    }),
    copyStaticAssets(),
  ],
  base: '/DS-OneBox/',
  server: {
    headers: {
      "Content-Security-Policy": "script-src * 'unsafe-inline' 'unsafe-eval' data: blob:;"
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'DSOneBox',
      // ES = tree-shakeable, produção
      // UMD = legacy Node/AMD
      // IIFE = ferramentas no-build (Claude Design, Figma plugin via <script>)
      formats: ['es', 'umd', 'iife'],
      fileName: (format) => {
        if (format === 'iife') return 'ds-onebox.iife.js'
        return `index.${format}.js`
      },
    },
    rollupOptions: {
      // Apenas React como peer. Tudo o mais (Radix, lucide, recharts, cva,
      // cmdk, react-hook-form, zod) é embutido — necessário para o formato
      // IIFE rodar em ambiente no-build.
      // Custo: bundle IIFE ~1.5-2.5 MB minificado. Use ES para produção.
      external: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
      ],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          'react-dom/client': 'ReactDOM',
          'react/jsx-runtime': 'jsxRuntime',
          'react/jsx-dev-runtime': 'jsxDevRuntime',
        },
      },
    },
  },
})
