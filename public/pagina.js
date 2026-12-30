// Só desenha. Toda conta é feita antes, em lib/calculos.js.
const $ = (id) => document.getElementById(id);
const CLASSE = { 'Recebido': 'recebido', 'Ainda não enviou': 'falta', 'Não emite NF': 'sem-nf', 'Fora do controle': 'fora' };
const LEGENDA = { 'Recebido': 'Recebido', 'Ainda não enviou': 'Falta enviar', 'Não emite NF': 'Falta, não emite NF', 'Fora do controle': 'Sem linha na planilha' };
const PRIMEIROS = 30;
const ABAS = ['servicos', 'hospedagens', 'servicos-pagos', 'hospedagens-pagas', 'emocoes'];
// Endereços de versões anteriores da página.
const APELIDOS = { geral: 'servicos', principais: 'servicos-pagos' };
const estreita = matchMedia('(max-width: 1080px)');
const media = matchMedia('(max-width: 1262px)'); // até aqui cabem 14 destinos lado a lado; acima, 15
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
let painel = null;
let tudo = false;
const abertasListas = {};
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
  const texto = el('span', '', f.situacao === 'Fora do controle' ? LEGENDA[f.situacao] : f.situacao);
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
  const percurso = el('div', `paradas${estreita.matches || paradas.length > (media.matches ? 14 : 15) ? ' vertical' : ''}`, ...botoes);
  percurso.style.setProperty('--linhas', Math.ceil(paradas.length / 2));
  $(id).replaceChildren(
    el('div', 'legenda', ...grupos.map((g) => el('span', '', marca(g), LEGENDA[g]))),
    percurso, ...(nomes ? [nomes] : []));
}

function vazio(corpo, colunas, oque = 'fornecedor') {
  const td = el('td', '', `Nenhum ${oque} com esse filtro.`);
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
      celula('n', 'Com preço', `${f.linhasComValor} de ${f.linhas}`),
      celula('conferir', '', f.conferir.join('; ')));
  }));
}

// As três listas com prioridade: h (hospedagens), sp (serviços mais pagos), hp (hospedagens mais pagas).
const LISTAS = {
  h: { itens: () => painel.hospedagens.itens, colunas: 4 },
  sp: { itens: () => painel.principais.servicos.itens, colunas: 6, detalhes: true },
  hp: { itens: () => painel.principais.hospedagens.itens, colunas: 4 },
};
const semUf = (d) => d.replace(/\s*\([A-Z]{2}\)$/, '');

function desenharPorPrioridade(p) {
  const { itens, colunas, detalhes } = LISTAS[p];
  const todos = itens();
  const seletor = $(`${p}-destino`);
  const escolhido = seletor.value;
  const destinos = [...new Set(todos.map((i) => semUf(i.destino)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  seletor.replaceChildren(new Option('Todos', ''), ...destinos.map((d) => new Option(d)));
  seletor.value = destinos.includes(escolhido) ? escolhido : '';

  const envio = $(`${p}-envio`).value;
  const busca = semAcento($(`${p}-texto`).value.trim());
  const testes = {
    '': () => true, falta: (i) => !i.recebido, ok: (i) => i.recebido,
    fora: (i) => i.grupo === 'Fora do controle',
  };
  const lista = todos.filter((i) => testes[envio](i) && (!seletor.value || semUf(i.destino) === seletor.value) && (!busca || semAcento(i.nome).includes(busca)));
  $(`${p}-quantos`).textContent = lista.length;
  const limite = abertasListas[p] ? Infinity : 40;
  $(`${p}-mais`).hidden = lista.length <= limite;
  $(`${p}-mais`).textContent = `Mostrar os outros ${lista.length - limite}`;
  if (!lista.length) return vazio($(`${p}-lista`), colunas);
  $(`${p}-lista`).replaceChildren(...lista.slice(0, limite).map((i) => el('tr', '',
    celula('n', 'Prioridade', i.prioridade ?? ''), celula('nome', '', i.nome), celula('', '', semUf(i.destino)), celula('', '', situacao(i)),
    ...(detalhes ? [celula('', 'Nota fiscal', i.notaFiscal), celula('conferir', '', i.conferir.join('; '))] : []))));
}

function desenharPrioridades(p, dados) {
  const ordem = Object.keys(LEGENDA);
  const presentes = ordem.filter((g) => dados.itens.some((i) => i.grupo === g));
  $(`${p}-legenda`).replaceChildren(...presentes.map((g) => el('span', '', marca(g), LEGENDA[g])));
  $(`${p}-prioridades`).replaceChildren(...dados.prioridades.map((n) => {
    const pilha = el('div', 'pilha', ...[...n.grupos].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b)).map(marca));
    pilha.setAttribute('aria-hidden', 'true');
    return el('li', '', el('div', 'onde', el('b', '', `Prioridade ${n.prioridade}`), el('small', '', `${n.faltam === 1 ? 'falta' : 'faltam'} ${n.faltam} de ${n.total}`)), el('div', 'quanto', pilha));
  }));
}

function desenharRotas() {
  desenharRota('rota-servicos', painel.paradas);
  desenharRota('rota-hospedagens', painel.hospedagens.paradas);
  desenharRota('rota-servicos-pagos', painel.principais.servicos.paradas);
  desenharRota('rota-hospedagens-pagas', painel.principais.hospedagens.paradas);
}

function desenhar() {
  for (const e of document.querySelectorAll('[data-r]')) e.textContent = painel.resumo[e.dataset.r] ?? '—';
  for (const e of document.querySelectorAll('[data-c]')) {
    const [linha, campo] = e.dataset.c.split('.');
    const n = painel.conciliacao[linha][campo];
    const ajuste = linha !== 'planilha' && linha !== 'tabela';
    e.textContent = !ajuste ? n : n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
  }
  const dentro = (objeto, caminho) => caminho.split('.').reduce((o, k) => o?.[k], objeto) ?? '—';
  for (const e of document.querySelectorAll('[data-p]')) e.textContent = dentro(painel.principais, e.dataset.p);
  for (const e of document.querySelectorAll('[data-h]')) e.textContent = dentro(painel.hospedagens, e.dataset.h);
  const hora = new Date(painel.atualizadoEm).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza' });
  // A atualização automática atrasa, então a idade da leitura aparece quando passa de uma hora.
  const horas = Math.floor((Date.now() - new Date(painel.atualizadoEm)) / 36e5);
  const idade = horas < 1 ? '' : horas < 48 ? `, há ${horas} ${horas === 1 ? 'hora' : 'horas'}` : `, há ${Math.floor(horas / 24)} dias`;
  $('atualizado').textContent = painel.demo ? 'Dados inventados' : `Planilhas lidas em ${hora}${idade}`;
  // "falta 1", "faltam 2"
  for (const e of document.querySelectorAll('[data-falta]')) {
    const n = dentro(painel, e.dataset.falta);
    e.textContent = `${n === 1 ? 'falta' : 'faltam'} ${n}`;
  }
  desenharRotas();
  $('t-sem').replaceChildren(...painel.semServico.map((f) => el('tr', '',
    celula('nome', '', f.fornecedor), celula('', '', f.destino), celula('', '', f.recebido ? 'Recebido' : f.situacao))));
  desenharLista();
  for (const p of Object.keys(LISTAS)) desenharPorPrioridade(p);
  desenharPrioridades('sp', painel.principais.servicos);
  desenharPrioridades('hp', painel.principais.hospedagens);
  desenharEmocoes();
}

const repetir = (n, classe) => Array.from({ length: n }, () => el('i', `m ${classe}`));
let ordemToda = false;

function linhasDeOrdem(lista, inicio) {
  return lista.map((o, i) => el('tr', '',
    celula('n ordem-n', '', inicio + i + 1), celula('nome', '', o.fornecedor), celula('conferir', '', o.cidades.join(', ')),
    // Quem já mandou o tarifário, mas sem preço nestes serviços, também está aqui.
    celula('', '', situacao({ ...o, situacao: o.grupo === 'Recebido' ? 'Recebido, sem estes valores' : o.situacao })),
    celula('n', 'Fecha', o.fecha), celula('n', 'Faixas', o.valores), celula('n', 'Total fechado', o.acumulado)));
}

// Um quadrado por serviço, do que já fecha ao que não tem fornecedor.
function pilhaDeBudget(t) {
  const pilha = el('div', 'pilha', ...repetir(t.hoje, 'recebido'), ...repetir(t.comPrincipais - t.hoje, 'cheio'),
    ...repetir(t.comTodos - t.comPrincipais, 'falta'), ...repetir(t.semFornecedor, 'fora'));
  pilha.setAttribute('aria-hidden', 'true');
  return pilha;
}

const BUDGET = {
  fecha: ['recebido', () => 'Já fecha'],
  principais: ['cheio', () => 'Fecha se os mais pagos mandarem'],
  citados: ['falta', () => 'Fecha se todos os citados mandarem'],
  sem: ['fora', (s) => (s.semNinguem === s.faixas ? 'Sem fornecedor' : `Sem fornecedor em ${s.semNinguem} de ${s.faixas} faixas`)],
};
function desenharServicosDaRota() {
  const estado = $('e-estado').value;
  const grupo = $('e-grupo').value;
  const cidade = $('e-cidade').value;
  const busca = semAcento($('e-texto').value.trim());
  const testes = { '': () => true, aberto: (s) => s.estado !== 'fecha', menos: (s) => s.menosDoMinimo && s.estado !== 'sem', cobrar: (s) => ['principais', 'citados'].includes(s.estado) };
  const lista = painel.rota.servicos.filter((s) => (testes[estado] ?? ((x) => x.estado === estado))(s)
    && (!grupo || s.grupo === grupo) && (!cidade || s.cidades.includes(cidade)) && (!busca || semAcento(`${s.codigo} ${s.nome}`).includes(busca)));
  $('e-quantos').textContent = lista.length;
  const limite = abertasListas.e ? Infinity : PRIMEIROS;
  $('e-mais').hidden = lista.length <= limite;
  $('e-mais').textContent = `Mostrar os outros ${lista.length - limite}`;
  if (!lista.length) return vazio($('e-lista'), 6, 'serviço');
  $('e-lista').replaceChildren(...lista.slice(0, limite).map((s) => {
    const [classe, texto] = BUDGET[s.estado];
    return el('tr', '', celula('nome', '', s.nome, el('small', '', s.codigo)), celula('', '', s.grupo.replace(/^(\S+)s (\S+)s$/, '$1 $2')),
      celula('', '', s.cidades.join(' – ')), celula('n', 'Valores', s.valores ? `${s.valores.tem} de ${s.valores.precisa}` : '—'), celula('n', 'Faixas prontas', `${s.prontas} de ${s.faixas}`),
      celula('', '', el('span', 'sit', el('i', `m ${classe}`), el('span', '', texto(s), s.menosDoMinimo && s.estado !== 'sem' ? el('small', '', 'alguma faixa tem menos de 3 na tabela') : null))));
  }));
}

function desenharEmocoes() {
  const r = painel.rota;
  for (const e of document.querySelectorAll('[data-e]')) e.textContent = e.dataset.e.split('.').reduce((o, k) => o?.[k], r) ?? '—';
  $('e-grupos').replaceChildren(...r.grupos.map((g) => el('li', '',
    el('div', 'onde', el('b', '', g.nome), el('small', '', `fecham ${g.hoje} de ${g.total}`)), el('div', 'quanto', pilhaDeBudget(g)))));
  $('e-cidades').replaceChildren(...r.cidades.map((c) => el('li', '', el('span', 'via'), el('div', 'onde', el('b', '', c.nome)),
    el('div', 'quanto', ...[['Compartilhados', c.compartilhados], ['Privativos', c.privativos]].map(([nome, t]) =>
      el('div', 'par', el('span', '', nome, el('small', '', t.total ? `fecham ${t.hoje} de ${t.total}` : 'nenhum na tabela')), pilhaDeBudget(t)))))));
  if ($('e-cidade').options.length === 1) $('e-cidade').append(...r.cidades.map((c) => new Option(c.nome)));
  desenharServicosDaRota();
  const curta = 12;
  $('e-ordem').replaceChildren(...linhasDeOrdem(ordemToda ? r.primeiro : r.primeiro.slice(0, curta), 0));
  $('mais-ordem').hidden = ordemToda || r.primeiro.length <= curta;
  $('mais-ordem').textContent = `Mostrar os outros ${r.primeiro.length - curta}`;
  $('e-depois').replaceChildren(...linhasDeOrdem(r.depois.slice(0, curta), 0));
}

function abrirAba(nome) {
  for (const b of document.querySelectorAll('[role="tab"]')) {
    const ativa = b.getAttribute('aria-controls') === nome;
    b.setAttribute('aria-selected', ativa);
    b.tabIndex = ativa ? 0 : -1;
    $(b.getAttribute('aria-controls')).hidden = !ativa;
    // No celular as abas deslizam: traz a aberta para a vista.
    if (ativa) b.parentElement.scrollLeft = b.offsetLeft - 40;
  }
}
const abaDoEndereco = () => {
  const pedida = location.hash.slice(1);
  const aba = APELIDOS[pedida] ?? pedida;
  abrirAba(ABAS.includes(aba) ? aba : ABAS[0]);
};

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
    avisar('Não foi possível carregar os dados. Confira a internet e toque em Recarregar.');
  } finally {
    $('atualizar').disabled = false;
  }
}

$('atualizar').addEventListener('click', carregar);
for (const id of ['f-situacao', 'f-nf']) $(id).addEventListener('change', () => { tudo = false; if (painel) desenharLista(); });
$('f-texto').addEventListener('input', () => painel && desenharLista());
$('mais-ordem').addEventListener('click', () => { ordemToda = true; desenharEmocoes(); });
for (const id of ['e-estado', 'e-grupo', 'e-cidade']) $(id).addEventListener('change', () => { abertasListas.e = false; if (painel) desenharServicosDaRota(); });
$('e-texto').addEventListener('input', () => painel && desenharServicosDaRota());
$('e-mais').addEventListener('click', () => { abertasListas.e = true; desenharServicosDaRota(); });
$('mais-lista').addEventListener('click', () => { tudo = true; desenharLista(); });
for (const p of Object.keys(LISTAS)) {
  for (const c of ['envio', 'destino']) $(`${p}-${c}`).addEventListener('change', () => { abertasListas[p] = false; if (painel) desenharPorPrioridade(p); });
  $(`${p}-texto`).addEventListener('input', () => painel && desenharPorPrioridade(p));
  $(`${p}-mais`).addEventListener('click', () => { abertasListas[p] = true; desenharPorPrioridade(p); });
}
for (const m of [estreita, media]) m.addEventListener('change', () => painel && desenharRotas());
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
