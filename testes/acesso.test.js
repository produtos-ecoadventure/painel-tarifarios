import test from 'node:test';
import assert from 'node:assert/strict';
import dados from '../api/dados.js';
import { criarCookie, sessaoValida, senhaCorreta } from '../lib/sessao.js';

const env = { SENHA_PAINEL: 'senha-de-teste-123', SEGREDO_SESSAO: 'x'.repeat(40) };
const cookie = criarCookie(env).split(';')[0];

test('cookie assinado vale; adulterado, vencido ou de senha antiga, não', () => {
  assert.equal(sessaoValida(cookie, env), true);
  assert.equal(sessaoValida(`${cookie}x`, env), false);
  assert.equal(sessaoValida(cookie.replace(/=\d+/, '=9999999999'), env), false);
  assert.equal(sessaoValida('sessao_painel=1.abc', env), false);
  assert.equal(sessaoValida(cookie, { ...env, SENHA_PAINEL: 'outra-senha-456' }), false);
});
test('sem configuração ninguém entra', () => {
  assert.equal(senhaCorreta('', {}), false);
  assert.equal(sessaoValida(cookie, {}), false);
});
test('os dados exigem sessão', async () => {
  const res = { setHeader() {}, end(t) { this.corpo = t; } };
  await dados({ headers: {} }, res);
  assert.equal(res.statusCode, 401);
  assert.doesNotMatch(res.corpo, /fornecedores/);
});
