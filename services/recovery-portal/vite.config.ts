import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    allowedHosts: true,
    strictPort: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@fluentui/react-icons/')) return 'fluent-icons';
          if (id.includes('/node_modules/@fluentui/')) return 'fluent-components';
          if (id.includes('/node_modules/@griffel/')) return 'fluent-styles';
          if (
            id.includes('/node_modules/react-dom/')
            || id.includes('/node_modules/react/')
            || id.includes('/node_modules/scheduler/')
          ) return 'react-vendor';
          if (id.includes('/node_modules/react-router')) return 'router';
          if (id.includes('/node_modules/motion/')) return 'motion';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: true,
  },
});
