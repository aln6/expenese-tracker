import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Files from public/ that the app needs offline
const OFFLINE_PUBLIC_FILES = [
  'manifest.json',
  'icons/favicon.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'models/thankan-chettan.glb',
];

/** Writes sw.js with the list of built files and a version that changes whenever one of them does. */
function offlineWorker() {
  return {
    name: 'offline-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const built = Object.keys(bundle).filter((name) => !name.endsWith('.html'));
      hash.update(built.join());
      hash.update(fs.readFileSync(path.resolve(__dirname, 'index.html')));
      for (const file of OFFLINE_PUBLIC_FILES) {
        hash.update(fs.readFileSync(path.resolve(__dirname, 'public', file)));
      }
      const files = ['/', ...built.map((f) => `/${f}`), ...OFFLINE_PUBLIC_FILES.map((f) => `/${f}`)];
      const source = fs
        .readFileSync(path.resolve(__dirname, 'src/sw.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  plugins: [react(), offlineWorker()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'lucide-react'],
    exclude: ['three'],
  },
});
