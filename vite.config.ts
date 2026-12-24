import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Serves the shared score format at the address its own `$id` promises. */
const publishSchema = (): Plugin => ({
  name: 'publish-score-schema',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'schema/score.schema.json', source: readFileSync('shared/score.schema.json', 'utf8') });
  },
});

export default defineConfig({
  base: '/my-guitar-learning-curve/',
  plugins: [react(), tailwindcss(), publishSchema()],
  build: { target: 'es2022' },
});
