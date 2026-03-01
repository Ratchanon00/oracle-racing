import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  base: '/oracle-racing/',
  plugins: [react()],
  server: {
    port: 5174,
  }
})
