import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { lerIntervalos } from '../lib/google.js';

test('assina o pedido de acesso, lê só leitura e devolve os intervalos na ordem', async (t) => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pedidos = [];
  t.mock.method(globalThis, 'fetch', async (url, opcoes) => {
    pedidos.push([String(url), opcoes]);
    const corpo = String(url).includes('oauth2') ? { access_token: 'abc', expires_in: 3600 } : { valueRanges: [{ values: [['1']] }, {}] };
    return new Response(JSON.stringify(corpo));
  });
  // Chave com \n por extenso, como fica nos painéis de hospedagem.
  const env = { GOOGLE_SERVICE_ACCOUNT_EMAIL: 'x@y', GOOGLE_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).replace(/\n/g, '\\n') };
  assert.deepEqual(await lerIntervalos(env, 'ID', ["'Aba 1'!A1:B", 'B!C:C']), [[['1']], []]);

  const [cab, corpo, assinatura] = pedidos[0][1].body.get('assertion').split('.');
  assert.ok(createVerify('RSA-SHA256').update(`${cab}.${corpo}`).verify(publicKey, assinatura, 'base64url'));
  assert.match(JSON.parse(Buffer.from(corpo, 'base64url')).scope, /spreadsheets\.readonly$/);
  assert.deepEqual(new URL(pedidos[1][0]).searchParams.getAll('ranges'), ["'Aba 1'!A1:B", 'B!C:C']);
  assert.equal(pedidos[1][1].headers.authorization, 'Bearer abc');
});
