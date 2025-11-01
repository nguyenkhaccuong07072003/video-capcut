import { defineConfig, bytecodePlugin } from 'electron-vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'url'
import path from 'path'
import fs from 'fs-extra'
import { version } from './package.json'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  main: {
    plugins: [bytecodePlugin()],
    build: {
      outDir: 'dist-electron/main',
      rollupOptions: {
        external: ['ffmpeg', 'ffmpeg-static', 'ffprobe-static', 'fluent-ffmpeg']
      }
    }
  },
  preload: {
    plugins: [bytecodePlugin()],
    build: {
      outDir: 'dist-electron/preload',
      rollupOptions: {
        external: ['electron']
      }
    }
  },
  renderer: {
    root: '.',
    build: {
      outDir: 'dist',
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, 'index.html')
        }
      },
      assetsInlineLimit: 0
    },
    plugins: [
      vue(),
      {
        name: 'copy-public-folder',
        closeBundle() {
          fs.copySync(path.join(__dirname, 'public'), path.join(__dirname, 'dist', 'public'))
        }
      }
    ],
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(version)
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('src', import.meta.url))
      }
    }
  }
})
