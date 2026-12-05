import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const socketProxy = {
  '/socket.io': {
    target: 'http://127.0.0.1:4000',
    ws: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy: socketProxy },
  preview: { proxy: socketProxy },
});
