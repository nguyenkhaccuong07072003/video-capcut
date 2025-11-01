import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  base: './',
  plugins: [vue()],
  css: {
    postcss: path.resolve(__dirname, 'postcss.config.js') // ← bắt buộc phải trỏ rõ nếu không Tailwind sẽ bị bỏ qua
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src/renderer/src')
    }
  }
})
