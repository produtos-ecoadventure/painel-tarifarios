import { carregarPainel } from '../lib/painel.js';
import { sessaoValida } from '../lib/sessao.js';
import { responder } from '../lib/http.js';

export default async function dados(req, res) {
  if (!sessaoValida(req.headers.cookie)) return responder(res, 401, { erro: 'Entre com a senha da equipe.' });
  try {
    responder(res, 200, await carregarPainel());
  } catch (e) {
    console.error(e);
    responder(res, 502, { erro: e.message });
  }
}
