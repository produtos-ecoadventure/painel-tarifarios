import test from 'node:test';
import assert from 'node:assert/strict';
import * as exemplo from '../exemplos/dados.js';
import { chave, montarPainel, porParada, separarFornecedores } from '../lib/calculos.js';
import { lerCsv, lerServicos, lerControle, lerHospedagens } from '../lib/leitura.js';
import { abas } from '../config/planilhas.js';
import { depara } from '../config/depara.js';
import * as principais from '../config/principais.js';

// Os testes das regras usam todo mundo; o corte de quem não emite nota tem o seu próprio teste.
const p = montarPainel({ ...exemplo, incluirQuemNaoEmite: true });
const f = (nome) => p.fornecedores.find((x) => x.fornecedor === nome);

test('separa serviços compostos sem quebrar o que está entre parênteses', () => {
  assert.deepEqual(separarFornecedores('A R$ 1.260 + B R$ 160 (IDA + VOLTA) | C').map((x) => x.nome), ['A', 'B', 'C']);
  assert.deepEqual(separarFornecedores('A R$ 945+ B').map((x) => x.nome), ['A', 'B']);
});
test('observação na célula não vira fornecedor, e a variação do nome é a mesma pessoa', () => {
  const lidos = separarFornecedores('CÁSSIO MEDEIROS R$ 1 (Meio período)\n  Valor de um quadriciclo *Não incluso o do guia, precisa ser pago pelo cliente*');
  assert.deepEqual(lidos, [{ nome: 'CÁSSIO MEDEIROS (QUADRI SANTO AMARO)', temValor: true }]);
});
test('vaga de fornecedor a definir não é fornecedor', () => {
  assert.deepEqual(separarFornecedores('GUIA BILÍNGUE (FORNECEDOR A DEFINIR) R$ 1'), []);
});
test('valor a definir e custo de guia não contam', () => {
  assert.deepEqual(separarFornecedores('A R$ (A DEFINIR) + GUIA ATÉ 03 PAX R$ 50 = R$ 90'), [{ nome: 'A', temValor: false }]);
});
test('conta cada serviço uma vez e junta grafias com e sem acento', () => {
  assert.equal(f('TÁXI AURORA').servicos, 3);
  assert.equal(f('TÁXI AURORA').linhas, 4);
  assert.equal(f('TÁXI AURORA').maisVendidos, 1);
  assert.equal(f('TAXI AURORA'), undefined);
});
test('com linhas repetidas no controle, vale a mais avançada', () => {
  assert.equal(f('TÁXI AURORA').recebido, true);
  assert.deepEqual(f('TÁXI AURORA').conferir, ['Aparece 2 vezes na planilha de solicitação']);
});
test('fornecedor sem linha no controle fica fora do controle', () => {
  assert.equal(f('QUADRI DUNA').grupo, 'Fora do controle');
  assert.equal(f('QUADRI DUNA').linhasComValor, 1);
});
test('nota fiscal: acréscimo, correção confirmada, contradição e falta de informação', () => {
  assert.equal(f('TÁXI AURORA').notaFiscal, 'Emite com acréscimo (10%)');
  assert.equal(f('VAN DO CAIS').notaFiscal, 'Não emite');
  assert.equal(f('BUGGY SOL').grupo, 'Ainda não enviou');
  assert.ok(f('BUGGY SOL').conferir.includes('A planilha de solicitação diz “Não emite NF”, mas o fornecedor emite'));
  assert.equal(f('TRILHA NORTE').notaFiscal, 'Não emite');
});
test('a correção de nota fiscal some quando a planilha muda', () => {
  const notaFiscal = exemplo.notaFiscal.map((n) => (n.fornecedor === 'VAN DO CAIS' ? { ...n, status: 'EMITE' } : n));
  const novo = montarPainel({ ...exemplo, notaFiscal, incluirQuemNaoEmite: true });
  assert.equal(novo.fornecedores.find((x) => x.fornecedor === 'VAN DO CAIS').notaFiscal, 'Emite');
});
test('resumo e listas', () => {
  assert.equal(p.resumo.servicosTotal, 6);
  assert.equal(p.resumo.servicosCobertos, 4);
  assert.equal(p.resumo.controleRecebidos, 2);
  assert.deepEqual(p.semServico.map((x) => x.fornecedor), ['Guia Horizonte']);
});
test('lê CSV com aspas, vírgulas e quebras de linha dentro da célula', () => {
  assert.deepEqual(lerCsv('a,"b, ""c""\nd",\r\n,,x'), [['a', 'b, "c"\nd', ''], ['', '', 'x']]);
});
test('lê as abas pelas colunas configuradas e descarta telefone e observações', () => {
  const col = { codigo: 0, tipo: 1, carater: 2, nome: 3, faixa: [4, 5], cotacoes: [5, 8] };
  const lidos = lerServicos([['TÍTULO'], ['MV-001', 'PASSE', 'COMP', 'x', '', ' A ', '', 'B'], ['MV-001', '', 'PVT', '', 'Até 3 pax', 'C'], ['MV-001', '', '', '', 'Até 5 pax'], ['MV-001'],
    ['MV-002', 'PASSE', 'COMP/PVT', 'y', 'Compartilhado'], ['MV-002', '', '', '', 'Mínimo de 65 pessoas']], col);
  assert.deepEqual(lidos[0], { codigo: 'MV-001', nome: 'x', tipo: 'PASSE', carater: 'COMP', cotacoes: ['A', 'B'] });
  assert.deepEqual(lidos.map((s) => [s.nome, s.carater]), [['x', 'COMP'], ['x', 'PVT'], ['x', 'PVT'], ['y', 'COMP'], ['y', 'PVT']]);
  const linha = ['1', 'Cidade', 'Fulano', '', '', '00 0000-0000', 'Solicitado', 'Recebido', 'Recebido', '', 'quer reunião'];
  const lido = lerControle([['Título'], ['Rota', 'Destino', 'Fornecedor'], linha], abas.controle);
  assert.equal(lido[0].fornecedor, 'Fulano');
  assert.doesNotMatch(JSON.stringify(lido), /0000|reunião/);
  assert.throws(() => lerControle([linha], abas.controle), /títulos/);
});
test('principais: conta quem falta, com ou sem linha no controle', () => {
  const { itens, paradas, prioridades, ...n } = p.principais.hospedagens;
  assert.deepEqual(n, { total: 3, recebidos: 1, faltam: 2, foraDoControle: 1 });
  assert.deepEqual(prioridades.map((x) => [x.prioridade, x.total, x.faltam]), [[1, 2, 2], [2, 1, 0], [3, 0, 0]]);
  assert.deepEqual(itens.map((i) => [i.nome, i.situacao]), [
    ['Hotel Farol', 'Aguardando'], ['Vila Areal', 'Fora do controle'], ['Pousada Brisa', 'Recebido']]);
});
test('hospedagens: todas do controle, com as mais pagas na frente', () => {
  const { itens, paradas, ...n } = p.hospedagens;
  assert.deepEqual(n, { total: 3, recebidos: 1, faltam: 2, maisPagasQueFaltam: 1 });
  assert.deepEqual(itens.map((i) => [i.nome, i.prioridade]), [['Hotel Farol', 1], ['Pousada Brisa', 2], ['Pousada Coral', null]]);
});
test('principais de serviços usam a situação já cruzada com a nota fiscal', () => {
  const s = Object.fromEntries(p.principais.servicos.itens.map((i) => [i.nome, i]));
  assert.equal(s['Aurora Táxi'].recebido, true);
  assert.equal(s['Buggy Sol'].situacao, 'Aguardando');
});
test('paradas seguem a ordem da rota e somam todas as linhas', () => {
  const linha = (nome, destino, recebido) => ({ nome, destino, recebido, situacao: '', grupo: recebido ? 'Recebido' : 'Ainda não enviou' });
  const paradas = porParada([linha('A', 'Teresina', false), linha('B', 'Parnaíba', true), linha('C', 'São Luís', false), linha('D', 'Parnaíba', false), linha('E', 'Tutóia (MA)', false), linha('F', '', false)]);
  assert.deepEqual(paradas.map((x) => x.nome), ['São Luís', 'Tutóia', 'Parnaíba', 'Teresina', 'Sem linha na planilha']);
  assert.deepEqual(paradas[2].fornecedores.map((x) => x.nome), ['D', 'B']);
  assert.equal(p.paradas.reduce((n, x) => n + x.total, 0), p.resumo.controleTotal);
  assert.equal(p.paradas.reduce((n, x) => n + x.recebidos, 0), p.resumo.controleRecebidos);
});
test('a lista de principais não tem nome repetido nem valor', () => {
  for (const lista of [principais.hospedagens, principais.servicos]) {
    assert.equal(new Set(lista.map((i) => i.nome)).size, lista.length);
    for (const i of lista) assert.deepEqual(Object.keys(i).filter((k) => !['nome', 'prioridade', 'semLinha'].includes(k)), []);
    for (const i of lista) assert.ok([1, 2, 3].includes(i.prioridade), i.nome);
  }
});
test('hospedagens: só conta como recebida a que a planilha diz "Recebido"', () => {
  const linha = (nome, solicitacao, situacao) => ['', 'Atins', nome, '', '', '', '', solicitacao, situacao];
  const ler = (...linhas) => lerHospedagens([['Rota', 'Destino', 'Fornecedor'], ...linhas], abas.hospedagens);
  assert.deepEqual(ler(linha('Vila', 'A confirmar', 'Recebido'), linha('Outra', 'A confirmar', '')).map((h) => h.recebido), ['Recebido', 'Aguardando']);
  assert.equal(ler(linha('Vila', 'Solicitado', 'Sem previsão'))[0].recebido, 'Aguardando');
});
test('quem está sem situação no controle conta como aguardando', () => {
  const f = p.semServico.find((x) => x.fornecedor === 'Guia Horizonte');
  assert.equal(f.situacao, 'Aguardando');
  assert.doesNotMatch(JSON.stringify(p), /Sem situação|a confirmar/i);
});
test('a conta entre a planilha e a tabela fecha nas duas colunas', () => {
  const { tabela, ...parcelas } = p.conciliacao;
  for (const campo of ['total', 'recebidos'])
    assert.equal(Object.values(parcelas).reduce((n, x) => n + x[campo], 0), tabela[campo]);
  assert.equal(tabela.total, p.resumo.fornecedoresTotal);
});
test('de-para sem ligação repetida', () => {
  const vistos = depara.map((d) => d.controle);
  assert.equal(new Set(vistos).size, vistos.length);
});

test('quem não emite nota fiscal some de todas as abas, e a conta continua fechando', () => {
  const { naoEmitem, ...n } = montarPainel(exemplo);
  const nomes = n.fornecedores.map((f) => f.fornecedor);
  for (const fora of ['VAN DO CAIS', 'TRILHA NORTE']) assert.ok(!nomes.includes(fora));
  // Buggy Sol: o controle diz que não emite, mas a aba Fornecedores diz que emite. Fica.
  assert.ok(nomes.includes('BUGGY SOL'));
  assert.ok(naoEmitem.has(chave('Van do Cais')) && naoEmitem.has(chave('TRILHA NORTE')));
  assert.doesNotMatch(JSON.stringify(n), /Van do Cais|Trilha Norte/i);
  const { tabela, ...parcelas } = n.conciliacao;
  for (const campo of ['total', 'recebidos']) assert.equal(Object.values(parcelas).reduce((s, x) => s + x[campo], 0), tabela[campo]);
  assert.ok(n.fornecedores.every((f) => f.situacao !== 'Não emite NF' && f.notaFiscal !== 'Não emite'));
});

test('quem a equipe tirou da página some das abas e do budget, e a conta fecha', () => {
  const { naoEmitem, ...n } = montarPainel({ ...exemplo, foraDaPagina: ['BUGGY SOL'], incluirQuemNaoEmite: true });
  assert.ok(naoEmitem.has('BUGGY SOL'));
  assert.ok(!n.fornecedores.some((f) => f.fornecedor === 'BUGGY SOL'));
  assert.equal(n.fornecedores.length, p.fornecedores.length - 1);
});
