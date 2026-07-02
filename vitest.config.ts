import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    // 使用 jsdom 模拟浏览器环境（React 组件渲染需要 DOM API）
    environment: 'jsdom',
    // 全局引入 describe/it/expect，无需在每个测试文件手动 import
    globals: true,
    // 测试启动前加载的 setup 文件（mock window.api 等）
    setupFiles: './src/renderer/src/test-setup.ts',
    // 测试文件匹配规则
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src/renderer/src'),
    },
  },
})
