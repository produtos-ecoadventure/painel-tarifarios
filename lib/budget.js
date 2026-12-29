// Quantos serviços da Rota das Emoções já podem fechar budget, e quem destrava o resto.
import { trechos, MINIMO_DE_VALORES } from '../config/trechos.js';
import { chave, separarFornecedores, separarOpcoes } from './calculos.js';

export function trechoDoServico(nome) {
  const saida = nome.match(/(?:sa[íi]da e retorno para|saindo de)\s+(?:o\s+)?([^)]+)/i);
  const alvo = saida ? saida[1] : nome;
  let melhor = null;
  for (const t of trechos) {
    const onde = alvo.search(t.servico);
    if (onde >= 0 && (!melhor || onde < melhor.onde)) melhor = { nome: t.nome, onde };
  }
  return melhor?.nome ?? null;
}

// Cotações de uma linha, uma por fornecedor principal. Em "A + B", a cotação só vale com o valor dos dois.
function cotacoesDaLinha(celulas) {
  const porFornecedor = new Map();
  for (const opcao of celulas.flatMap(separarOpcoes)) {
    const partes = separarFornecedores(opcao);
    if (!partes.length) continue;
    const faltam = partes.filter((p) => !p.temValor).map((p) => chave(p.nome));
    // "A DEFINIR" é um custo que nenhum fornecedor da linha vai mandar.
    if (/A DEFINIR/i.test(opcao)) faltam.push('A DEFINIR');
    const k = chave(partes[0].nome);
    const atual = porFornecedor.get(k);
    if (!atual || faltam.length < atual.length) porFornecedor.set(k, faltam);
  }
  return [...porFornecedor.values()];
}

const valoresCom = (linha, enviaram) => linha.filter((faltam) => faltam.every((f) => enviaram.has(f))).length;
const fecha = (servico, enviaram) => servico.linhas.every((l) => valoresCom(l, enviaram) >= MINIMO_DE_VALORES);

export function budgetDaRota({ servicos, fornecedores, principais, depara, hospedagens }) {
  const porCodigo = new Map();
  for (const s of servicos) {
    if (!porCodigo.has(s.codigo)) porCodigo.set(s.codigo, { codigo: s.codigo, nome: s.nome, linhas: [] });
    porCodigo.get(s.codigo).linhas.push(cotacoesDaLinha(s.cotacoes));
  }
  const todos = [...porCodigo.values()].map((s) => ({ ...s, trecho: trechoDoServico(s.nome) }));
  const daRota = todos.filter((s) => s.trecho);

  const pendentes = new Set(daRota.flatMap((s) => s.linhas.flat(2)));
  pendentes.delete('A DEFINIR');
  // Nomes da lista de principais, traduzidos para o nome usado na tabela.
  const nomesPrincipais = new Set(principais.servicos.flatMap(({ nome }) =>
    [chave(nome), ...depara.filter((d) => chave(d.controle) === chave(nome)).map((d) => chave(d.tabela))]));
  const principaisPendentes = [...pendentes].filter((p) => nomesPrincipais.has(p));

  const ninguem = new Set();
  const soPrincipais = new Set(principaisPendentes);
  const contar = (lista, quem) => lista.filter((s) => fecha(s, quem)).length;

  // Um por vez: quem fecha mais serviços; no empate, quem preenche mais valores que ainda faltam para o mínimo.
  const valoresUteis = (quem) => daRota.reduce((n, s) => n + s.linhas.reduce((m, l) => m + Math.min(MINIMO_DE_VALORES, valoresCom(l, quem)), 0), 0);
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
    const onde = trechos.map((t) => t.nome).filter((t) => daRota.some((s) => s.trecho === t && s.linhas.some((l) => l.some((c) => c.includes(o.chave)))));
    return { fornecedor: f?.fornecedor ?? o.chave, trechos: onde, situacao: f?.situacao ?? '', grupo: f?.grupo ?? 'Fora do controle', fecha: o.fecha, valores: o.valores, acumulado: o.acumulado };
  };
  const primeiro = ordenar(principaisPendentes, ninguem);
  const depois = ordenar([...pendentes].filter((p) => !soPrincipais.has(p)), soPrincipais);

  const linhasProntas = (lista, quem) => lista.reduce((n, s) => n + s.linhas.filter((l) => valoresCom(l, quem) >= MINIMO_DE_VALORES).length, 0);
  const totais = (lista) => {
    const hoje = contar(lista, ninguem);
    const comPrincipais = contar(lista, soPrincipais);
    const comTodos = contar(lista, pendentes);
    return {
      total: lista.length, hoje, comPrincipais, comTodos, precisamDeNovo: lista.length - comTodos,
      faixas: { total: lista.reduce((n, s) => n + s.linhas.length, 0), hoje: linhasProntas(lista, ninguem), comPrincipais: linhasProntas(lista, soPrincipais), comTodos: linhasProntas(lista, pendentes) },
    };
  };
  const hosp = (t) => {
    const itens = hospedagens.itens.filter((h) => t.destinos.includes(h.destino));
    return { total: itens.length, recebidas: itens.filter((h) => h.recebido).length };
  };
  return {
    minimo: MINIMO_DE_VALORES,
    foraDaRota: todos.length - daRota.length,
    principaisPendentes: principaisPendentes.length,
    ...totais(daRota),
    trechos: trechos.map((t) => ({ nome: t.nome, ...totais(daRota.filter((s) => s.trecho === t.nome)), hospedagens: hosp(t) })),
    primeiro: primeiro.map(detalhar),
    depois: depois.map(detalhar),
    // Nem que todos os citados mandem: aqui falta chamar fornecedor novo.
    semSaida: daRota.filter((s) => !fecha(s, pendentes)).map((s) => ({
      codigo: s.codigo, nome: s.nome, trecho: s.trecho,
      // Faixas de pax que travam, e quantos fornecedores faltam na pior delas.
      faixas: s.linhas.filter((l) => valoresCom(l, pendentes) < MINIMO_DE_VALORES).length, deFaixas: s.linhas.length,
      faltam: Math.max(...s.linhas.map((l) => MINIMO_DE_VALORES - valoresCom(l, pendentes))),
    })),
  };
}
