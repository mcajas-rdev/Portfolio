import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Runtime shared by the initial (Classic Mode) entry and the lazy 3D chunk.
 * It must be assigned explicitly: Rollup otherwise pulls a manual chunk's unassigned dependencies
 * into that chunk, so `zustand` and Vite's preload helper ended up inside `r3f-vendor` and the
 * entry statically imported (and modulepreloaded) `r3f-vendor` → `three-core`.
 */
const SHARED_RUNTIME = new Set(['react', 'react-dom', 'scheduler', 'zustand', 'use-sync-external-store']);
const MOTION_PACKAGES = new Set(['motion', 'framer-motion', 'motion-dom', 'motion-utils']);
const VITE_PRELOAD_HELPER = 'vite/preload-helper';

/**
 * Extracts the top-level npm package (`three`, `@react-three/fiber`, …) from a module id.
 * Nested copies (e.g. `tunnel-rat/node_modules/zustand`) resolve to their owning package,
 * so 3D-only duplicates never leak into the shared entry runtime.
 */
function packageName(id: string): string | null {
  const match = /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(id);
  return match ? match[1] : null;
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes(VITE_PRELOAD_HELPER)) return 'react-vendor';

          const pkg = packageName(id);
          if (!pkg) return undefined;
          if (SHARED_RUNTIME.has(pkg)) return 'react-vendor';
          if (MOTION_PACKAGES.has(pkg)) return 'motion-vendor';
          if (pkg === 'three' || pkg.startsWith('three-')) return 'three-core';
          if (pkg.startsWith('@react-three/')) return 'r3f-vendor';
          // Remaining 3D-only transitive deps (its-fine, maath, troika…) follow r3f-vendor automatically.
          return undefined;
        },
      },
    },
  },
});
