// eslint-disable-next-line @typescript-eslint/no-require-imports
const { defineConfig } = require('vite') as typeof import('vite');

module.exports = defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: false,
    target: 'es2020',
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three/examples/jsm')) {
            return 'three-postfx';
          }
          if (id.includes('node_modules/three')) {
            return 'three-core';
          }
          return null;
        }
      }
    }
  },
  server: {
    port: 8080,
    host: true
  }
});
