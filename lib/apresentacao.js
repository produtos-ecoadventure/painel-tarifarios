// Como os textos das planilhas aparecem na página. Só muda a aparência: roda depois de todas as contas.

const MINUSCULAS = new Set('de da do das dos e em no na nos nas para com sem a à às ao o os as até por pelo pela'.split(' '));
const SIGLAS = new Set(['VIP', 'AVA', 'UTV', 'SUV', 'JR']);
// Nos nomes de serviço, estas palavras são comuns: só levam maiúscula no começo.
const COMUNS = new Set('saída retorno transfer ida volta meio período dia dias inteiro piquenique café visita adicional inclusão visitando'.split(' '));

// "ZÉ BOB (VAN)" vira "Zé Bob (Van)". Nome que já tem minúsculas fica como está na planilha.
export function nomeBonito(texto, { servico = false } = {}) {
  const letras = texto.match(/\p{L}/gu) ?? [];
  if (letras.length < 3 || letras.filter((l) => l === l.toUpperCase()).length / letras.length < 0.6) return texto;
  let primeira = true;
  return texto.replace(/[\p{L}\d]+/gu, (p) => {
    const inicio = primeira;
    primeira = false;
    const baixa = p.toLowerCase();
    if (p !== p.toUpperCase()) return p;
    if (/^\d/.test(p)) return baixa; // 4x4
    if (SIGLAS.has(p) || (p.length > 1 && !/[aeiouyáàâãéêíóôõú]/i.test(p))) return p;
    if (!inicio && (MINUSCULAS.has(baixa) || (servico && COMUNS.has(baixa)))) return baixa;
    return p[0] + baixa.slice(1);
  });
}

// A planilha está em formato americano: "8/14/2026" é 14 de agosto.
export const dataBonita = (texto) => {
  const [, mes, dia, ano] = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) ?? [];
  return !ano || mes > 12 ? texto : `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
};

// Copia o painel com os textos arrumados.
export function arrumarTextos(valor) {
  if (Array.isArray(valor)) return valor.map(arrumarTextos);
  if (!valor || typeof valor !== 'object') return valor;
  return Object.fromEntries(Object.entries(valor).map(([campo, v]) => {
    if (typeof v !== 'string') return [campo, arrumarTextos(v)];
    if (campo === 'nome') return [campo, nomeBonito(v, { servico: 'codigo' in valor })];
    if (campo === 'fornecedor' || campo === 'maiorPendente') return [campo, nomeBonito(v)];
    return [campo, campo === 'previsao' ? dataBonita(v) : v];
  }));
}
