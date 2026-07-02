/// <reference types="vitest" />

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react()
  ],
  build: {
    // Explicitly set a baseline instead of using Vite's
    // 'baseline-widely-available' since Ionic requires an out of date
    // version of Vite.
    //
    // Bump twice-annually or as needed with data from:
    // https://web-platform-dx.github.io/supported-browsers/
    //
    // Use git-blame to see when it was last updated.
    target: [
      'chrome120',
      'safari17.2',
      'ios17.2',
      'firefox121'
    ],
    minify: 'terser',
    terserOptions: {
      mangle: {
        // Keep class names intact because FloorPlan at least uses them to
        // generate CSS class names, and many logging methods use them as well
        keep_classnames: true
      }
    },
  },
  worker: {
    format: 'es'
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
  }
})
