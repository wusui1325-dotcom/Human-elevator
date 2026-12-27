import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-v4-[hash].js',
        chunkFileNames: 'assets/[name]-v4-[hash].js',
        assetFileNames: 'assets/[name]-v4-[hash][extname]',
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
