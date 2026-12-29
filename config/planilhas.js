// Abas e colunas lidas. O gid é o número da aba no link da planilha (…#gid=123).
// Colunas: A = 0, B = 1… Se uma coluna mudar de lugar, ajuste aqui.
// A coluna de telefone da aba Receptivos (F) não é usada: não a acrescente, a página é pública.
export const abas = {
  servicos: { planilha: 'PLANILHA_PRIORITARIOS_ID', gid: 2008093680, codigo: 0, cotacoes: [8, 25] },
  notaFiscal: { planilha: 'PLANILHA_PRIORITARIOS_ID', gid: 595745686, fornecedor: 0, status: 2, acrescimo: 3 },
  controle: {
    planilha: 'PLANILHA_CONTROLE_ID', gid: 1732573873,
    destino: 1, fornecedor: 2, solicitacao: 6, recebido: 7, situacao: 8, previsao: 9, observacoes: 10,
  },
};
