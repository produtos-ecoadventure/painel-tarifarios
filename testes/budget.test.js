import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetDaRota, classificar } from '../lib/budget.js';

const onde = (nome, tipo = 'PASSE', carater = 'PVT') => { const c = classificar({ nome, tipo, carater }); return c && [c.grupo, ...c.cidades]; };

test('transfer só entra se for privativo e ligar duas das oito cidades', () => {
  const t = (nome, carater) => onde(nome, 'TRANS', carater);
  assert.deepEqual(t('Transfer São Luís - Barreirinhas (vice-versa)'), ['Transfers privativos', 'São Luís', 'Barreirinhas']);
  assert.deepEqual(t('Transfer Barra Grande - Jericoacoara – com visita à Lagoa do Paraíso'), ['Transfers privativos', 'Barra Grande', 'Jericoacoara']);
  assert.deepEqual(t('TRANSFER BARRA GRANDE / PARNAIBA / BARRA GRANDE (BATE-VOLTA)'), ['Transfers privativos', 'Barra Grande', 'Parnaíba']);
  assert.equal(t('Transfer São Luís - Barreirinhas (vice-versa)', 'COMP'), null);
  for (const fora of ['Transfer Jijoca de Jericoacoara - Barreirinhas', 'Transfer Litoral Leste - Atins', 'Transfer de chegada ou saída em Fortaleza', 'Transfer Parnaíba - Aeroporto de Cruz'])
    assert.equal(t(fora), null);
});

test('passeio entra na cidade de onde sai, compartilhado ou privativo', () => {
  assert.deepEqual(onde('Delta do Parnaíba – Canárias (saída e retorno para Jericoacoara)'), ['Passeios privativos', 'Jericoacoara']);
  assert.deepEqual(onde('Revoada dos Guarás - Saída e retorno para Atins', 'PASSE', 'COMP'), ['Passeios compartilhados', 'Atins']);
  assert.deepEqual(onde('Litoral Leste do estado do Piauí com Barra Grande – Tour Terrestre'), ['Passeios privativos', 'Parnaíba']);
  assert.deepEqual(onde('Circuito Lagoa das Emendadas'), ['Passeios privativos', 'Santo Amaro']);
  assert.equal(onde('Jericoacoara em 1 dia (saída e retorno para o Litoral Leste)'), null);
  assert.equal(onde('Lençóis Maranhenses em 1 dia (saída e retorno para Parnaíba)', 'PASSE', 'MISTO'), null);
  assert.equal(onde('Adicional para inclusão de transfer Parnaíba', 'PASSE', 'ADICIONAL'), null);
});

test('compartilhado e privativo do mesmo código são dois budgets', () => {
  const linha = (carater, ...cotacoes) => ({ codigo: 'OS-001', nome: 'City tour em Fortaleza', tipo: 'PASSE', carater, cotacoes });
  const r = calcular([linha('COMP', 'A R$ 1', 'B R$ 1', 'C R$ 1'), linha('PVT', 'A R$ 1', 'B', 'C')]);
  assert.deepEqual([r.total, r.hoje, r.comTodos], [2, 1, 2]);
  assert.deepEqual(r.servicos.map((s) => [s.grupo, s.estado, s.valores]), [['Passeios privativos', 'citados', 1], ['Passeios compartilhados', 'fecha', 3]]);
  assert.deepEqual([r.cidades.at(-1).compartilhados.hoje, r.cidades.at(-1).privativos.hoje], [1, 0]);
});

const servico = (codigo, ...linhas) => linhas.map((cotacoes) => ({ codigo, nome: 'City tour em Fortaleza', tipo: 'PASSE', carater: 'PVT', cotacoes }));
const calcular = (servicos, principais = []) => budgetDaRota({
  servicos, fornecedores: [], depara: [{ controle: 'Dona D', tabela: 'D' }],
  principais: { servicos: principais.map((nome) => ({ nome })) },
});

test('fecha só com 3 fornecedores distintos em todas as faixas', () => {
  const r = calcular([
    ...servico('OS-001', ['A R$ 1', 'B R$ 1', 'C R$ 1'], ['A R$ 1', 'B R$ 1', 'C']),
    ...servico('OS-002', ['A R$ 1', 'A R$ 2', 'B R$ 1']),
    ...servico('OS-003', ['A R$ 1 | B R$ 1', 'C R$ 1']),
  ]);
  assert.equal(r.hoje, 1);
  assert.equal(r.comTodos, 2);
  assert.deepEqual(r.servicos.filter((s) => s.estado === 'novo').map((s) => [s.codigo, s.novos]), [['OS-002', 1]]);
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
});
