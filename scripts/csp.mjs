// El backend envía CSP "default-src 'self'": se mueven los <script> en línea a archivos.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
for (const f of readdirSync('out', { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(`out/${f}`, 'utf8').replace(/<script>([\s\S]*?)<\/script>/g, (_, js) => {
    const name = `_next/i-${createHash('sha1').update(js).digest('hex').slice(0, 12)}.js`;
    writeFileSync(`out/${name}`, js);
    return `<script src="/${name}"></script>`;
  });
  writeFileSync(`out/${f}`, html);
}
