// Quantos serviços da Rota das Emoções já podem fechar budget, e quem destrava o resto.
import { cidades, MINIMO_DE_VALORES } from '../config/cidades.js';
import { chave, separarFornecedores, separarOpcoes } from './calculos.js';

// Do que depende só de cobrar ao que já está resolvido.
const ORDEM = ['principais', 'citados', 'sem', 'fecha'];
export const GRUPOS = ['Transfers privativos', 'Passeios compartilhados', 'Passeios privativos'];

// Vale a cidade, ou um lugar dela, que aparece primeiro no texto.
function cidadeEm(texto) {
  const onde = ({ cidade, locais }) => [cidade, locais].filter(Boolean).map((r) => texto.search(r)).filter((i) => i >= 0);
  const achadas = cidades.map((c) => ({ nome: c.nome, onde: Math.min(...onde(c)) })).filter((c) => c.onde < Infinity);
  return achadas.sort((x, y) => x.onde - y.onde)[0]?.nome ?? null;
}
// A ponta de um transfer precisa ser a própria cidade: "Jijoca de Jericoacoara" e "Aeroporto de Cruz" não são.
const pontaDoTransfer = (texto) => cidades.find((c) => texto.trim().replace(c.cidade, '') === '')?.nome ?? null;

// Diz se a linha entra na aba, em que grupo e em que cidades. Devolve null para o que fica de fora.
export function classificar({ nome, tipo, carater }) {
  if (/^transfer/i.test(nome)) {
    if (carater !== 'PVT') return null;
    const pontas = nome.replace(/^transfer\s+/i, '').replace(/\([^)]*\)/g, '').split(/\s+[-–]\s+|\s*\/\s*/).slice(0, 2).map(pontaDoTransfer);
    if (pontas.length < 2 || pontas.includes(null) || pontas[0] === pontas[1]) return null;
    return { grupo: GRUPOS[0], cidades: pontas };
  }
  // Adicionais e transfer até o porto não são passeios.
  if (!/^PASSE/i.test(tipo) || /adicional para|– transfer –/i.test(nome) || !['COMP', 'PVT'].includes(carater)) return null;
  const saida = nome.match(/(?:sa[íi]da e retorno para|saindo de)\s+(?:o\s+)?([^)]+)/i);
  const cidade = cidadeEm(saida ? saida[1] : nome);
  return cidade && { grupo: carater === 'COMP' ? GRUPOS[1] : GRUPOS[2], cidades: [cidade] };
}

// Cotações de uma linha, uma por fornecedor principal. Em "A + B", a cotação só vale com o valor dos dois.
function cotacoesDaLinha(celulas, naoEmitem) {
  const porFornecedor = new Map();
  for (const opcao of celulas.flatMap(separarOpcoes)) {
    const partes = separarFornecedores(opcao);
    // Cotação com alguém que não emite nota fiscal não conta.
    if (!partes.length || partes.some((p) => naoEmitem.has(chave(p.nome)))) continue;
    const faltam = partes.filter((p) => !p.temValor).map((p) => chave(p.nome));
    // "A DEFINIR" é um custo que nenhum fornecedor da linha vai mandar.
    if (/A DEFINIR/i.test(opcao)) faltam.push('A DEFINIR');
    const k = chave(partes[0].nome);
    const atual = porFornecedor.get(k);
    if (!atual || faltam.length < atual.length) porFornecedor.set(k, faltam);
  }
  return [...porFornecedor.values()];
}

const valoresCom = (linha, enviaram) => linha.cotacoes.filter((faltam) => faltam.every((f) => enviaram.has(f))).length;
// Linha sem nenhum fornecedor (mínimo zero) não fecha nunca.
const pronta = (linha, enviaram) => linha.minimo > 0 && valoresCom(linha, enviaram) >= linha.minimo;
const fecha = (servico, enviaram) => servico.linhas.every((l) => pronta(l, enviaram));

export function budgetDaRota({ servicos, fornecedores, principais, depara, naoEmitem = new Set() }) {
  // O compartilhado e o privativo do mesmo código são dois budgets.
  const porChave = new Map();
  for (const s of servicos) {
    const onde = classificar(s);
    if (!onde) continue;
    const k = `${s.codigo} ${onde.grupo}`;
    if (!porChave.has(k)) porChave.set(k, { codigo: s.codigo, nome: s.nome, ...onde, linhas: [] });
    porChave.get(k).linhas.push({ cotacoes: cotacoesDaLinha(s.cotacoes, naoEmitem) });
  }
  const daRota = [...porChave.values()];

  const pendentes = new Set(daRota.flatMap((s) => s.linhas.flatMap((l) => l.cotacoes.flat())));
  pendentes.delete('A DEFINIR');
  // Com menos de 3 fornecedores na tabela, a linha fecha quando todos eles mandarem.
  for (const l of daRota.flatMap((s) => s.linhas)) l.minimo = Math.min(MINIMO_DE_VALORES, valoresCom(l, pendentes));
  // Nomes da lista de principais, traduzidos para o nome usado na tabela.
  const nomesPrincipais = new Set(principais.servicos.flatMap(({ nome }) =>
    [chave(nome), ...depara.filter((d) => chave(d.controle) === chave(nome)).map((d) => chave(d.tabela))]));
  const principaisPendentes = [...pendentes].filter((p) => nomesPrincipais.has(p));

  const ninguem = new Set();
  const soPrincipais = new Set(principaisPendentes);
  const contar = (lista, quem) => lista.filter((s) => fecha(s, quem)).length;

  // Um por vez: quem fecha mais serviços; no empate, quem preenche mais valores que ainda faltam para o mínimo.
  const valoresUteis = (quem) => daRota.reduce((n, s) => n + s.linhas.reduce((m, l) => m + Math.min(l.minimo, valoresCom(l, quem)), 0), 0);
  const ordenar = (candidatos, base) => {
    const enviaram = new Set(base);
    const restam = new Set(candidatos);
    const ordem = [];
    while (restam.size) {
      let melhor = null;
      const [f0, v0] = [contar(daRota, enviaram), valoresUteis(enviaram)];
      for (const c of restam) {
        const com = new Set(enviaram).add(c);
        const ganho = { chave: c, fecha: contar(daRota, com) - f0, valores: valoresUteis(com) - v0 };
        if (!melhor || ganho.fecha > melhor.fecha || (ganho.fecha === melhor.fecha && ganho.valores > melhor.valores)) melhor = ganho;
      }
      if (!melhor.fecha && !melhor.valores) break;
      enviaram.add(melhor.chave);
      restam.delete(melhor.chave);
      ordem.push({ ...melhor, acumulado: contar(daRota, enviaram) });
    }
    return ordem;
  };
  const ficha = new Map(fornecedores.map((f) => [chave(f.fornecedor), f]));
  const detalhar = (o) => {
    const f = ficha.get(o.chave);
    const onde = cidades.map((c) => c.nome).filter((c) => daRota.some((s) => s.cidades.includes(c) && s.linhas.some((l) => l.cotacoes.some((c) => c.includes(o.chave)))));
    return { fornecedor: f?.fornecedor ?? o.chave, cidades: onde, situacao: f?.situacao ?? '', grupo: f?.grupo ?? 'Fora do controle', fecha: o.fecha, valores: o.valores, acumulado: o.acumulado };
  };
  const primeiro = ordenar(principaisPendentes, ninguem);
  const depois = ordenar([...pendentes].filter((p) => !soPrincipais.has(p)), soPrincipais);

  const linhasProntas = (lista, quem) => lista.reduce((n, s) => n + s.linhas.filter((l) => pronta(l, quem)).length, 0);
  const totais = (lista) => {
    const hoje = contar(lista, ninguem);
    const comPrincipais = contar(lista, soPrincipais);
    const comTodos = contar(lista, pendentes);
    return {
      total: lista.length, hoje, comPrincipais, comTodos, semFornecedor: lista.length - comTodos,
      faixas: { total: lista.reduce((n, s) => n + s.linhas.length, 0), hoje: linhasProntas(lista, ninguem), comPrincipais: linhasProntas(lista, soPrincipais), comTodos: linhasProntas(lista, pendentes) },
    };
  };
  const estado = (s) => (fecha(s, ninguem) ? 'fecha' : fecha(s, soPrincipais) ? 'principais' : fecha(s, pendentes) ? 'citados' : 'sem');
  const quantoFalta = (l) => l.minimo - Math.min(l.minimo, valoresCom(l, ninguem));
  // A faixa mais atrasada, entre as que têm fornecedor.
  const maisAtrasada = (s) => {
    const l = s.linhas.filter((x) => x.minimo).sort((a, b) => quantoFalta(b) - quantoFalta(a) || a.minimo - b.minimo)[0];
    return l ? { tem: l.minimo - quantoFalta(l), precisa: l.minimo } : null;
  };
  const passeios = (cidade, grupo) => totais(daRota.filter((s) => s.grupo === grupo && s.cidades[0] === cidade));
  return {
    minimo: MINIMO_DE_VALORES,
    principaisPendentes: principaisPendentes.length,
    codigosFora: new Set(servicos.map((s) => s.codigo)).size - new Set(daRota.map((s) => s.codigo)).size,
    ...totais(daRota),
    grupos: GRUPOS.map((nome) => ({ nome, ...totais(daRota.filter((s) => s.grupo === nome)) })),
    cidades: cidades.map(({ nome }) => ({ nome, compartilhados: passeios(nome, GRUPOS[1]), privativos: passeios(nome, GRUPOS[2]) })),
    primeiro: primeiro.map(detalhar),
    depois: depois.map(detalhar),
    servicos: daRota.map((s) => ({
      codigo: s.codigo, nome: s.nome, grupo: s.grupo, cidades: s.cidades, estado: estado(s),
      valores: maisAtrasada(s), faixas: s.linhas.length, prontas: linhasProntas([s], ninguem),
      faltam: s.linhas.reduce((n, l) => n + quantoFalta(l), 0),
      semNinguem: s.linhas.filter((l) => !l.minimo).length,
      menosDoMinimo: s.linhas.some((l) => l.minimo && l.minimo < MINIMO_DE_VALORES),
    })).sort((a, b) => ORDEM.indexOf(a.estado) - ORDEM.indexOf(b.estado) || a.semNinguem - b.semNinguem || a.faltam - b.faltam),
  };
}
