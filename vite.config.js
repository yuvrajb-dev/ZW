import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // 'esnext' shipped dependency syntax untranspiled (Lenis class fields =
    // ES2022), making the oldest-supported browser an accident of whatever
    // the deps use. safari14 pins the floor to iPadOS/iOS 14 era WebKit so a
    // dependency bump can't silently turn old iPads into a blank page.
    target: ['es2020', 'safari14'],
    rollupOptions: {
      output: {
        // Vite 8 transforms with Oxc (not esbuild), so the old
        // `esbuild.drop` option was ignored. Strip console/debugger
        // in the Oxc minifier instead; mangle/codegen mirror the
        // defaults of Vite's `build.minify: 'oxc'`.
        minify: {
          compress: {
            dropConsole: true,
            dropDebugger: true,
          },
          mangle: true,
          codegen: true,
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
