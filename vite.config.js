import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import { cpSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

// 微信开发者工具打开的是编译产物目录，云函数要跟着进 dist 才能上传。
// manifest.json 的 mp-weixin.cloudfunctionRoot 指向下面复制出来的位置。
const cloudFunctions = () => ({
  name: 'tfs-cloud-functions',
  closeBundle() {
    if (process.env.UNI_PLATFORM !== 'mp-weixin') return
    const out = process.env.UNI_OUTPUT_DIR
    const from = root + 'cloudfunctions'
    if (!out || !existsSync(from)) return
    cpSync(from, out.replace(/[\\/]$/, '') + '/cloudfunctions', { recursive: true })
  }
})

export default defineConfig({ plugins: [uni(), cloudFunctions()] })
