// Só desenha. Toda conta é feita no servidor, em lib/calculos.js.
const $ = (id) => document.getElementById(id);
const CLASSE = { 'Recebido': 'recebido', 'Ainda não enviou': 'andamento', 'Não emite NF': 'sem-nf', 'Fora do controle': 'fora' };
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
let painel = null;

// O texto das planilhas entra sempre por textContent, nunca como HTML.
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto != null) e.textContent = texto;
  return e;
}

function barras(caixa, itens) {
  const max = Math.max(1, ...itens.map((i) => i.partes.reduce((s, p) => s + p.n, 0)));
  const dica = el('div', 'dica');
  dica.hidden = true;
  const linhas = itens.map((i) => {
    const linha = el('div', 'barra');
    const nome = el('div', 'nome', i.nome);
    if (i.sub) nome.append(el('small', '', i.sub));
    const trilho = el('div', 'trilho');
    for (const p of i.partes.filter((x) => x.n)) {
      const b = el('i', p.classe);
      b.style.width = `${(100 * p.n) / max}%`;
      trilho.append(b);
    }
    linha.append(nome, trilho, el('div', 'valor', i.valor));
    const mostrar = (ev) => {
      dica.textContent = i.dica;
      dica.hidden = false;
      const c = caixa.getBoundingClientRect();
      const y = ev.clientY - c.top;
      dica.style.left = `${Math.max(0, Math.min(ev.clientX - c.left + 12, c.width - dica.offsetWidth))}px`;
      dica.style.top = `${y + 16 + dica.offsetHeight > c.height ? Math.max(0, y - dica.offsetHeight - 10) : y + 16}px`;
    };
    linha.addEventListener('pointermove', mostrar);
    linha.addEventListener('pointerdown', mostrar);
    linha.addEventListener('pointerleave', () => { dica.hidden = true; });
    return linha;
  });
  caixa.replaceChildren(...linhas, dica);
}

function linhaDeTabela(celulas) {
  const tr = el('tr');
  for (const [texto, classe] of celulas) {
    const simples = !classe || classe === 'n' || classe === 'junto';
    const td = el('td', simples ? classe : '');
    if (!simples) td.append(el('span', `ponto ${classe}`, texto));
    else td.textContent = texto;
    tr.append(td);
  }
  return tr;
}

function desenharLista() {
  const sit = $('f-situacao').value;
  const nf = $('f-nf').value;
  const busca = semAcento($('f-texto').value.trim());
  const lista = painel.fornecedores.filter((f) =>
    (!sit || (sit === '!' ? f.conferir.length : f.grupo === sit)) &&
    (!nf || (nf === '?' ? !/^(Emite|Não emite)/.test(f.notaFiscal) : f.notaFiscal.replace(/ \(.*$/, '') === nf)) &&
    (!busca || semAcento([f.fornecedor, ...f.nomesNoControle].join(' ')).includes(busca)));
  $('quantos').textContent = lista.length;
  $('t-lista').replaceChildren(...lista.map((f) => linhaDeTabela([
    [f.posicao, 'n'], [f.fornecedor], [f.servicos, 'n'], [f.maisVendidos, 'n'], [f.recebido ? 'Sim' : 'Não'],
    [f.situacao, CLASSE[f.grupo]], [f.notaFiscal], [f.previsao], [`${f.linhasComValor} de ${f.linhas}`, 'junto'], [f.observacoes], [f.conferir.join('; ')],
  ])));
  if (!lista.length) {
    const td = el('td', '', 'Nenhum fornecedor com esse filtro.');
    td.colSpan = 11;
    $('t-lista').append(el('tr'));
    $('t-lista').lastChild.append(td);
  }
}

function desenhar() {
  for (const e of document.querySelectorAll('[data-r]')) e.textContent = painel.resumo[e.dataset.r] ?? '—';
  const hora = new Date(painel.atualizadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('atualizado').textContent = painel.demo ? 'Dados inventados' : `Lido das planilhas às ${hora}`;
  barras($('g-ranking'), painel.fornecedores.slice(0, 20).map((f) => ({
    nome: f.fornecedor, sub: f.situacao, valor: f.servicos, partes: [{ n: f.servicos, classe: CLASSE[f.grupo] }],
    dica: `${f.fornecedor}\n${f.servicos} serviços, ${f.maisVendidos} Mais Vendidos\nSituação: ${f.situacao}\nNota fiscal: ${f.notaFiscal}\nLinhas com valor: ${f.linhasComValor} de ${f.linhas}`,
  })));
  const cor = { 'Recebido': 'recebido', 'Não emite NF': 'sem-nf', 'Sem situação': 'fora' };
  barras($('g-situacao'), painel.porSituacao.map((s) => ({
    nome: s.nome, valor: s.total, partes: [{ n: s.total, classe: cor[s.nome] ?? 'andamento' }], dica: `${s.nome}: ${s.total} linhas`,
  })));
  barras($('g-destino'), painel.porDestino.map((d) => ({
    nome: d.nome, valor: `${d.recebidos} de ${d.total}`,
    partes: [{ n: d.recebidos, classe: 'recebido' }, { n: d.total - d.recebidos, classe: 'fora' }],
    dica: `${d.nome}\nRecebidos: ${d.recebidos}\nFaltam: ${d.total - d.recebidos}`,
  })));
  $('t-sem').replaceChildren(...painel.semServico.map((f) => linhaDeTabela([[f.fornecedor], [f.destino], [f.recebido ? 'Sim' : 'Não'], [f.situacao], [f.observacoes]])));
  desenharLista();
}

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

async function carregar() {
  $('atualizar').disabled = true;
  try {
    const r = await fetch('/api/dados');
    const corpo = await r.json();
    $('entrada').hidden = r.status !== 401;
    $('painel').hidden = r.status === 401;
    if (r.status === 401) return $('senha').focus();
    if (!r.ok) return avisar(corpo.erro);
    painel = corpo;
    avisar('');
    desenhar();
  } catch {
    $('painel').hidden = false;
    avisar('Sem conexão com o servidor. Tente atualizar de novo.');
  } finally {
    $('atualizar').disabled = false;
  }
}

$('form-senha').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('erro-senha').textContent = '';
  try {
    const r = await fetch('/api/sessao', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha: $('senha').value }),
    });
    if (!r.ok) { $('erro-senha').textContent = (await r.json()).erro; return; }
    $('senha').value = '';
    await carregar();
  } catch { $('erro-senha').textContent = 'Sem conexão com o servidor.'; }
});
$('atualizar').addEventListener('click', carregar);
$('sair').addEventListener('click', async () => { await fetch('/api/sessao', { method: 'DELETE' }); location.reload(); });
for (const id of ['f-situacao', 'f-nf']) $(id).addEventListener('change', () => painel && desenharLista());
$('f-texto').addEventListener('input', () => painel && desenharLista());
carregar();
