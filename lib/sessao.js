// Senha única da equipe e cookie assinado, válido por 7 dias.
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

const NOME = 'sessao_painel';
const DURACAO_S = 7 * 24 * 3600;

const iguais = (a, b) =>
  timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());

// A senha entra na assinatura: trocar a senha derruba as sessões abertas.
const assinar = (env, expira) =>
  createHmac('sha256', env.SEGREDO_SESSAO).update(`${expira}.${env.SENHA_PAINEL}`).digest('base64url');

export function configurada(env = process.env) {
  return (env.SENHA_PAINEL ?? '').length >= 12 && (env.SEGREDO_SESSAO ?? '').length >= 32;
}

export const senhaCorreta = (senha, env = process.env) => configurada(env) && iguais(senha, env.SENHA_PAINEL);

export function criarCookie(env = process.env, seguro = true) {
  const expira = Math.floor(Date.now() / 1000) + DURACAO_S;
  return `${NOME}=${expira}.${assinar(env, expira)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DURACAO_S}${seguro ? '; Secure' : ''}`;
}

export const cookieDeSaida = () => `${NOME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;

export function sessaoValida(cabecalho, env = process.env) {
  if (!configurada(env)) return false;
  const valor = String(cabecalho ?? '').split(/;\s*/).find((c) => c.startsWith(`${NOME}=`))?.slice(NOME.length + 1);
  const [expira, assinatura] = (valor ?? '').split('.');
  if (!/^\d+$/.test(expira ?? '') || !assinatura) return false;
  return Number(expira) > Date.now() / 1000 && iguais(assinatura, assinar(env, expira));
}
