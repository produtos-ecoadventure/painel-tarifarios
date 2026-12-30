import test from 'node:test';
import assert from 'node:assert/strict';
import { arrumarTextos, dataBonita, nomeBonito } from '../lib/apresentacao.js';

test('nome todo em maiúsculas fica legível, sem estragar siglas', () => {
  const casos = {
    'ZÉ BOB (VAN)': 'Zé Bob (Van)', 'VALDIONOR (COOPJERI 4X4)': 'Valdionor (Coopjeri 4x4)', 'ELIVALDO (TÁXI PHB)': 'Elivaldo (Táxi PHB)',
    'VALE DOS LENÇÓIS': 'Vale dos Lençóis', 'JR TRANSFER': 'JR Transfer', 'NÉIA ATINS (VIP ATINS TOUR)': 'Néia Atins (VIP Atins Tour)',
    'JM Pousada bhs': 'JM Pousada bhs', 'Alan - Chico da Fia': 'Alan - Chico da Fia',
  };
  for (const [antes, depois] of Object.entries(casos)) assert.equal(nomeBonito(antes), depois);
  assert.equal(nomeBonito('PASSEIO AO CANTO DO ATINS (SAÍDA E RETORNO PARA ATINS)', { servico: true }), 'Passeio ao Canto do Atins (saída e retorno para Atins)');
});
test('data da planilha sai no formato brasileiro', () => {
  assert.equal(dataBonita('8/14/2026'), '14/08/2026');
  assert.equal(dataBonita('dez./2026'), 'dez./2026');
});
test('arrumar os textos não mexe em número, situação nem código', () => {
  const antes = { servicos: [{ codigo: 'AV-001', nome: 'CITY TOUR COM TRANSFER', faixas: 2, estado: 'fecha' }], itens: [{ fornecedor: 'ATINS VENTURES', situacao: 'Recebido', previsao: '' }] };
  assert.deepEqual(arrumarTextos(antes), { servicos: [{ codigo: 'AV-001', nome: 'City Tour com transfer', faixas: 2, estado: 'fecha' }], itens: [{ fornecedor: 'Atins Ventures', situacao: 'Recebido', previsao: '' }] });
});
