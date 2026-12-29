// Só desenha. Toda conta é feita antes, em lib/calculos.js.
const $ = (id) => document.getElementById(id);
const CLASSE = { 'Recebido': 'recebido', 'Ainda não enviou': 'falta', 'Não emite NF': 'sem-nf', 'Fora do controle': 'fora' };
const LEGENDA = { 'Recebido': 'Recebido', 'Ainda não enviou': 'Falta enviar', 'Não emite NF': 'Falta, não emite NF', 'Fora do controle': 'Sem linha no controle' };
const PRIMEIROS = 30;
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
let painel = null;
let tudo = false;
const abertas = {};

// O texto das planilhas entra sempre por textContent, nunca como HTML.
function el(tag, classe, ...filhos) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.append(...filhos.filter((f) => f != null && f !== ''));
  return e;
}
const marca = (grupo) => el('i', `m ${CLASSE[grupo]}`);
const celula = (classe, titulo, ...filhos) => {
  const td = el('td', classe, ...filhos.map((f) => (typeof f === 'number' ? String(f) : f)));
  if (titulo) td.dataset.t = titulo;
  return td;
};
const situacao = (f) => {
  const texto = el('span', '', f.situacao);
  if (f.previsao && !f.recebido) texto.append(el('small', '', `previsão ${f.previsao}`));
  return el('span', 'sit', marca(f.grupo), texto);
};

function desenharRota(id, paradas) {
  // Abre com o destino em que falta mais gente.
  const pior = [...paradas].sort((a, b) => (b.total - b.recebidos) - (a.total - a.recebidos))[0];
  if (!paradas.some((p) => p.nome === abertas[id])) abertas[id] = pior?.nome;
  const grupos = Object.keys(LEGENDA).filter((g) => paradas.some((p) => p.fornecedores.some((f) => f.grupo === g)));
  const aberta = paradas.find((p) => p.nome === abertas[id]);

  const botoes = paradas.map((p) => {
    // De baixo para cima: primeiro quem já enviou.
    const pilha = el('span', 'pilha', ...[...p.fornecedores].reverse().map((f) => marca(f.grupo)));
    pilha.setAttribute('aria-hidden', 'true');
    const b = el('button', `parada${p.naRota ? '' : ' desvio'}`, pilha, el('span', 'linha'),
      el('span', 'rotulo', el('b', '', p.nome), el('span', '', `${p.recebidos} de ${p.total}`)));
    b.type = 'button';
    b.setAttribute('aria-expanded', p === aberta);
    b.addEventListener('click', () => {
      abertas[id] = p.nome;
      desenharRota(id, paradas);
      [...$(id).querySelectorAll('.parada')][paradas.indexOf(p)].focus();
    });
    return b;
  });

  const faltam = aberta ? aberta.total - aberta.recebidos : 0;
  const titulo = !faltam ? `${aberta?.nome}: todos já enviaram` : `${aberta.nome}: ${faltam === 1 ? 'falta 1' : `faltam ${faltam}`} de ${aberta.total}`;
  const nomes = aberta && el('div', 'nomes', el('h3', '', titulo),
    el('ul', '', ...aberta.fornecedores.map((f) => el('li', '', marca(f.grupo), f.nome))));
  $(id).replaceChildren(
    el('div', 'legenda', ...grupos.map((g) => el('span', '', marca(g), LEGENDA[g]))),
    el('div', 'paradas', ...botoes), ...(nomes ? [nomes] : []));
}

function vazio(corpo, colunas) {
  const td = el('td', '', 'Nenhum fornecedor com esse filtro.');
  td.colSpan = colunas;
  corpo.replaceChildren(el('tr', '', td));
}

function desenharLista() {
  const sit = $('f-situacao').value;
  const nf = $('f-nf').value;
  const busca = semAcento($('f-texto').value.trim());
  const maior = painel.fornecedores[0]?.servicos || 1;
  const lista = painel.fornecedores.filter((f) =>
    (!sit || (sit === '!' ? f.conferir.length : sit === 'falta' ? !f.recebido : f.grupo === sit)) &&
    (!nf || (nf === '?' ? !/^(Emite|Não emite)/.test(f.notaFiscal) : f.notaFiscal.replace(/ \(.*$/, '') === nf)) &&
    (!busca || semAcento([f.fornecedor, ...f.nomesNoControle].join(' ')).includes(busca)));
  $('quantos').textContent = lista.length;
  const resto = lista.length - PRIMEIROS;
  $('mais-lista').hidden = tudo || resto <= 0;
  $('mais-lista').textContent = `Mostrar os outros ${resto}`;
  if (!lista.length) return vazio($('t-lista'), 7);
  $('t-lista').replaceChildren(...(tudo ? lista : lista.slice(0, PRIMEIROS)).map((f) => {
    const barra = el('i', f.recebido ? 'recebido' : '');
    barra.style.width = `${(78 * f.servicos) / maior}%`;
    return el('tr', '',
      celula('nome', '', f.fornecedor),
      celula('servicos', '', el('span', 'medida', barra, String(f.servicos))),
      celula('n', 'Mais Vendidos', f.maisVendidos),
      celula('', '', situacao(f)),
      celula('', 'Nota fiscal', f.notaFiscal),
      celula('n', 'Linhas com preço', `${f.linhasComValor} de ${f.linhas}`),
      celula('conferir', '', f.conferir.join('; ')));
  }));
}

function desenharPrincipais() {
  const p = painel.principais;
  const tipo = $('p-tipo').value;
  const envio = $('p-envio').value;
  const busca = semAcento($('p-texto').value.trim());
  const lista = [['hospedagens', 'Hospedagem'], ['servicos', 'Serviço']]
    .flatMap(([grupo, rotulo]) => p[grupo].itens.map((i) => ({ ...i, tipo: grupo, rotulo })))
    .filter((i) => (!tipo || i.tipo === tipo) && (!busca || semAcento(i.nome).includes(busca)) &&
      (!envio || (envio === 'ok' ? i.recebido : envio === 'fora' ? i.grupo === 'Fora do controle' : !i.recebido)));
  $('p-quantos').textContent = lista.length;
  if (!lista.length) return vazio($('p-lista'), 5);
  $('p-lista').replaceChildren(...lista.map((i) => el('tr', '',
    celula('nome', '', i.nome), celula('', '', i.rotulo), celula('', '', i.destino), celula('', '', situacao(i)), celula('conferir', '', i.conferir.join('; ')))));
}

function desenhar() {
  for (const e of document.querySelectorAll('[data-r]')) e.textContent = painel.resumo[e.dataset.r] ?? '—';
  for (const e of document.querySelectorAll('[data-p]')) {
    const [grupo, campo] = e.dataset.p.split('.');
    e.textContent = painel.principais[grupo][campo];
  }
  const hora = new Date(painel.atualizadoEm).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza' });
  $('atualizado').textContent = painel.demo ? 'Dados inventados' : `Planilhas lidas em ${hora}`;
  desenharRota('rota-geral', painel.paradas);
  desenharRota('rota-hospedagens', painel.principais.hospedagens.paradas);
  desenharRota('rota-servicos', painel.principais.servicos.paradas);
  $('t-sem').replaceChildren(...painel.semServico.map((f) => el('tr', '',
    celula('nome', '', f.fornecedor), celula('', '', f.destino), celula('', '', f.recebido ? 'Recebido' : f.situacao))));
  desenharLista();
  desenharPrincipais();
  desenharEmocoes();
}

const repetir = (n, classe) => Array.from({ length: n }, () => el('i', `m ${classe}`));
let ordemToda = false;

function linhasDeOrdem(lista, inicio) {
  return lista.map((o, i) => el('tr', '',
    celula('n ordem-n', '', inicio + i + 1), celula('nome', '', o.fornecedor), celula('conferir', '', o.trechos.join(', ')),
    // Quem já mandou o tarifário, mas sem preço nestes serviços, também está aqui.
    celula('', '', situacao({ ...o, situacao: o.grupo === 'Recebido' ? 'Recebido, sem estes valores' : o.situacao })),
    celula('n', 'Fecha', o.fecha), celula('n', 'Faixas', o.valores), celula('n', 'Total fechado', o.acumulado)));
}

function desenharEmocoes() {
  const r = painel.rota;
  for (const e of document.querySelectorAll('[data-e]')) e.textContent = e.dataset.e.split('.').reduce((o, k) => o?.[k], r) ?? '—';
  $('e-trechos').replaceChildren(...r.trechos.map((t) => {
    const pilha = el('div', 'pilha', ...repetir(t.hoje, 'recebido'), ...repetir(t.comPrincipais - t.hoje, 'cheio'),
      ...repetir(t.comTodos - t.comPrincipais, 'falta'), ...repetir(t.precisamDeNovo, 'fora'));
    pilha.setAttribute('aria-hidden', 'true');
    return el('li', '', el('span', 'via'),
      el('div', 'onde', el('b', '', t.nome), el('small', '', `${t.total} serviços`)),
      el('div', 'quanto', pilha, el('p', '', `Fecham hoje: ${t.hoje}. Com os principais: ${t.comPrincipais}. Com todos os citados: ${t.comTodos}. Hospedagens principais que já enviaram: ${t.hospedagens.recebidas} de ${t.hospedagens.total}.`)));
  }));
  const curta = 12;
  $('e-ordem').replaceChildren(...linhasDeOrdem(ordemToda ? r.primeiro : r.primeiro.slice(0, curta), 0));
  $('mais-ordem').hidden = ordemToda || r.primeiro.length <= curta;
  $('mais-ordem').textContent = `Mostrar os outros ${r.primeiro.length - curta}`;
  $('e-depois').replaceChildren(...linhasDeOrdem(r.depois.slice(0, curta), 0));
  $('e-novos').replaceChildren(...r.trechos.map((t) => {
    const lista = r.semSaida.filter((s) => s.trecho === t.nome);
    const corpo = el('tbody', '', ...lista.map((s) => el('tr', '',
      celula('nome', '', s.nome), celula('', 'Código', s.codigo), celula('n', 'Faixas travadas', `${s.faixas} de ${s.deFaixas}`), celula('n', 'Fornecedores a mais', s.faltam))));
    const cabeca = el('thead', '', el('tr', '', el('th', '', 'Serviço'), el('th', '', 'Código'), el('th', 'n', 'Faixas travadas'), el('th', 'n', 'Fornecedores a mais')));
    const d = el('details', 'novos', el('summary', '', `${t.nome}: ${lista.length} serviços`), el('table', 'lista simples', cabeca, corpo));
    return d;
  }));
}

function abrirAba(nome) {
  for (const b of document.querySelectorAll('[role="tab"]')) {
    const ativa = b.getAttribute('aria-controls') === nome;
    b.setAttribute('aria-selected', ativa);
    b.tabIndex = ativa ? 0 : -1;
    $(b.getAttribute('aria-controls')).hidden = !ativa;
  }
}
const ABAS = ['geral', 'principais', 'emocoes'];
const abaDoEndereco = () => abrirAba(ABAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'geral');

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
    avisar('Não foi possível carregar os dados. Confira a internet e toque em Atualizar.');
  } finally {
    $('atualizar').disabled = false;
  }
}

$('atualizar').addEventListener('click', carregar);
for (const id of ['f-situacao', 'f-nf']) $(id).addEventListener('change', () => { tudo = false; if (painel) desenharLista(); });
$('f-texto').addEventListener('input', () => painel && desenharLista());
$('mais-ordem').addEventListener('click', () => { ordemToda = true; desenharEmocoes(); });
$('mais-lista').addEventListener('click', () => { tudo = true; desenharLista(); });
for (const id of ['p-tipo', 'p-envio']) $(id).addEventListener('change', () => painel && desenharPrincipais());
$('p-texto').addEventListener('input', () => painel && desenharPrincipais());
for (const b of document.querySelectorAll('[role="tab"]')) {
  b.addEventListener('click', () => { history.replaceState(null, '', `#${b.getAttribute('aria-controls')}`); abaDoEndereco(); });
  b.addEventListener('keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
    const n = ABAS.indexOf(b.getAttribute('aria-controls')) + (ev.key === 'ArrowRight' ? 1 : -1);
    const outra = document.querySelector(`[aria-controls="${ABAS.at(n % ABAS.length)}"][role="tab"]`);
    outra.click();
    outra.focus();
  });
}
addEventListener('hashchange', abaDoEndereco);
abaDoEndereco();
carregar();
