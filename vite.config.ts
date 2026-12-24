import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const pagesBase = '/-zombie-game/'

export default defineConfig(({ command, mode }) => {
  const pages = mode === 'pages'
  return {
    base: pages ? pagesBase : '/',
    define: { 'import.meta.env.LOCAL_RECORDS': pages || (command === 'serve' && mode !== 'baze') },
    plugins: [tailwindcss(), {
      name: 'share-url',
      transformIndexHtml: html => html.replaceAll('__SHARE_URL__', pages ? `https://axxlnh.github.io${pagesBase}` : 'https://zombie-arcade-naya.baze.cloud/'),
    }],
    build: { outDir: pages ? 'dist-pages' : 'dist' },
    server: { host: '0.0.0.0', allowedHosts: true, proxy: { '/api': 'http://127.0.0.1:8787' } },
  }
})
