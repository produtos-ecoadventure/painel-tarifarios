// Abas e colunas lidas. O gid é o número da aba no link da planilha (…#gid=123).
// Colunas: A = 0, B = 1… Se uma coluna mudar de lugar, ajuste aqui.
// A página é pública. Telefone, e-mail e observações (coluna K) não são lidos: não os acrescente.
export const abas = {
  servicos: { planilha: 'PLANILHA_PRIORITARIOS_ID', gid: 2008093680, codigo: 0, tipo: 2, carater: 3, nome: 4, faixa: [6, 8], cotacoes: [8, 25] },
  notaFiscal: { planilha: 'PLANILHA_PRIORITARIOS_ID', gid: 595745686, fornecedor: 0, status: 2, acrescimo: 3 },
  controle: {
    planilha: 'PLANILHA_CONTROLE_ID', gid: 1732573873,
    destino: 1, fornecedor: 2, recebido: 7, situacao: 8, previsao: 9,
  },
  hospedagens: { planilha: 'PLANILHA_CONTROLE_ID', gid: 1823557181, destino: 1, fornecedor: 2, situacao: 8, previsao: 9 },
};
