// Lê as planilhas e monta o site pronto em site/. Com --demo, usa dados inventados.
// O registro deste script é público no GitHub: escreva só totais, nunca nomes nem IDs.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { abas } from '../config/planilhas.js';
import { depara } from '../config/depara.js';
import { foraDaPagina } from '../config/fora-da-pagina.js';
import { correcoesNf } from '../config/correcoes-nf.js';
import * as principais from '../config/principais.js';
import { lerCsv, lerServicos, lerControle, lerHospedagens, lerNotaFiscal } from '../lib/leitura.js';
import { arrumarTextos } from '../lib/apresentacao.js';
import { montarPainel } from '../lib/calculos.js';
import { budgetDaRota } from '../lib/budget.js';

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
  const [servicos, nf, controle, hospedagens] = await Promise.all(
    [abas.servicos, abas.notaFiscal, abas.controle, abas.hospedagens].map(baixar));
  const dados = {
    servicos: lerServicos(servicos, abas.servicos),
    controle: lerControle(controle, abas.controle),
    notaFiscal: lerNotaFiscal(nf, abas.notaFiscal),
    hospedagens: lerHospedagens(hospedagens, abas.hospedagens),
  };
  // Aba vazia é sinal de coluna mudada. Melhor manter a página anterior no ar do que publicar zeros.
  for (const [nome, linhas] of Object.entries(dados)) if (!linhas.length) throw new Error(`A leitura de "${nome}" veio vazia. Confira config/planilhas.js.`);
  return { ...dados, depara, correcoesNf, foraDaPagina, principais };
}

const demo = process.argv.includes('--demo');
try {
  const dados = demo ? await import('../exemplos/dados.js') : await dadosReais();
  const { naoEmitem, ...painel } = montarPainel(dados);
  painel.rota = budgetDaRota({ ...dados, fornecedores: painel.fornecedores, naoEmitem });
  await rm('site', { recursive: true, force: true });
  await mkdir('site');
  await cp('public', 'site', { recursive: true });
  // A versão muda quando a página muda. Sem isso, o navegador mostra a antiga por até 10 minutos.
  const arquivos = await Promise.all((await readdir('public')).sort().map((a) => readFile(`public/${a}`)));
  const versao = createHash('sha256').update(Buffer.concat(arquivos)).digest('hex').slice(0, 10);
  await writeFile('site/index.html', (await readFile('public/index.html', 'utf8')).replaceAll('VERSAO', versao));
  await writeFile('site/dados.json', JSON.stringify({ demo, versao, atualizadoEm: new Date().toISOString(), ...arrumarTextos(painel) }));
  const { maiorPendente, ...totais } = painel.resumo;
  console.log('Site montado em site/.', totais);
  for (const [nome, { itens, paradas, prioridades, ...n }] of Object.entries(painel.principais)) console.log(`Principais, ${nome}:`, n);
  const { cidades, servicos, primeiro, depois, grupos, ...rota } = painel.rota;
  console.log('Rota das Emoções:', rota);
  if (!demo) {
    // Nome trocado na planilha faria o fornecedor sumir do controle sem ninguém notar.
    const perdidos = ['hospedagens', 'servicos'].flatMap((g) => {
      const fora = new Set(painel.principais[g].itens.filter((i) => i.grupo === 'Fora do controle').map((i) => i.nome));
      return principais[g].filter((i) => !i.semLinha && fora.has(i.nome));
    });
    if (perdidos.length) console.log(`::warning::${perdidos.length} nome(s) de config/principais.js não existem mais na planilha de solicitação.`);
  }
} catch (e) {
  console.error(`Erro: ${e.message}`);
  process.exit(1);
}
