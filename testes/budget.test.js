import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetDaRota, trechoDoServico } from '../lib/budget.js';

test('o serviço entra no trecho de onde sai', () => {
  assert.equal(trechoDoServico('Transfer São Luís - Barreirinhas (vice-versa)'), 'São Luís');
  assert.equal(trechoDoServico('Delta do Parnaíba – Canárias (saída e retorno para Jericoacoara)'), 'Jericoacoara');
  assert.equal(trechoDoServico('Transfer Barra Grande - Jericoacoara'), 'Jericoacoara');
  assert.equal(trechoDoServico('Jericoacoara em 1 dia (saída e retorno para Barra Grande)'), null);
  assert.equal(trechoDoServico('Passeio pelos Lençóis Piauienses'), null);
});

const servico = (codigo, ...linhas) => linhas.map((cotacoes) => ({ codigo, nome: 'City tour em Fortaleza', cotacoes }));
const calcular = (servicos, principais = []) => budgetDaRota({
  servicos, fornecedores: [], depara: [{ controle: 'Dona D', tabela: 'D' }],
  principais: { servicos: principais.map((nome) => ({ nome })) }, hospedagens: { itens: [{ destino: 'Fortaleza', recebido: true }] },
});

test('fecha só com 3 fornecedores distintos em todas as faixas', () => {
  const r = calcular([
    ...servico('OS-001', ['A R$ 1', 'B R$ 1', 'C R$ 1'], ['A R$ 1', 'B R$ 1', 'C']),
    ...servico('OS-002', ['A R$ 1', 'A R$ 2', 'B R$ 1']),
    ...servico('OS-003', ['A R$ 1 | B R$ 1', 'C R$ 1']),
  ]);
  assert.equal(r.hoje, 1);
  assert.equal(r.comTodos, 2);
  assert.deepEqual(r.semSaida.map((s) => [s.codigo, s.faltam]), [['OS-002', 1]]);
  assert.deepEqual([r.faixas.total, r.faixas.hoje], [4, 2]);
});

test('serviço composto só vale com o valor dos dois, e "a definir" não vale', () => {
  const r = calcular([...servico('OS-001', ['A R$ 1', 'B R$ 1', 'C + X R$ 5']), ...servico('OS-002', ['A R$ 1', 'B R$ 1', 'C R$ 4 + GUIA ATÉ 03 PAX R$ (A DEFINIR)'])]);
  assert.equal(r.hoje, 0);
  assert.equal(r.comTodos, 1);
});

test('a ordem começa por quem fecha mais serviços, com os principais primeiro', () => {
  const r = calcular([...servico('OS-001', ['A R$ 1', 'B R$ 1', 'D']), ...servico('OS-002', ['A R$ 1', 'B R$ 1', 'E']), ...servico('OS-003', ['A R$ 1', 'B R$ 1', 'E'])], ['Dona D']);
  assert.deepEqual(r.primeiro.map((o) => [o.fornecedor, o.fecha, o.acumulado]), [['D', 1, 1]]);
  assert.deepEqual(r.depois.map((o) => [o.fornecedor, o.fecha, o.acumulado]), [['E', 2, 3]]);
  assert.deepEqual([r.comPrincipais, r.comTodos], [1, 3]);
  assert.deepEqual(r.trechos.at(-1).hospedagens, { total: 1, recebidas: 1 });
});
