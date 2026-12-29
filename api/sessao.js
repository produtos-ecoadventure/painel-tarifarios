import { configurada, senhaCorreta, criarCookie, cookieDeSaida } from '../lib/sessao.js';
import { responder, lerCorpo } from '../lib/http.js';

// POST entra, DELETE sai.
export default async function sessao(req, res) {
  if (req.method === 'DELETE') {
    res.setHeader('set-cookie', cookieDeSaida());
    return responder(res, 200, { ok: true });
  }
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Método não permitido.' });
  if (!configurada())
    return responder(res, 500, { erro: 'Falta configurar SENHA_PAINEL (12+ caracteres) e SEGREDO_SESSAO (32+).' });
  const corpo = await lerCorpo(req).catch(() => ({}));
  if (!senhaCorreta(corpo?.senha ?? '')) {
    await new Promise((r) => setTimeout(r, 800));
    return responder(res, 401, { erro: 'Senha incorreta.' });
  }
  res.setHeader('set-cookie', criarCookie(process.env, process.env.NODE_ENV === 'production'));
  responder(res, 200, { ok: true });
}
