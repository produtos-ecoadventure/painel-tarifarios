// Transforma as células das planilhas em linhas com nome. Aqui não há regra de negócio.
const texto = (linha, i) => String(linha?.[i] ?? '').trim();

export function lerServicos(codigos, cotacoes) {
  return codigos
    .map((linha, i) => ({
      codigo: texto(linha, 0),
      cotacoes: (cotacoes[i] ?? []).map((c) => String(c).trim()).filter(Boolean),
    }))
    .filter((s) => /^[A-Z]+-\d+$/.test(s.codigo));
}

export function lerControle(nomes, situacao) {
  return nomes
    .map((linha, i) => ({
      destino: texto(linha, 0),
      fornecedor: texto(linha, 1),
      solicitacao: texto(situacao[i], 0),
      recebido: texto(situacao[i], 1),
      situacao: texto(situacao[i], 2),
      previsao: texto(situacao[i], 3),
      observacoes: texto(situacao[i], 4),
    }))
    .filter((c) => c.fornecedor);
}

export function lerNotaFiscal(linhas) {
  return linhas
    .map((l) => ({ fornecedor: texto(l, 0), status: texto(l, 2), acrescimo: texto(l, 3) }))
    .filter((n) => n.fornecedor && n.status);
}
