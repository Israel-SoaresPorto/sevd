import { defineConfig } from 'vitest/config'
import { devtools } from '@tanstack/devtools-vite'
import devServer from '@hono/vite-dev-server'

import { tanstackRouter } from '@tanstack/router-plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    tailwindcss(),
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    viteReact(),
    devServer({
      entry: '../api/src/index.ts',
      exclude: [/^(?!\/api\/).*/],
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})

export default config
