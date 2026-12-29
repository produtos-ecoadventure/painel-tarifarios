// Dados INVENTADOS, para rodar e testar sem acesso às planilhas.
const NOMES = {
  'MV-001': 'Transfer São Luís - Barreirinhas', 'MV-002': 'Passeio de lancha (saída e retorno para Parnaíba)', 'OS-001': 'Trilha em Santo Amaro',
  'OS-002': 'Transfer Fortaleza - Jericoacoara', 'OS-003': 'Passeio em Jericoacoara (saída e retorno para Barra Grande)', 'AV-001': 'City tour em Fortaleza',
};
const linha = (codigo, ...cotacoes) => ({ codigo, nome: NOMES[codigo], tipo: /^Transfer/.test(NOMES[codigo]) ? 'TRANS' : 'PASSE', carater: codigo === 'AV-001' ? 'COMP' : 'PVT', cotacoes });
export const servicos = [
  linha('MV-001', 'TÁXI AURORA R$ 100', 'VAN DO CAIS', 'LANCHA MARÉ + TÁXI AURORA R$ 60 (IDA + VOLTA)'),
  linha('MV-001', 'TAXI AURORA R$ 180 (CARRO ATÉ 6)', 'VAN DO CAIS'),
  linha('MV-002', 'VAN DO CAIS', 'BUGGY SOL R$ 300 | LANCHA MARÉ'),
  linha('OS-001', 'TÁXI AURORA R$ 90', 'TRILHA NORTE R$ 250 + GUIA ATÉ 03 PAX R$ (A DEFINIR)'),
  linha('OS-002', 'VAN DO CAIS', 'QUADRI DUNA 1.300'),
  linha('OS-003', 'TÁXI AURORA', 'BUGGY SOL R$ 420'),
  linha('AV-001'),
];
const c = (destino, fornecedor, recebido, situacao, previsao = '') =>
  ({ destino, fornecedor, recebido, situacao, previsao });
export const controle = [
  c('Cidade A', 'Aurora Táxi', 'Recebido', 'Recebido'),
  c('Cidade A', 'Aurora (repetido)', 'Aguardando', 'Previsto', 'jan./2027'),
  c('Cidade A', 'Van do Cais', 'Aguardando', 'Pendente (nossa ação)'),
  c('Cidade B', 'Buggy Sol', 'Aguardando', 'Não emite NF'),
  c('Cidade B', 'Trilha Norte', 'Aguardando', 'Não emite NF'),
  c('Cidade B', 'Lancha Maré', 'Recebido', 'Recebido'),
  c('Cidade C', 'Guia Horizonte', 'Aguardando', ''),
];
export const notaFiscal = [
  { fornecedor: 'TÁXI AURORA', status: 'EMITE COM ACRÉSCIMO', acrescimo: '10%' },
  { fornecedor: 'VAN DO CAIS', status: 'EMITE COM ACRÉSCIMO', acrescimo: '7%' },
  { fornecedor: 'BUGGY SOL', status: 'EMITE', acrescimo: '' },
  { fornecedor: 'TRILHA NORTE', status: 'SEM INFORMAÇÃO', acrescimo: '' },
];
const h = (destino, fornecedor, situacao = '') =>
  ({ destino, fornecedor, situacao, previsao: '', recebido: situacao === 'Recebido' ? 'Recebido' : 'Aguardando' });
export const hospedagens = [
  h('Cidade A', 'Pousada Brisa', 'Recebido'),
  h('Cidade A', 'Hotel Farol'),
  h('Cidade B', 'Pousada Coral'),
];
export const principais = {
  hospedagens: [{ nome: 'Hotel Farol', prioridade: 1 }, { nome: 'Pousada Brisa', prioridade: 2 }, { nome: 'Vila Areal', prioridade: 1, semLinha: true }],
  servicos: [{ nome: 'Aurora Táxi', prioridade: 1 }, { nome: 'Buggy Sol', prioridade: 2 }, { nome: 'Guia Horizonte', prioridade: 3 }],
};
export const depara = [
  { controle: 'Aurora Táxi', tabela: 'TÁXI AURORA' },
  { controle: 'Aurora (repetido)', tabela: 'TÁXI AURORA' },
];
export const correcoesNf = [{ fornecedor: 'VAN DO CAIS', status: 'NÃO EMITE', valeEnquanto: 'EMITE COM ACRÉSCIMO' }];
