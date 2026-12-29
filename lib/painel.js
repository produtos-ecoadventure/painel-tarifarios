// Junta tudo: lê as planilhas, aplica as regras e guarda o resultado por um minuto.
import { intervalos } from '../config/planilhas.js';
import { depara } from '../config/depara.js';
import { correcoesNf } from '../config/correcoes-nf.js';
import { lerIntervalos } from './google.js';
import { lerServicos, lerControle, lerNotaFiscal } from './leitura.js';
import { montarPainel } from './calculos.js';

const OBRIGATORIAS = ['GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_PRIVATE_KEY', 'PLANILHA_PRIORITARIOS_ID', 'PLANILHA_CONTROLE_ID'];
const VALIDADE_MS = 60_000;
let guardado = null;

export async function carregarPainel(env = process.env) {
  if (guardado && Date.now() - guardado.em < VALIDADE_MS) return guardado.dados;
  const faltam = OBRIGATORIAS.filter((n) => !env[n]);
  if (faltam.length) throw new Error(`Configuração incompleta: ${faltam.join(', ')}.`);

  const p = intervalos.prioritarios;
  const c = intervalos.controle;
  const [[codigos, cotacoes, nf], [nomes, situacao]] = await Promise.all([
    lerIntervalos(env, env.PLANILHA_PRIORITARIOS_ID, [p.codigos, p.cotacoes, p.notaFiscal]),
    lerIntervalos(env, env.PLANILHA_CONTROLE_ID, [c.nomes, c.situacao]),
  ]);
  const servicos = lerServicos(codigos, cotacoes);
  const controle = lerControle(nomes, situacao);
  // Zero linhas é sinal de aba ou coluna mudada, não de "nenhum fornecedor".
  if (!servicos.length || !controle.length) throw new Error('Uma das abas veio vazia. Confira config/planilhas.js.');

  const dados = {
    atualizadoEm: new Date().toISOString(),
    ...montarPainel({ servicos, controle, notaFiscal: lerNotaFiscal(nf), depara, correcoesNf }),
  };
  guardado = { em: Date.now(), dados };
  return dados;
}
