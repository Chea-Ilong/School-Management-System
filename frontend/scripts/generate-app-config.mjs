import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const outputPath = resolve(process.cwd(), 'src/assets/app-config.js');
const apiUrl = process.env.FRONTEND_API_URL?.trim() || '/api';

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(
  outputPath,
  `window.__APP_CONFIG__ = ${JSON.stringify({ apiUrl }, null, 2)};\n`,
  'utf8'
);

console.log(`Generated app config with apiUrl=${apiUrl}`);
