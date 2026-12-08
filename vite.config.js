import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Salin public/assets ke dist/assets, karena model 3D dimuat lewat teks path saat runtime.
const copyGameAssets = () => ({
  name: 'copy-game-assets',
  apply: 'build',
  closeBundle() {
    cpSync(resolve('public/assets'), resolve('dist/assets'), { recursive: true });
  }
});

export default defineConfig({
  root: 'public',
  base: './',
  assetsInclude: ['**/*.glb'],
  plugins: [copyGameAssets()],
  server: {
    port: 5173,
    open: true
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true
  }
});
