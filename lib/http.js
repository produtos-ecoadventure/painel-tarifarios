export function responder(res, status, corpo) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(corpo));
}

// Na Vercel o corpo já vem lido em req.body; no servidor local, não.
export async function lerCorpo(req, limite = 2_000) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {};
  let bruto = '';
  for await (const parte of req) {
    bruto += parte;
    if (bruto.length > limite) throw new Error('Corpo grande demais');
  }
  return JSON.parse(bruto || '{}');
}
