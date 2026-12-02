import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    vanilla: 'src/vanilla.ts',
    record: 'src/record.ts',
    'react/index': 'src/react/index.tsx',
    'vue/index': 'src/vue/index.ts',
    'next/index': 'src/next/index.ts',
    'plugins/vite': 'src/plugins/vite.ts',
    'plugins/webpack': 'src/plugins/webpack.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  target: 'es2020',
  splitting: false,
  treeshake: true,
  loader: { '.css': 'text' },
  external: ['react', 'react-dom', 'vue'],
})
