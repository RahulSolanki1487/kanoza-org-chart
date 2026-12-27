import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The demo uses the built packages, so run the root build first.
export default defineConfig({
  plugins: [react()],
});
