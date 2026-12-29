// Lê as planilhas e monta o site pronto em site/. Com --demo, usa dados inventados.
// O registro deste script é público no GitHub: escreva só totais, nunca nomes nem IDs.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { abas } from '../config/planilhas.js';
import { depara } from '../config/depara.js';
import { correcoesNf } from '../config/correcoes-nf.js';
import { lerCsv, lerServicos, lerControle, lerNotaFiscal } from '../lib/leitura.js';
import { montarPainel } from '../lib/calculos.js';

async function baixar(aba) {
  const id = process.env[aba.planilha];
  if (!id) throw new Error(`Falta configurar ${aba.planilha}.`);
  let r;
  for (let tentativa = 1; ; tentativa++) {
    r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${aba.gid}`).catch(() => null);
    if (r && r.status < 500 && r.status !== 429) break;
    if (tentativa === 4) throw new Error(`O Google não respondeu para ${aba.planilha}.`);
    await new Promise((ok) => setTimeout(ok, 3000 * tentativa));
  }
  // Planilha fechada devolve a tela de login, em HTML.
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('csv'))
    throw new Error(`Não consegui ler ${aba.planilha} (gid ${aba.gid}). A planilha precisa estar como "Qualquer pessoa com o link: Leitor", e a aba precisa existir.`);
  return lerCsv(await r.text());
}

async function dadosReais() {
  const [servicos, nf, controle] = await Promise.all([baixar(abas.servicos), baixar(abas.notaFiscal), baixar(abas.controle)]);
  const dados = {
    servicos: lerServicos(servicos, abas.servicos),
    controle: lerControle(controle, abas.controle),
    notaFiscal: lerNotaFiscal(nf, abas.notaFiscal),
  };
  // Aba vazia é sinal de coluna mudada. Melhor manter a página anterior no ar do que publicar zeros.
  for (const [nome, linhas] of Object.entries(dados)) if (!linhas.length) throw new Error(`A leitura de "${nome}" veio vazia. Confira config/planilhas.js.`);
  return { ...dados, depara, correcoesNf };
}

const demo = process.argv.includes('--demo');
try {
  const painel = montarPainel(demo ? await import('../exemplos/dados.js') : await dadosReais());
  await rm('site', { recursive: true, force: true });
  await mkdir('site');
  await cp('public', 'site', { recursive: true });
  await writeFile('site/dados.json', JSON.stringify({ demo, atualizadoEm: new Date().toISOString(), ...painel }));
  const { maiorPendente, ...totais } = painel.resumo;
  console.log('Site montado em site/.', totais);
} catch (e) {
  console.error(`Erro: ${e.message}`);
  process.exit(1);
}
