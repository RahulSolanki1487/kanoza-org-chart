import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Copies the theme into dist without importing it from the JS entry. */
const themeCss: Plugin = {
  name: 'kanoza-theme-css',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'styles.css',
      source: readFileSync(new URL('./src/styles/orgchart.css', import.meta.url), 'utf8'),
    });
  },
};

export default defineConfig({
  plugins: [themeCss],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index' },
    // Dependencies stay imports, so that apps share and deduplicate them. The export libraries are
    // imported dynamically, on the first export only.
    rollupOptions: { external: [/^d3-/, 'html-to-image', 'jspdf'] },
  },
});
