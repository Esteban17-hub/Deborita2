import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Plugin de desarrollo local para ejecutar las rutas /api/* de Vercel en `npm run dev`.
 */
function localVercelApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      Object.assign(process.env, env);

      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (!cleanUrl.startsWith('/api/')) return next();

        try {
          if (cleanUrl === '/api/auth') {
            const urlObj = new URL(req.url, 'http://localhost');
            req.query = Object.fromEntries(urlObj.searchParams.entries());
            const mod = await import('./api/auth.js');
            return await mod.default(req, res);
          }
          if (cleanUrl === '/api/db') {
            const mod = await import('./api/db.js');
            return await mod.default(req, res);
          }
        } catch (err) {
          console.error('Error en middleware local /api:', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message }));
          return;
        }
        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localVercelApiPlugin()],
})
