import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Refuse to ship a production bundle that silently falls back to
  // http://localhost:3000/api (the default in src/lib/axios.ts).
  if (mode === 'production' && !env.VITE_API_URL) {
    throw new Error(
      'VITE_API_URL is not set. Add it in Vercel → Settings → Environment Variables (or in frontend/.env.production) before building.',
    )
  }

  return {
    plugins: [react()],
  }
})
