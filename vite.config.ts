import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Content-Security-Policy (research.md R8). Injected only into production builds:
// the dev server needs inline scripts for hot reload and is never deployed.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' blob:",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function injectCsp(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

export default defineConfig({
  base: '/picture-cloaker/',
  build: {outDir: 'docs'},
  plugins: [react(), injectCsp()],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
