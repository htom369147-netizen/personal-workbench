import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // 代码里可以用 @ 指向 src 目录，例如 import xxx from '@/api/health'
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5173,
    proxy: {
      // 前端请求 /api/xxx 会被自动转发到后端 http://localhost:3000/api/xxx
      // 这样开发期不需要关心跨域问题
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});
