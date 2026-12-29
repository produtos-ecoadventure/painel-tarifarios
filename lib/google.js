// Lê o Google Sheets com uma conta de serviço, só leitura e sem dependências.
import { createSign } from 'node:crypto';

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
let token = null;

async function obterToken(env) {
  const agora = Math.floor(Date.now() / 1000);
  if (token && token.expira > agora + 60) return token.valor;
  const corpo = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: agora,
    exp: agora + 3600,
  })}`;
  // Nos painéis de hospedagem a chave costuma ser colada com \n escrito por extenso.
  const chavePrivada = env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n');
  const assinatura = createSign('RSA-SHA256').update(corpo).sign(chavePrivada, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${corpo}.${assinatura}`,
    }),
  });
  if (!r.ok) throw new Error(`O Google recusou a conta de serviço (HTTP ${r.status}).`);
  const j = await r.json();
  token = { valor: j.access_token, expira: agora + j.expires_in };
  return token.valor;
}

// Devolve os valores na mesma ordem dos intervalos pedidos.
export async function lerIntervalos(env, planilhaId, intervalos) {
  const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(planilhaId)}/values:batchGet`);
  for (const i of intervalos) url.searchParams.append('ranges', i);
  const r = await fetch(url, { headers: { authorization: `Bearer ${await obterToken(env)}` } });
  if (r.status === 403 || r.status === 404)
    throw new Error('A conta de serviço não tem acesso à planilha, ou o ID está errado. Compartilhe a planilha com ela como Leitor.');
  if (!r.ok) throw new Error(`O Google Sheets respondeu HTTP ${r.status}. Confira os nomes das abas em config/planilhas.js.`);
  const { valueRanges } = await r.json();
  return valueRanges.map((v) => v.values ?? []);
}
