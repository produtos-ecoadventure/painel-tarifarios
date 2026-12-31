// Regras do painel. Funções puras: recebem linhas, devolvem linhas.
import { rota } from '../config/rota.js';
import { apelidos } from '../config/depara.js';

export const chave = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

// Corta nos separadores, sem mexer no que está entre parênteses.
function cortar(celula, separadores) {
  const partes = [];
  let nivel = 0;
  let atual = '';
  for (const ch of celula) {
    if (ch === '(') nivel++;
    if (ch === ')') nivel = Math.max(0, nivel - 1);
    if (ch === '\n' || (nivel === 0 && separadores.includes(ch))) {
      partes.push(atual);
      atual = '';
      if (ch === '\n') nivel = 0;
    } else atual += ch;
  }
  partes.push(atual);
  return partes;
}

// "A + B | C" são duas opções de cotação: "A + B" e "C".
export const separarOpcoes = (celula) => cortar(celula, ['|']).map((o) => o.trim()).filter(Boolean);

// "A R$ 10 + B | C" vira três fornecedores.
export function separarFornecedores(celula) {
  return cortar(celula, ['|', '+'])
    .map((parte) => ({
      nome: parte.replace(/\s*R\$[\s\S]*$/, '').replace(/\s+\d[\d.,]*$/, '').trim(),
      temValor: /R\$\s*\d/.test(parte) || /\s\d[\d.,]*$/.test(parte.trim()),
    }))
    // "GUIA ATÉ 03 PAX" é um custo a somar, e "Valor de um quadriciclo *Não incluso...*" é uma observação. Não são fornecedores.
    .filter((p) => p.nome && !/^GUIA (ATÉ )?\d|^VALOR D|\*|N[ÃA]O INCLUS|A DEFINIR/i.test(p.nome))
    .map((p) => ({ ...p, nome: apelidos.get(chave(p.nome)) ?? p.nome }));
}

export function rankingDeServicos(servicos) {
  const mapa = new Map();
  servicos.forEach((linha, i) => {
    for (const { nome, temValor } of linha.cotacoes.flatMap(separarFornecedores)) {
      const k = chave(nome);
      if (!mapa.has(k)) mapa.set(k, { fornecedor: nome, codigos: new Set(), linhas: new Set(), comValor: new Set() });
      const f = mapa.get(k);
      // Entre "JUNIOR" e "JÚNIOR", fica a grafia com mais acentos.
      if (nome.normalize('NFD').length > f.fornecedor.normalize('NFD').length) f.fornecedor = nome;
      f.codigos.add(linha.codigo);
      f.linhas.add(i);
      if (temValor) f.comValor.add(i);
    }
  });
  return [...mapa.values()]
    .map((f) => ({
      fornecedor: f.fornecedor,
      codigos: [...f.codigos],
      servicos: f.codigos.size,
      maisVendidos: [...f.codigos].filter((c) => c.startsWith('MV-')).length,
      linhas: f.linhas.size,
      linhasComValor: f.comValor.size,
    }))
    .sort((a, b) => b.servicos - a.servicos || b.linhas - a.linhas || a.fornecedor.localeCompare(b.fornecedor, 'pt-BR'));
}

// Linha sem situação está aguardando: a equipe já pediu o tarifário a todos.
const SEM_SITUACAO = 'Aguardando';
const ORDEM = ['Recebido', 'Não emite NF', 'Previsto', 'Pendente (nossa ação)', 'Aguardando', 'Sem previsão', ''];
const peso = (s) => (ORDEM.includes(s) ? ORDEM.indexOf(s) : ORDEM.length - 1.5);
const SEM_RESPOSTA = ['SEM CADASTRO', 'SEM INFORMAÇÃO', 'AGUARDANDO RESPOSTA', 'NÃO CONTATADO'];

function notaFiscalDe(fornecedor, linhasControle, cadastros, correcoes) {
  const k = chave(fornecedor);
  const cadastro = cadastros.get(k);
  const correcao = correcoes.find((c) => chave(c.fornecedor) === k && cadastro?.status === c.valeEnquanto);
  const status = correcao?.status ?? cadastro?.status ?? 'SEM CADASTRO';
  if (SEM_RESPOSTA.includes(status) && linhasControle.some((l) => l.situacao === 'Não emite NF')) return 'Não emite';
  const legivel = status[0] + status.slice(1).toLowerCase();
  return status === 'EMITE COM ACRÉSCIMO' && cadastro.acrescimo ? `${legivel} (${cadastro.acrescimo})` : legivel;
}

export function cruzar({ ranking, controle, notaFiscal, depara, correcoesNf }) {
  const cadastros = new Map();
  for (const n of notaFiscal) if (!cadastros.has(chave(n.fornecedor))) cadastros.set(chave(n.fornecedor), n);

  return ranking.map((r) => {
    const k = chave(r.fornecedor);
    const nomes = new Set([k, ...depara.filter((d) => chave(d.tabela) === k).map((d) => chave(d.controle))]);
    // Com mais de uma linha no controle, vale a mais avançada.
    const linhas = controle
      .filter((c) => nomes.has(chave(c.fornecedor)))
      .sort((a, b) => (b.recebido === 'Recebido') - (a.recebido === 'Recebido') || peso(a.situacao) - peso(b.situacao));
    const c = linhas[0];
    const recebido = c?.recebido === 'Recebido';
    const nf = notaFiscalDe(r.fornecedor, linhas, cadastros, correcoesNf);
    const contradiz = c?.situacao === 'Não emite NF' && nf.startsWith('Emite');

    let situacao = 'Fora do controle';
    if (c) situacao = contradiz ? c.recebido : c.situacao || SEM_SITUACAO;
    let grupo = 'Ainda não enviou';
    if (!c) grupo = 'Fora do controle';
    else if (recebido) grupo = 'Recebido';
    else if (situacao === 'Não emite NF') grupo = 'Não emite NF';

    const conferir = [];
    if (recebido && !r.linhasComValor) conferir.push('Recebido, mas sem nenhum valor na tabela');
    if (!recebido && r.linhasComValor)
      conferir.push(c ? 'Já tem valor na tabela, mas não consta como recebido' : 'Já tem valor na tabela, mas não tem linha na planilha de solicitação');
    if (contradiz) conferir.push('A planilha de solicitação diz “Não emite NF”, mas o fornecedor emite');
    if (linhas.length > 1) conferir.push(`Aparece ${linhas.length} vezes na planilha de solicitação`);

    return {
      ...r,
      posicao: 1 + ranking.filter((o) => o.servicos > r.servicos).length,
      recebido, situacao, grupo,
      notaFiscal: nf,
      previsao: c?.previsao ?? '',
      nomesNoControle: linhas.map((l) => l.fornecedor),
      conferir,
    };
  });
}

export function semServico({ ranking, controle, depara }) {
  const naTabela = new Set(ranking.map((r) => chave(r.fornecedor)));
  const ligados = new Set(depara.filter((d) => naTabela.has(chave(d.tabela))).map((d) => chave(d.controle)));
  return controle
    .filter((c) => !naTabela.has(chave(c.fornecedor)) && !ligados.has(chave(c.fornecedor)))
    .map((c) => ({
      fornecedor: c.fornecedor, destino: c.destino, recebido: c.recebido === 'Recebido',
      situacao: c.situacao || SEM_SITUACAO,
    }));
}

const SEM_LINHA = 'Sem linha na planilha';
const SEM_DESTINO = 'Destino a preencher';

// Agrupa por destino, na ordem da rota. Quem falta vem antes em cada parada.
export function porParada(itens) {
  const paradas = new Map();
  for (const i of itens) {
    const nome = i.destino.replace(/\s*\([A-Z]{2}\)$/, '') || SEM_LINHA;
    if (!paradas.has(nome)) paradas.set(nome, { nome, naRota: rota.includes(nome), total: 0, recebidos: 0, fornecedores: [] });
    const p = paradas.get(nome);
    p.total++;
    if (i.recebido) p.recebidos++;
    p.fornecedores.push({ nome: i.nome, situacao: i.situacao, grupo: i.grupo });
  }
  // Fora da rota: primeiro os outros destinos; por último, quem está sem destino.
  const ordem = (p) => (p.naRota ? rota.indexOf(p.nome) : rota.length + [SEM_DESTINO, SEM_LINHA].includes(p.nome));
  for (const p of paradas.values())
    p.fornecedores.sort((a, b) => (a.grupo === 'Recebido') - (b.grupo === 'Recebido') || a.nome.localeCompare(b.nome, 'pt-BR'));
  return [...paradas.values()].sort((a, b) => ordem(a) - ordem(b) || b.total - a.total);
}

// Uma linha do controle, com a situação corrigida pelo cruzamento quando o controle se contradiz.
function linhaDoControle(c, fornecedores) {
  const recebido = c.recebido === 'Recebido';
  const cruzado = fornecedores.find((f) => !f.recebido && f.nomesNoControle.some((n) => chave(n) === chave(c.fornecedor)));
  const situacao = recebido ? 'Recebido' : cruzado?.situacao ?? (c.situacao || SEM_SITUACAO);
  return { nome: c.fornecedor, destino: c.destino || SEM_DESTINO, recebido, situacao, grupo: grupoDe(recebido, situacao) };
}

const contarEnvios = (itens) => ({
  total: itens.length,
  recebidos: itens.filter((i) => i.recebido).length,
  faltam: itens.filter((i) => !i.recebido).length,
});
const grupoDe = (recebido, situacao) => (recebido ? 'Recebido' : situacao === 'Não emite NF' ? 'Não emite NF' : 'Ainda não enviou');

// Todas as hospedagens do controle. As que estão entre as mais pagas levam a prioridade.
export function listarHospedagens({ controle, lista }) {
  const prioridades = new Map(lista.map((h) => [chave(h.nome), h.prioridade]));
  const itens = controle.map((h) => {
    const recebido = h.recebido === 'Recebido';
    const situacao = recebido ? 'Recebido' : h.situacao || SEM_SITUACAO;
    return { nome: h.fornecedor, destino: h.destino, recebido, situacao, grupo: grupoDe(recebido, situacao), previsao: h.previsao, prioridade: prioridades.get(chave(h.fornecedor)) ?? null };
  });
  return {
    ...contarEnvios(itens),
    maisPagasQueFaltam: itens.filter((i) => !i.recebido && i.prioridade === 1).length,
    paradas: porParada(itens),
    // Primeiro as mais pagas, pela prioridade; depois as outras, em ordem alfabética.
    itens: itens.sort((a, b) => (a.prioridade ?? 9) - (b.prioridade ?? 9) || a.nome.localeCompare(b.nome, 'pt-BR')),
  };
}

// Fornecedores mais pagos do ano: quem já enviou e quem falta, com ou sem linha no controle.
export function resumirPrincipais({ lista, controle, fornecedores = [] }) {
  const itens = lista.map(({ nome, prioridade }) => {
    const linhas = controle.filter((c) => chave(c.fornecedor) === chave(nome));
    const c = linhas.find((l) => l.recebido === 'Recebido') ?? linhas[0];
    if (!c) return { nome, prioridade, destino: '', recebido: false, situacao: 'Fora do controle', grupo: 'Fora do controle', previsao: '', notaFiscal: '', conferir: [] };
    // Em serviços, aproveita o que o cruzamento com a tabela já resolveu.
    const cruzado = fornecedores.find((f) => f.nomesNoControle.some((n) => chave(n) === chave(nome)));
    const recebido = cruzado?.recebido ?? c.recebido === 'Recebido';
    const situacao = recebido ? 'Recebido' : cruzado?.situacao || c.situacao || SEM_SITUACAO;
    return {
      nome, prioridade, destino: c.destino, recebido, situacao, grupo: grupoDe(recebido, situacao),
      previsao: c.previsao, notaFiscal: cruzado?.notaFiscal ?? '', conferir: cruzado?.conferir ?? [],
    };
  });
  return {
    ...contarEnvios(itens),
    foraDoControle: itens.filter((i) => i.grupo === 'Fora do controle').length,
    prioridades: [1, 2, 3].map((n) => {
      const destas = itens.filter((i) => i.prioridade === n);
      return { prioridade: n, ...contarEnvios(destas), grupos: destas.map((i) => i.grupo) };
    }),
    paradas: porParada(itens),
    itens: itens.sort((a, b) => a.prioridade - b.prioridade || a.nome.localeCompare(b.nome, 'pt-BR')),
  };
}

// Quem não emite nota fiscal fica fora da página (pedido da equipe em 29/12/2026).
// Devolve as chaves dos nomes usados nas duas planilhas. Quem está sem informação continua.
export function quemNaoEmite({ fornecedores, controle, notaFiscal, correcoesNf }) {
  const cadastros = new Map();
  for (const n of notaFiscal) if (!cadastros.has(chave(n.fornecedor))) cadastros.set(chave(n.fornecedor), n);
  const nomes = new Set();
  const ligados = new Set(fornecedores.flatMap((f) => f.nomesNoControle.map(chave)));
  for (const f of fornecedores)
    if (f.notaFiscal === 'Não emite' || f.situacao === 'Não emite NF') for (const n of [f.fornecedor, ...f.nomesNoControle]) nomes.add(chave(n));
  // Linhas do controle sem serviço na tabela, e cadastros que não aparecem em nenhuma das duas.
  for (const c of controle)
    if (!ligados.has(chave(c.fornecedor)) && notaFiscalDe(c.fornecedor, [c], cadastros, correcoesNf) === 'Não emite') nomes.add(chave(c.fornecedor));
  for (const n of notaFiscal)
    if (!fornecedores.some((f) => chave(f.fornecedor) === chave(n.fornecedor)) && !ligados.has(chave(n.fornecedor)) && notaFiscalDe(n.fornecedor, [], cadastros, correcoesNf) === 'Não emite') nomes.add(chave(n.fornecedor));
  return nomes;
}

// Explica por que o total da planilha (linhas) difere do total da tabela (fornecedores com serviço).
// Cada coluna soma, do primeiro ao último número.
export function conciliar({ planilha = null, controle, fornecedores, fora }) {
  const linhas = planilha ?? controle;
  const recebidas = (l) => l.filter((c) => c.recebido === 'Recebido').length;
  const foraDoControle = fornecedores.filter((f) => f.grupo === 'Fora do controle').length;
  const enviaram = fornecedores.filter((f) => f.recebido).length;
  // O topo da planilha conta como recebido só quem tem "Recebido" na coluna I.
  const planilhaRecebidos = linhas.filter((c) => c.situacao === 'Recebido').length;
  const semServicoRecebidos = fora.filter((f) => f.recebido).length;
  return {
    planilha: { total: linhas.length, recebidos: planilhaRecebidos },
    colunasDiferentes: { total: 0, recebidos: recebidas(linhas) - planilhaRecebidos },
    naoEmitem: { total: controle.length - linhas.length, recebidos: recebidas(controle) - recebidas(linhas) },
    semServico: { total: -fora.length, recebidos: -semServicoRecebidos },
    repetidas: {
      total: -(controle.length - fora.length - (fornecedores.length - foraDoControle)),
      recebidos: -(recebidas(controle) - semServicoRecebidos - enviaram),
    },
    semLinha: { total: foraDoControle, recebidos: 0 },
    tabela: { total: fornecedores.length, recebidos: enviaram },
  };
}

export function montarPainel({ servicos, controle: planilha, notaFiscal, hospedagens: todasHospedagens, principais: todosPrincipais, depara, correcoesNf, foraDaPagina = [], incluirQuemNaoEmite = false }) {
  const rankingTodos = rankingDeServicos(servicos);
  const naoEmitem = incluirQuemNaoEmite ? new Set() : quemNaoEmite({
    fornecedores: cruzar({ ranking: rankingTodos, controle: planilha, notaFiscal, depara, correcoesNf }), controle: planilha, notaFiscal, correcoesNf,
  });
  for (const nome of foraDaPagina) naoEmitem.add(chave(nome));
  const visivel = (nome) => !naoEmitem.has(chave(nome));
  const ranking = rankingTodos.filter((r) => visivel(r.fornecedor));
  const controle = planilha.filter((c) => visivel(c.fornecedor));
  const hospedagens = todasHospedagens.filter((h) => incluirQuemNaoEmite || h.situacao !== 'Não emite NF');
  const principais = { hospedagens: todosPrincipais.hospedagens, servicos: todosPrincipais.servicos.filter((i) => visivel(i.nome)) };
  const fornecedores = cruzar({ ranking, controle, notaFiscal, depara, correcoesNf });
  const fora = semServico({ ranking, controle, depara });
  const enviaram = fornecedores.filter((f) => f.recebido);
  const pendente = fornecedores.find((f) => !f.recebido);

  return {
    naoEmitem, // Só para a conta do budget: scripts/gerar.js não publica esta lista.
    resumo: {
      controleTotal: controle.length,
      controleRecebidos: controle.filter((c) => c.recebido === 'Recebido').length,
      fornecedoresTotal: fornecedores.length,
      fornecedoresRecebidos: enviaram.length,
      foraDoControle: fornecedores.filter((f) => f.grupo === 'Fora do controle').length,
      controleFaltam: controle.filter((c) => c.recebido !== 'Recebido').length,
      naoEmitem: planilha.length - controle.length,
      servicosTotal: new Set(servicos.map((s) => s.codigo)).size,
      servicosCobertos: new Set(enviaram.flatMap((f) => f.codigos)).size,
      top10Faltam: fornecedores.slice(0, 10).filter((f) => !f.recebido).length,
      maiorPendente: pendente?.fornecedor ?? null,
      maiorPendenteServicos: pendente?.servicos ?? 0,
      controleSemServico: fora.length,
    },
    conciliacao: conciliar({ planilha, controle, fornecedores, fora }),
    fornecedores: fornecedores.map(({ codigos, ...f }) => f),
    paradas: porParada(controle.map((c) => linhaDoControle(c, fornecedores))),
    semServico: fora,
    hospedagens: listarHospedagens({ controle: hospedagens, lista: principais.hospedagens }),
    principais: {
      hospedagens: resumirPrincipais({ lista: principais.hospedagens, controle: hospedagens }),
      servicos: resumirPrincipais({ lista: principais.servicos, controle, fornecedores }),
    },
  };
}
