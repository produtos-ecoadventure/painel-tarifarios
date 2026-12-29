// Servidor local. Usa as mesmas funções de api/ que rodam na hospedagem.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import dados from '../api/dados.js';
import sessao from '../api/sessao.js';
import { responder } from '../lib/http.js';
import { montarPainel } from '../lib/calculos.js';

const demo = process.argv.includes('--demo');
const porta = Number(process.env.PORT ?? 3000);
const publico = fileURLToPath(new URL('../public/', import.meta.url));
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

async function dadosDemo(req, res) {
  responder(res, 200, { demo: true, atualizadoEm: new Date().toISOString(), ...montarPainel(await import('../exemplos/dados.js')) });
}

createServer(async (req, res) => {
  try {
    const caminho = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    if (caminho === '/api/dados') return await (demo ? dadosDemo : dados)(req, res);
    if (caminho === '/api/sessao') return await sessao(req, res);
    const arquivo = normalize(join(publico, caminho === '/' ? 'index.html' : caminho));
    if (!arquivo.startsWith(normalize(publico))) return responder(res, 404, { erro: 'Não encontrado.' });
    const corpo = await readFile(arquivo);
    res.setHeader('content-type', `${TIPOS[extname(arquivo)] ?? 'application/octet-stream'}; charset=utf-8`);
    res.end(corpo);
  } catch {
    responder(res, 404, { erro: 'Não encontrado.' });
  }
}).listen(porta, '127.0.0.1', () => console.log(`Painel${demo ? ' (dados inventados)' : ''} em http://localhost:${porta}`));
