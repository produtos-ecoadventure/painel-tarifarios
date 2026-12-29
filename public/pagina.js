// Só desenha. Toda conta é feita antes, em lib/calculos.js.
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

function semResultado(corpo, colunas) {
  const tr = el('tr');
  const td = el('td', '', 'Nenhum fornecedor com esse filtro.');
  td.colSpan = colunas;
  tr.append(td);
  corpo.replaceChildren(tr);
}

function desenharPrincipais() {
  const p = painel.principais;
  for (const e of document.querySelectorAll('[data-p]')) {
    const [grupo, campo] = e.dataset.p.split('.');
    e.textContent = p[grupo][campo];
  }
  for (const grupo of ['hospedagens', 'servicos']) {
    const { recebidos, faltam, foraDoControle, total } = p[grupo];
    $(`p-${grupo}`).replaceChildren(...[[recebidos, 'recebido'], [faltam - foraDoControle, 'andamento'], [foraDoControle, 'fora']]
      .filter(([n]) => n).map(([n, classe]) => {
        const b = el('i', classe);
        b.style.width = `${(100 * n) / total}%`;
        return b;
      }));
  }
  const tipo = $('p-tipo').value;
  const envio = $('p-envio').value;
  const busca = semAcento($('p-texto').value.trim());
  const lista = [['hospedagens', 'Hospedagem'], ['servicos', 'Serviço']]
    .flatMap(([grupo, rotulo]) => p[grupo].itens.map((i) => ({ ...i, tipo: grupo, rotulo })))
    .filter((i) => (!tipo || i.tipo === tipo) && (!busca || semAcento(i.nome).includes(busca)) &&
      (!envio || (envio === 'ok' ? i.recebido : envio === 'fora' ? i.grupo === 'Fora do controle' : !i.recebido)))
    .sort((a, b) => a.recebido - b.recebido || a.rotulo.localeCompare(b.rotulo, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'));
  $('p-quantos').textContent = lista.length;
  if (!lista.length) return semResultado($('p-lista'), 7);
  $('p-lista').replaceChildren(...lista.map((i) => linhaDeTabela([
    [i.nome], [i.rotulo], [i.destino], [i.recebido ? 'Sim' : 'Não'], [i.situacao, CLASSE[i.grupo]], [i.previsao], [i.conferir.join('; ')],
  ])));
}

function abrirAba(nome) {
  for (const b of document.querySelectorAll('[role="tab"]')) {
    const ativa = b.getAttribute('aria-controls') === nome;
    b.setAttribute('aria-selected', ativa);
    b.tabIndex = ativa ? 0 : -1;
    $(b.getAttribute('aria-controls')).hidden = !ativa;
  }
}
const abaDoEndereco = () => abrirAba(location.hash === '#principais' ? 'principais' : 'geral');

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
    [f.situacao, CLASSE[f.grupo]], [f.notaFiscal], [f.previsao], [`${f.linhasComValor} de ${f.linhas}`, 'junto'], [f.conferir.join('; ')],
  ])));
  if (!lista.length) semResultado($('t-lista'), 10);
}

function desenhar() {
  for (const e of document.querySelectorAll('[data-r]')) e.textContent = painel.resumo[e.dataset.r] ?? '—';
  const hora = new Date(painel.atualizadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Fortaleza' });
  $('atualizado').textContent = painel.demo ? 'Dados inventados' : `Planilhas lidas em ${hora}`;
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
  $('t-sem').replaceChildren(...painel.semServico.map((f) => linhaDeTabela([[f.fornecedor], [f.destino], [f.recebido ? 'Sim' : 'Não'], [f.situacao]])));
  desenharLista();
  desenharPrincipais();
}

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

// Se saiu uma versão nova da página, busca a nova e recarrega, uma vez só por versão.
async function trocarVersao(nova) {
  const atual = document.querySelector('meta[name="versao"]')?.content;
  if (!nova || nova === atual) return false;
  try {
    if (sessionStorage.getItem('versao') === nova) return false;
    sessionStorage.setItem('versao', nova);
  } catch { return false; }
  await fetch(location.pathname, { cache: 'reload' });
  location.reload();
  return true;
}

async function carregar() {
  $('atualizar').disabled = true;
  try {
    const r = await fetch(`./dados.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error();
    painel = await r.json();
    if (await trocarVersao(painel.versao)) return;
    avisar('');
    desenhar();
  } catch {
    avisar('Não foi possível carregar os dados. Tente atualizar de novo.');
  } finally {
    $('atualizar').disabled = false;
  }
}

$('atualizar').addEventListener('click', carregar);
for (const id of ['f-situacao', 'f-nf']) $(id).addEventListener('change', () => painel && desenharLista());
for (const id of ['p-tipo', 'p-envio']) $(id).addEventListener('change', () => painel && desenharPrincipais());
$('p-texto').addEventListener('input', () => painel && desenharPrincipais());
for (const b of document.querySelectorAll('[role="tab"]')) {
  b.addEventListener('click', () => { history.replaceState(null, '', `#${b.getAttribute('aria-controls')}`); abaDoEndereco(); });
  b.addEventListener('keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
    const outra = document.querySelector('[role="tab"][aria-selected="false"]');
    outra.click();
    outra.focus();
  });
}
addEventListener('hashchange', abaDoEndereco);
abaDoEndereco();
$('f-texto').addEventListener('input', () => painel && desenharLista());
carregar();
