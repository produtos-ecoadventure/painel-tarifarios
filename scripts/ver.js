// Abre o site já montado em http://localhost:3000.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const raiz = normalize(join(process.cwd(), 'site/'));
const porta = Number(process.env.PORT ?? 3000);
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };

createServer(async (req, res) => {
  try {
    const caminho = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const arquivo = normalize(join(raiz, caminho === '/' ? 'index.html' : caminho));
    if (!arquivo.startsWith(raiz)) throw new Error();
    const corpo = await readFile(arquivo);
    res.setHeader('content-type', `${TIPOS[extname(arquivo)] ?? 'application/octet-stream'}; charset=utf-8`);
    res.end(corpo);
  } catch {
    res.statusCode = 404;
    res.end('Não encontrado');
  }
}).listen(porta, '127.0.0.1', () => console.log(`Painel em http://localhost:${porta}`));
