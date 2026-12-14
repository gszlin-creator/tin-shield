import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/tin-shield/',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: { host: '127.0.0.1', port: 5174 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
