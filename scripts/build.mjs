import { cp, mkdir, writeFile } from 'node:fs/promises';
const endpoint = process.env.PUBLIC_SUPABASE_URL;
if (endpoint && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(endpoint)) {
  throw new Error('PUBLIC_SUPABASE_URL debe ser la URL HTTPS de tu proyecto Supabase.');
}
if (!endpoint) throw new Error('Configura PUBLIC_SUPABASE_URL antes de compilar.');
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'app.js', 'styles.css', 'logo.svg']) await cp('public/' + file, 'dist/' + file);
await writeFile('dist/config.js', 'window.EN_COMUN_SUPABASE_URL = ' + JSON.stringify(endpoint) + ';\n');
