import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.html','css/style.css','css/base.css','css/layout.css','css/components.css','css/themes.css','css/responsive.css','js/app.js','js/core/grid.js','js/core/benchmark.js','js/data/scenarios.js','README.md','docs/DEVELOPMENT_STATUS.md'];
for (const file of files) { await access(path.join(root, file)); console.log(`OK ${file}`); }
const html = await readFile(path.join(root, 'index.html'), 'utf8');
if (!html.includes('./js/app.js') || !html.includes('./css/style.css')) throw new Error('資源路徑錯誤');
console.log('專案資源檢查通過');
