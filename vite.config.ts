import { localApi } from './dev/local-api.ts'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  plugins: [vue(), tailwindcss(), localApi()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    fs: {
      deny: [
        '.env*',
        '.dev.vars*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/dev/.data/**',
      ],
    },
  },
})
