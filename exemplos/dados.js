// Dados INVENTADOS, para rodar e testar sem acesso às planilhas.
const linha = (codigo, ...cotacoes) => ({ codigo, cotacoes });
export const servicos = [
  linha('MV-001', 'TÁXI AURORA R$ 100', 'VAN DO CAIS', 'LANCHA MARÉ + TÁXI AURORA R$ 60 (IDA + VOLTA)'),
  linha('MV-001', 'TAXI AURORA R$ 180 (CARRO ATÉ 6)', 'VAN DO CAIS'),
  linha('MV-002', 'VAN DO CAIS', 'BUGGY SOL R$ 300 | LANCHA MARÉ'),
  linha('OS-001', 'TÁXI AURORA R$ 90', 'TRILHA NORTE R$ 250 + GUIA ATÉ 03 PAX R$ (A DEFINIR)'),
  linha('OS-002', 'VAN DO CAIS', 'QUADRI DUNA 1.300'),
  linha('OS-003', 'TÁXI AURORA', 'BUGGY SOL R$ 420'),
  linha('AV-001'),
];
const c = (destino, fornecedor, recebido, situacao, previsao = '', observacoes = '') =>
  ({ destino, fornecedor, solicitacao: 'Solicitado', recebido, situacao, previsao, observacoes });
export const controle = [
  c('Cidade A', 'Aurora Táxi', 'Recebido', 'Recebido'),
  c('Cidade A', 'Aurora (repetido)', 'Aguardando', 'Previsto', 'jan./2027'),
  c('Cidade A', 'Van do Cais', 'Aguardando', 'Pendente (nossa ação)', '', 'Enviar a lista de serviços'),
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
export const depara = [
  { controle: 'Aurora Táxi', tabela: 'TÁXI AURORA' },
  { controle: 'Aurora (repetido)', tabela: 'TÁXI AURORA' },
];
export const correcoesNf = [{ fornecedor: 'VAN DO CAIS', status: 'NÃO EMITE', valeEnquanto: 'EMITE COM ACRÉSCIMO' }];
