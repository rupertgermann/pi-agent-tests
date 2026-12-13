import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  root: fileURLToPath(new URL('../', import.meta.url)),
  base: './',
  publicDir: false,
  cacheDir: fileURLToPath(new URL('./node_modules/.vite', import.meta.url)),
  server: { port: 5188, strictPort: true },
  preview: { port: 5188, strictPort: true },
  build: {
    outDir: 'breakout/dist', emptyOutDir: true,
    rollupOptions: { input: fileURLToPath(new URL('../breakout--pi--gpt-6.1-sol.html', import.meta.url)) }
  }
});
