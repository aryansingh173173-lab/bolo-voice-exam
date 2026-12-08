import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`          -> normal static build in dist/ (GitHub Pages, Firebase, Netlify…)
// `npm run build:single`   -> one self-contained HTML file in dist-single/ (open straight from disk)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
}))
