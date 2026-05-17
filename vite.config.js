import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/nvidia-flux': {
        target: 'https://ai.api.nvidia.com',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/nvidia-flux/, ''),
      },
      '/hf-inference': {
        target: 'https://api-inference.huggingface.co',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/hf-inference/, ''),
      },
    },
  },
})
