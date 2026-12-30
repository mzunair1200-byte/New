import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { INDUSTRY_ROUTES } from './src/lib/industries';

/** Description used by the Claude artifact preview (only injected into the preview build). */
const PREVIEW_SEARCH =
  'Preview of a modern website for a digital agency with two sides: tech and media. ' +
  'Visitors browse division pages with a 3D hero, a filterable portfolio, packages and a contact form, and can ask an AI chat assistant. ' +
  'Studio or digital agency style site.';

function previewMeta(enabled: boolean): Plugin {
  return {
    name: 'preview-meta',
    transformIndexHtml(html) {
      if (!enabled) return html;
      return html.replace('</title>', `</title>\n    <meta name="claude:search" content="${PREVIEW_SEARCH}" />`);
    },
  };
}

/** Routes that get their own index.html, so any static host can serve deep links. */
const ROUTES = ['tech', 'media', 'work', 'packages', 'about', 'contact', ...INDUSTRY_ROUTES];

/**
 * After a normal (path-routed) build, copy index.html into every route folder
 * and to 404.html. Static hosts (Netlify, Vercel, Cloudflare Pages, GitHub
 * Pages) then serve /tech, /contact, etc. without server rewrites.
 */
function staticRoutes(enabled: boolean): Plugin {
  return {
    name: 'static-routes',
    apply: 'build',
    closeBundle() {
      if (!enabled) return;
      const dist = resolve(__dirname, 'dist');
      for (const route of ROUTES) {
        mkdirSync(resolve(dist, route), { recursive: true });
        copyFileSync(resolve(dist, 'index.html'), resolve(dist, route, 'index.html'));
      }
      copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, 'VITE_');
  // "artifact" mode builds a self-contained preview: relative asset paths and
  // hash routing (#tech, #contact), so it runs from any folder or sandbox.
  const isArtifact = mode === 'artifact';
  return {
    base: isArtifact ? './' : env.VITE_BASE || '/',
    plugins: [react(), staticRoutes(!isArtifact), previewMeta(isArtifact)],
    //Editted to allow Cloudflare Pages to serve the site from a subdomain, e.g. https://my-site.trycloudflare.com
    server: { 
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['unending-harness-duo.ngrok-free.dev'],
    fs: { allow: [resolve(__dirname, '..')] },
  },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          // Keep the 3D libraries in their own chunk, loaded only when needed.
          manualChunks(id) {
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
            if (/node_modules\/(three|three-stdlib|@react-three|@monogrid|camera-controls|maath|troika|meshline|stats)/.test(id)) return 'three';
            return undefined;
          },
        },
      },
    },
  };
});
