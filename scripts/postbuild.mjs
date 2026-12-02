import { build } from 'esbuild'
import { copyFile, mkdir } from 'node:fs/promises'

await mkdir('dist', { recursive: true })

const common = {
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2019'],
  legalComments: 'none',
  loader: { '.css': 'text' },
}

await build({
  ...common,
  entryPoints: ['src/vanilla.ts'],
  outfile: 'dist/skeleton-load.auto.js',
  banner: { js: '/*! skeleton-load v0.1.0 | MIT | https://www.npmjs.com/package/skeleton-load */' },
})

await build({
  ...common,
  entryPoints: ['src/record.ts'],
  outfile: 'dist/skeleton-load.record.js',
})

await build({
  entryPoints: ['src/cli/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  outfile: 'dist/cli.js',
  legalComments: 'none',
})

await copyFile('src/styles/skeleton.css', 'dist/skeleton-load.css')

console.log('postbuild: dist/skeleton-load.auto.js, dist/skeleton-load.record.js, dist/cli.js, dist/skeleton-load.css')
