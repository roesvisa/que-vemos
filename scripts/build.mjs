import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const endpoint = process.env.PUBLIC_SUPABASE_URL;
if (endpoint && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(endpoint)) {
  throw new Error('PUBLIC_SUPABASE_URL debe ser la URL HTTPS de tu proyecto Supabase.');
}
if (!endpoint) throw new Error('Configura PUBLIC_SUPABASE_URL antes de compilar.');
await mkdir('dist', { recursive: true });
for (const file of ['app.js', 'styles.css', 'logo.svg', 'sin-senal.jpg', 'og-image.jpg', 'metricas.html', 'metricas.js']) await cp('public/' + file, 'dist/' + file);
const buildId = Date.now().toString(36);
const indexHtml = (await readFile('public/index.html', 'utf8'))
  .replace('/styles.css', '/styles.css?v=' + buildId)
  .replace('/app.js', '/app.js?v=' + buildId);
await writeFile('dist/index.html', indexHtml);
await writeFile('dist/config.js', 'window.EN_COMUN_SUPABASE_URL = ' + JSON.stringify(endpoint) + ';\n');
