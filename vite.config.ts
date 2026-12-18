import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 使用相对路径，配合 HashRouter 可部署到任意 GitHub Pages 路径
// （用户站点 username.github.io 或项目站点 username.github.io/repo 均适用）
export default defineConfig({
  base: './',
  plugins: [react()],
})
