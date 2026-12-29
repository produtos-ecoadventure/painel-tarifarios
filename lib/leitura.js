// Transforma o CSV das planilhas em linhas com nome. Aqui não há regra de negócio.
const texto = (linha, i) => String(linha?.[i] ?? '').trim();

export function lerCsv(csv) {
  const linhas = [];
  let linha = [];
  let campo = '';
  let aspas = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (aspas) {
      if (ch === '"' && csv[i + 1] === '"') { campo += '"'; i++; }
      else if (ch === '"') aspas = false;
      else campo += ch;
    } else if (ch === '"') aspas = true;
    else if (ch === ',') { linha.push(campo); campo = ''; }
    else if (ch === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (ch !== '\r') campo += ch;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas;
}

export function lerServicos(linhas, col) {
  // Nome, tipo e caráter só vêm na primeira linha a que se aplicam; as de baixo repetem o código.
  const servicos = new Map();
  return linhas
    .map((l) => ({
      codigo: texto(l, col.codigo), nome: texto(l, col.nome), tipo: texto(l, col.tipo), carater: texto(l, col.carater),
      faixa: l.slice(...col.faixa).join(' ').trim(), cotacoes: l.slice(...col.cotacoes).map((c) => c.trim()).filter(Boolean),
    }))
    // Linha só com o código é sobra de formatação, não uma faixa de pax.
    .filter((s) => /^[A-Z]+-\d+$/.test(s.codigo) && (s.nome || s.carater || s.faixa || s.cotacoes.length))
    .map(({ faixa, ...s }) => {
      const antes = servicos.get(s.codigo) ?? { nome: '', tipo: '', carater: '' };
      const agora = { nome: antes.nome || s.nome.replace(/\s+/g, ' '), tipo: antes.tipo || s.tipo, carater: s.carater || antes.carater };
      servicos.set(s.codigo, agora);
      // "COMP/PVT", ou sem caráter: quem diz é a faixa.
      const carater = ['COMP', 'PVT', 'MISTO', 'ADICIONAL'].includes(agora.carater) ? agora.carater
        : /compartilhad/i.test(faixa) ? 'COMP' : /priv|pax|pessoas/i.test(faixa) ? 'PVT' : '';
      return { ...s, ...agora, carater };
    });
}

export function lerControle(linhas, col) {
  // Os títulos ficam no topo da aba; os dados começam depois da linha "Fornecedor".
  const inicio = linhas.findIndex((l) => texto(l, col.fornecedor) === 'Fornecedor' && texto(l, col.destino) === 'Destino');
  if (inicio < 0) throw new Error('Não encontrei a linha de títulos do controle. Confira config/planilhas.js.');
  return linhas.slice(inicio + 1)
    .map((l) => Object.fromEntries(
      ['destino', 'fornecedor', 'recebido', 'situacao', 'previsao'].map((c) => [c, texto(l, col[c])])))
    .filter((c) => c.fornecedor);
}

// A aba Hospedagens não tem a coluna "Tarifário recebido?": quem diz é a situação.
export function lerHospedagens(linhas, col, correcoes = []) {
  return lerControle(linhas, col).map((h) => {
    const correcao = correcoes.find((c) => c.nome === h.fornecedor && c.valeEnquanto === h.situacao);
    const situacao = correcao ? correcao.situacao : h.situacao;
    return { ...h, situacao, recebido: situacao === 'Recebido' ? 'Recebido' : 'Aguardando' };
  });
}

export function lerNotaFiscal(linhas, col) {
  return linhas
    .map((l) => ({ fornecedor: texto(l, col.fornecedor), status: texto(l, col.status), acrescimo: texto(l, col.acrescimo) }))
    .filter((n) => n.fornecedor && n.status && n.status !== 'STATUS NF');
}
