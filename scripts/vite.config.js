import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Build: 2026-07-06 - force clean rebuild
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: './index.html',
    },
  },
  server: { port: 5173, open: true },

  // Majaribio yanatoka src/ PEKEE.
  //
  // Bila mstari huu, vitest inachukua kila faili ya *.test.js popote
  // kwenye mradi. Zip ikifunguliwa mahali pasipostahili, faili
  // iliyopotea inakuwa jaribio halisi — inashindwa kupata moduli yake,
  // na build nzima ya Vercel inakufa kwa kosa lisilohusiana na msimbo.
  // Hiyo ilishatokea. Isitokee tena.
  test: {
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      'src/src/**',      // nakala ya mradi mzima iliyofunguliwa ndani ya src/
      '**/*__*',         // zip tambarare: src__utils__matangazo.test.js n.k.
    ],
  },
})
