'use strict';
const API = 'https://n8n.osecretario.com/webhook/m9-crm', TZ = 'America/Sao_Paulo', EXEMPLO = /[#&]exemplo\b/.test(location.hash);
const $ = id => document.getElementById(id);
// Todo texto entra como texto, nunca como código da página.
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(typeof a === 'string' ? { class: a } : a)) { if (v == null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...f.flat().filter(x => x != null && x !== false)); return e; };
const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const x of d) { const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', x); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); } return s; };
const logo = () => { const s = svg(['M196 230H884A46 46 0 0 1 930 276V804A46 46 0 0 1 884 850H196A46 46 0 0 1 150 804V276A46 46 0 0 1 196 230Z', 'M150 346H930M277 734V450L394 615 511 450V734', 'M803 540A90 90 0 1 1 623 540A90 90 0 1 1 803 540A196 196 0 0 1 631 734']); s.setAttribute('viewBox', '136 216 808 648'); for (const p of s.children) p.setAttribute('stroke-width', '30'); return s; };
const IC = { hoje: ['M4 11l8-7 8 7v9h-5v-6H9v6H4z'], conversas: ['M4 5h16v11H10l-5 4v-4H4z'], clientes: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.8 3.500 2.800 3.500 5.500'], mais: ['M4 7h16M4 12h16M4 17h16'] };
const guarda = (k, v) => { try { if (v == null) localStorage.removeItem('m9crm_' + k); else localStorage.setItem('m9crm_' + k, v); } catch (e) {} }, le = k => { try { return localStorage.getItem('m9crm_' + k) || ''; } catch (e) { return ''; } };

// Etapas, pacotes e próximos passos
const ETAPAS = [['contato', 'Contato'], ['conversa', 'Conversando'], ['proposta', 'Proposta'], ['fechado', 'Fechado'], ['desenvolvimento', 'Fazendo o site'], ['revisao', 'Em revisão'], ['entregue', 'Entregue'], ['perdido', 'Não avançou']], ORD = Object.fromEntries(ETAPAS.map((e, i) => [e[0], i])), nomeE = e => ETAPAS[ORD[e]]?.[1] || 'Contato';
const PAC = { one_page: ['One Page'], business: ['Business Site'], plus: ['Plus Site'], signature: ['Signature Site'], outro: ['Outro'] };
// Os preços vêm do servidor, depois da senha.
const preco = p => (D.pacotes || {})[p]?.[promo() ? 0 : 1] || 0;
const PAGO = [['nada', 'Nada ainda'], ['metade', 'Metade'], ['tudo', 'Tudo']];
let D = { leads: [], msgs: [], fichas: [], links: [], horas: 12 }, C = [], passe = EXEMPLO ? 'exemplo' : le('passe'), dif = 0, tela = 'hoje', aberto = 0, ficha = '', etapaF = '', busca = '', falhas = 0, pronto = false, enviando = false, dicaChat = null, demo = null, instalar = null, avisosAqui = null;
let vistos = {}, rasc = {}; try { vistos = JSON.parse(le('vistos') || '{}'); } catch (e) {}
const agora = () => Date.now() - dif, dstr = q => new Date(q).toLocaleDateString('en-CA', { timeZone: TZ }), hojeS = () => dstr(agora()), hora = q => new Date(q).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }), diaL = q => new Date(q).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
const diasAte = s => Math.round((Date.parse(s + 'T12:00:00Z') - Date.parse(hojeS() + 'T12:00:00Z')) / 864e5), br = s => s.slice(8, 10) + '/' + s.slice(5, 7), quandoD = s => { const n = diasAte(s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : br(s); };
const din = (v, m) => (m === 'BRL' ? 'R$ ' : 'US$ ') + Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const das = id => D.msgs.filter(m => m.l === id), espera = l => l.estado === 'precisa', comigo = l => l.pausa > agora() && l.estado !== 'nao_contatar';
const livreAte = id => { const c = das(id).filter(m => m.a === 'cliente').at(-1); return c ? c.q + 864e5 - 6e4 : 0; };
const promo = () => agora() <= (D.promo_ate || 0);

// Junta a conversa do WhatsApp com a ficha: quem escreve já vira cliente, sem cadastro.
function junta() {
  const f = new Map(D.fichas.map(x => [x.k, x])), r = [];
  const faz = (k, l, x) => { const d = x?.d || {}, c = { k, l, d, notas: x?.n || [], msgs: l ? das(l.id) : [] };
    c.nome = d.empresa || l?.nome || 'Cliente'; c.teste = !!l && !l.tel; let e = ORD[d.etapa] != null ? d.etapa : l ? (l.pacote ? 'proposta' : 'conversa') : 'contato';
    if (l?.estado === 'cliente' && ORD[e] < 3) e = 'fechado'; if (l?.estado === 'nao_contatar' && ORD[e] < 3) e = 'perdido'; c.etapa = e;
    c.pacote = d.pacote ?? (PAC[l?.pacote] ? l.pacote : ''); c.moeda = d.moeda || (l?.idioma === 'pt' ? 'BRL' : 'USD'); c.valor = d.valor || (c.moeda === 'USD' ? preco(c.pacote) : 0); c.pago = d.pago || 'nada'; c.falta = ORD[e] >= 3 && e !== 'perdido' ? c.valor * ({ nada: 1, metade: .5, tudo: 0 })[c.pago] : 0;
    c.ultima = c.msgs.at(-1)?.q || Date.parse(d.criado_em || '') || 0; c.passo = d.proximo ? { t: d.proximo, em: d.proximo_em || '', seu: 1 } : { t: sugere(c), em: '' }; c.por = motivos(c); return c; };
  for (const l of D.leads) if (das(l.id).length || f.has('wa-' + l.id)) r.push(faz('wa-' + l.id, l, f.get('wa-' + l.id)));
  for (const x of D.fichas) if (x.k.startsWith('m-')) r.push(faz(x.k, null, x));
  C = r.sort((a, b) => b.ultima - a.ultima);
}
function sugere(c) { const e = c.etapa; return e === 'contato' ? 'Esperar a resposta' : e === 'conversa' ? (c.l && !comigo(c.l) ? 'O atendente está conversando' : 'Mandar a proposta') : e === 'proposta' ? 'Confirmar se ele quer fechar' : e === 'fechado' ? (c.pago === 'nada' ? 'Receber a primeira metade' : 'Pedir fotos e textos') : e === 'desenvolvimento' ? 'Fazer o site' : e === 'revisao' ? 'Receber os ajustes do cliente' : e === 'entregue' ? (c.pago === 'tudo' ? 'Pedir uma indicação' : 'Receber a segunda metade') : 'Nada a fazer'; }
// Por que este cliente precisa do Marcel agora, do mais urgente para o menos.
function motivos(c) {
  const r = [], l = c.l, u = c.msgs.at(-1), H = l ? (livreAte(l.id) - agora()) / 36e5 : 0, prazo = H > 0 && H < 5 ? ` Você tem ${H < 1 ? 'menos de 1 hora' : 'cerca de ' + Math.floor(H) + ' h'} para responder no WhatsApp.` : '';
  if (l && l.estado !== 'nao_contatar') {
    if (espera(l)) r.push({ p: 100, ja: 1, t: (l.motivo || 'O atendente chamou você.') + prazo, a: 'chat' });
    else if (comigo(l) && u?.a === 'cliente') r.push({ p: 95, ja: 1, t: 'Escreveu, e a conversa está com você.' + prazo, a: 'chat' });
    if (u?.a === 'nao_saiu') r.push({ p: 90, ja: 1, t: 'A última resposta não chegou a ele.', a: 'chat' });
  }
  if (c.etapa !== 'perdido') {
    if (c.d.proximo && c.d.proximo_em) { const n = diasAte(c.d.proximo_em); if (n <= 0) r.push({ p: 70 - Math.max(n, -9), ja: n < 0, t: (n < 0 ? `Era para ${quandoD(c.d.proximo_em)}: ` : 'Para hoje: ') + c.d.proximo, a: 'ficha' }); }
    if (c.etapa === 'fechado' && c.pago === 'nada') r.push({ p: 60, t: 'Fechou, e a primeira metade ainda não está marcada como paga.', a: 'ficha' });
    if (c.d.prazo && ['fechado', 'desenvolvimento', 'revisao'].includes(c.etapa)) { const n = diasAte(c.d.prazo); if (n <= 3) r.push({ p: n < 0 ? 85 : 65, ja: n < 0, t: n < 0 ? `A entrega era para ${quandoD(c.d.prazo)}.` : `Entrega ${n < 2 ? quandoD(c.d.prazo) : 'em ' + n + ' dias'}.`, a: 'ficha' }); }
    if (c.etapa === 'entregue' && c.pago !== 'tudo') r.push({ p: 55, t: 'Site entregue, falta receber ' + (c.pago === 'metade' ? 'a segunda metade.' : 'o pagamento.'), a: 'ficha' });
  }
  return r.sort((a, b) => b.p - a.p);
}

// Conversa com o servidor
async function pede(o) {
  if (demo) return demo(o); const r = await fetch(API, { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', body: new URLSearchParams({ passe, ...o }), signal: AbortSignal.timeout(25000) });
  if (r.status === 401) { sai(false); throw new Error('passe'); } if (r.status >= 500) throw new Error('servidor'); return r.json();
}
let buscando = null;
const atualiza = () => buscando ||= (async () => {
  let mudou = false; try {
    const r = await pede({ acao: 'ver', depois: pronto ? D.msgs.at(-1)?.id || 0 : 0 }); if (!r.ok) throw new Error('ver'); const eraFalha = falhas; falhas = 0; dif = Date.now() - r.agora;
    const tem = new Set(D.msgs.map(m => m.id)), nov = r.msgs.filter(m => !tem.has(m.id)), marca = JSON.stringify([D.leads, D.fichas]); if (!pronto) { D = { ...D, ...r }; if (!le('vistos')) { for (const m of D.msgs) vistos[m.l] = m.id; guarda('vistos', JSON.stringify(vistos)); } } else { D.leads = r.leads; D.fichas = r.fichas; D.msgs = D.msgs.concat(nov); }
    mudou = !pronto || nov.length || eraFalha || marca !== JSON.stringify([D.leads, D.fichas]); pronto = true;
  } catch (e) { if (e.message !== 'passe') { falhas++; mudou = falhas === 1 || !pronto; } }
  buscando = null; if (mudou && passe) pinta(true);
})();
let relogio; const gira = () => { clearTimeout(relogio); relogio = setTimeout(async () => { if (passe) await atualiza(); gira(); }, document.hidden ? 30000 : 5000); };
let tt; const toast = t => { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, 3800); };
async function salva(k, dados, dito) {
  let x = D.fichas.find(f => f.k === k); const antes = x && structuredClone(x); if (!x) D.fichas.push(x = { k, d: {}, n: [] }); if (dados.etapa && dados.etapa !== x.d.etapa) x.n.push({ em: new Date().toISOString(), e: dados.etapa }); Object.assign(x.d, dados); junta();
  try { const r = await pede({ acao: 'salvar', chave: k, dados: JSON.stringify(dados) }); if (!r.ok) throw 0; if (dito) toast(dito); return true; }
  catch (e) { D.fichas = D.fichas.filter(f => f !== x); if (antes) D.fichas.push(antes); toast('Não consegui salvar. Tente de novo.'); pinta(); return false; }
}

// Navegação
const naoVistas = l => das(l.id).filter(m => m.a === 'cliente' && m.id > (vistos[l.id] || 0)).length;
function vai(h) { const b = EXEMPLO ? 'exemplo&' : ''; if (location.hash === '#' + b + h) return rota(); location.hash = b + h; }
function rota() { const h = location.hash.replace(/^#(exemplo&?)?/, ''), m = h.match(/^(c|f)=([\w-]+)$/); dicaChat = null; aberto = 0; ficha = ''; if (m?.[1] === 'c') { tela = 'conversas'; aberto = Number(m[2]) || 0; } else if (m) { tela = 'clientes'; ficha = m[2]; } else tela = ['hoje', 'conversas', 'clientes', 'mais', 'novo'].includes(h) ? h : 'hoje'; pinta(); if ($('tela')) $('tela').scrollTop = 0; }
const ocupado = () => { const a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.id !== 'busca'; };
function pinta(leve) {
  if (!passe) return entrar(); if (pronto) junta(); const esp = C.filter(c => c.por[0]?.ja).length, nv = D.leads.reduce((s, l) => s + naoVistas(l), 0);
  document.title = (nv ? `(${nv}) ` : '') + 'M9 CRM'; if (navigator.setAppBadge && pronto) (esp ? navigator.setAppBadge(esp) : navigator.clearAppBadge()).catch(() => {});
  if (!$('casa')) { $('app').replaceChildren(el('div', { class: 'casa', id: 'casa' }, el('nav', { class: 'menu', id: 'menu', 'aria-label': 'Menu' }), el('div', { id: 'palco', class: 'palco' }))); }
  const casa = $('casa'); casa.classList.toggle('aberta', !!aberto);
  const it = (t, n, b) => el('button', { onclick: () => vai(t), 'aria-current': tela === t || (t === 'clientes' && tela === 'novo') ? 'page' : null }, svg(IC[t]), n, b ? el('span', 'bola', String(b)) : null);
  $('menu').replaceChildren(el('div', 'marca', logo(), 'M9 CRM'), it('hoje', 'Hoje', esp), it('conversas', 'Conversas', nv), it('clientes', 'Clientes'), it('mais', 'Mais'));
  const P = $('palco'); P.style.height = '100%'; P.style.minHeight = 0; P.style.overflow = 'hidden'; P.style.display = 'flex'; P.style.flexDirection = 'column';
  if (!pronto) { P.replaceChildren(el('div', 'vazio', falhas ? 'Sem resposta do sistema. Tentando de novo.' : 'Abrindo seus clientes')); return; }
  const faixa = falhas ? el('div', { class: 'faixa', role: 'status' }, 'Sem conexão com o sistema. Tentando de novo.') : EXEMPLO ? el('div', 'faixa calma', 'Exemplo com clientes inventados') : null;
  if (leve && tela === 'conversas' && $('conv') && $('conv').dataset.a === String(aberto)) { $('faixas').replaceChildren(...[faixa].filter(Boolean)); pintaLista(); pintaChat(); return; }
  if (leve && ocupado()) { $('faixas')?.replaceChildren(...[faixa].filter(Boolean)); return; }
  const y = $('tela')?.scrollTop || 0, fx = el('div', { id: 'faixas' }, faixa), abertos = leve ? [...document.querySelectorAll('details[open]')].map(d => d.id) : [];
  if (tela === 'conversas') { P.replaceChildren(fx, conversas()); pintaLista(); montaChat(); return; }
  const T = el('div', { class: 'tela', id: 'tela' }, el('div', 'miolo', ficha ? verFicha() : { hoje, clientes, mais, novo }[tela]())); P.replaceChildren(fx, T); for (const i of abertos) if ($(i)) $(i).open = true; if (leve) T.scrollTop = y;
}

// Hoje: quem precisa de você e o próximo passo
function hoje() {
  const prec = C.filter(c => c.por.length).sort((a, b) => b.por[0].p - a.por[0].p), q = e => C.filter(c => c.etapa === e && !c.teste).length;
  const h = Number(new Date(agora()).toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: TZ })) % 24, oi = h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite', reais = C.filter(c => !c.teste);
  const cart = c => { const m = c.por[0]; return el('div', 'ur' + (m.ja ? ' ja' : ''), el('div', 'tx', el('b', '', c.nome), el('p', 'pq', m.t), c.msgs.length && m.a === 'chat' ? el('p', '', '“' + c.msgs.filter(x => x.a === 'cliente').at(-1)?.t.slice(0, 110) + '”') : null), el('button', { class: 'bt' + (m.ja ? ' forte' : ''), onclick: () => vai(m.a === 'chat' ? 'c=' + c.l.id : 'f=' + c.k) }, m.a === 'chat' ? 'Responder' : 'Abrir')); };
  const novas = D.leads.filter(l => l.tel && das(l.id)[0] && dstr(das(l.id)[0].q) === hojeS()).length, neg = reais.filter(c => ['conversa', 'proposta'].includes(c.etapa)), falta = m => reais.filter(c => c.moeda === m).reduce((s, c) => s + c.falta, 0), prod = reais.filter(c => ['fechado', 'desenvolvimento', 'revisao'].includes(c.etapa)).length;
  const num = (v, t, f) => el('button', { class: 'num', onclick: f }, el('b', '', [v].flat().map(x => el('span', 'q', x))), el('span', '', t)), max = Math.max(1, ...ETAPAS.slice(0, 7).map(e => q(e[0])));
  const prox = reais.filter(c => c.passo.seu && c.passo.em && diasAte(c.passo.em) > 0).sort((a, b) => a.passo.em < b.passo.em ? -1 : 1).slice(0, 5);
  return [el('div', 'cabe', el('h1', '', oi + ', Marcel', el('small', '', prec.length ? (prec.length === 1 ? '1 cliente precisa' : prec.length + ' clientes precisam') + ' de você' : diaL(agora()))), el('button', { class: 'bt', onclick: () => vai('novo') }, 'Novo cliente')),
    avisoLigar(), prec.length ? el('div', 'urg', prec.slice(0, 6).map(cart), prec.length > 6 ? el('button', { class: 'bt leve', onclick: () => { etapaF = 'precisa'; vai('clientes'); } }, `Ver os outros ${prec.length - 6}`) : null) : el('div', 'paz', el('b', '', 'Ninguém espera você agora'), 'O atendente cuida das conversas. Se alguém precisar de você, aparece aqui.'),
    el('h2', '', 'Como está a M9'), el('div', 'nums', num(String(novas), novas === 1 ? 'conversa nova hoje' : 'conversas novas hoje', () => vai('conversas')), num(String(neg.length), 'em negociação', () => { etapaF = 'negocio'; vai('clientes'); }), num([falta('USD') || !falta('BRL') ? din(falta('USD')) : '', falta('BRL') ? din(falta('BRL'), 'BRL') : ''].filter(Boolean), 'a receber', () => { etapaF = 'receber'; vai('clientes'); }), num(String(prod), prod === 1 ? 'site em produção' : 'sites em produção', () => { etapaF = 'producao'; vai('clientes'); })),
    prox.length ? [el('h2', '', 'Próximos passos'), el('div', 'lin', prox.map(c => el('button', { class: 'cli', onclick: () => vai('f=' + c.k) }, el('b', '', c.passo.t), el('span', 'val', quandoD(c.passo.em)), el('p', '', c.nome))))] : null,
    el('h2', '', 'Clientes por etapa'), el('div', 'funil', ETAPAS.slice(0, 7).map(([e, n]) => { const x = q(e), i = el('i'); i.style.width = x ? 100 * x / max + '%' : '2px'; return el('button', { class: x ? '' : 'z', onclick: () => { etapaF = e; vai('clientes'); } }, n, el('span', 'trilho', i), el('em', '', String(x))); }))].flat();
}
const avisoLigar = () => avisosAqui === false && !le('depois') && !EXEMPLO ? el('div', { class: 'op' }, el('h2', '', 'Receba as mensagens neste aparelho'), el('p', '', 'A notificação chega com o nome do cliente e o texto, como no WhatsApp.'), el('div', 'botoes', el('button', { class: 'bt forte', onclick: () => ios() && !solto() ? vai('mais') : ligaAvisos() }, 'Ligar notificações'), el('button', { class: 'bt leve', onclick: () => { guarda('depois', '1'); pinta(); } }, 'Agora não'))) : null;

// Clientes
const seloL = l => l.estado === 'nao_contatar' ? ['', 'Pediu para parar'] : espera(l) ? ['esp', 'Espera você'] : comigo(l) ? ['seu', 'Com você até ' + hora(l.pausa)] : l.estado === 'cliente' ? ['ok', 'Venda fechada'] : ['', 'Com o atendente'];
const linhaC = c => el('button', { class: 'cli', onclick: () => vai('f=' + c.k) }, el('b', '', c.nome), el('span', 'val', c.valor ? din(c.valor, c.moeda) : ''), el('p', '', (c.por[0]?.ja ? c.por[0].t : 'Próximo: ' + c.passo.t + (c.passo.em ? ', ' + quandoD(c.passo.em) : ''))), el('span', 'sel ' + (c.por[0]?.ja ? 'esp' : ORD[c.etapa] >= 3 && c.etapa !== 'perdido' ? 'ok' : ''), c.teste ? 'Seu teste' : nomeE(c.etapa)));
const GRUPO = { precisa: ['Precisam de você', c => c.por.length], negocio: ['Em negociação', c => ['conversa', 'proposta'].includes(c.etapa)], receber: ['A receber', c => c.falta > 0], producao: ['Em produção', c => ['fechado', 'desenvolvimento', 'revisao'].includes(c.etapa)] };
function clientes() {
  const lin = el('div', { class: 'lin', id: 'lin' }), enche = () => { const s = busca.toLowerCase(), v = C.filter(c => !c.d.escondido || s).filter(c => !etapaF ? c.etapa !== 'perdido' || s : GRUPO[etapaF] ? GRUPO[etapaF][1](c) : c.etapa === etapaF).filter(c => !s || [c.nome, c.d.pessoa, c.d.cidade, c.l?.nome, c.l?.tel, c.d.whatsapp, c.d.instagram, c.l?.resumo].join(' ').toLowerCase().includes(s)).sort((a, b) => ORD[a.etapa] - ORD[b.etapa] || b.ultima - a.ultima); lin.replaceChildren(...(v.length ? v.map(linhaC) : [el('div', 'paz', el('b', '', C.length ? 'Nenhum cliente aqui' : 'Nenhum cliente ainda'), C.length ? 'Escolha outra etapa ou mude a busca.' : 'Quem escrever para o WhatsApp da M9 aparece aqui sozinho.')])); };
  const chip = (e, n, x) => el('button', { class: 'chip', 'aria-pressed': String(etapaF === e), onclick: () => { etapaF = e; pinta(); } }, n + (x ? ' ' + x : '')); enche();
  return [el('div', 'cabe', el('h1', '', 'Clientes'), el('button', { class: 'bt forte', onclick: () => vai('novo') }, 'Novo cliente')), el('input', { id: 'busca', type: 'search', placeholder: 'Buscar nome, empresa, cidade ou número', 'aria-label': 'Buscar cliente', value: busca, oninput: e => { busca = e.target.value; enche(); } }), el('div', { class: 'fichas' }, chip('', 'Todos'), etapaF && GRUPO[etapaF] ? chip(etapaF, GRUPO[etapaF][0]) : null, ETAPAS.map(([e, n]) => chip(e, n, C.filter(c => c.etapa === e).length))), lin];
}
const opc = (l, v) => l.map(([a, b]) => { const o = el('option', { value: a }, b); o.selected = a === v; return o; });
const CAMPOS = [['empresa', 'Empresa', 'text', 'larga'], ['pessoa', 'Pessoa'], ['cidade', 'Cidade'], ['whatsapp', 'WhatsApp', 'tel'], ['email', 'E-mail', 'email'], ['instagram', 'Instagram'], ['origem', 'De onde veio'], ['pais', 'País', [['EUA', 'EUA'], ['Brasil', 'Brasil'], ['Outro', 'Outro']]], ['site', 'Site atual', 'url'], ['site_novo', 'Site novo', 'url']];
const VENDA = [['pacote', 'Pacote', [['', 'A definir'], ...Object.entries(PAC).map(([k, v]) => [k, v[0]])]], ['valor', 'Valor', 'number'], ['moeda', 'Moeda', [['USD', 'Dólar'], ['BRL', 'Real']]], ['pago', 'Já pagou', PAGO], ['prazo', 'Entrega do site', 'date']];
const campo = (c, [k, n, t = 'text', cl], muda) => { const v = { pacote: c.pacote, valor: c.valor || '', moeda: c.moeda, pago: c.pago, whatsapp: c.d.whatsapp ?? (c.l?.tel ? '+' + c.l.tel : ''), origem: c.d.origem ?? (c.l?.anuncio ? 'Anúncio' : c.l ? 'WhatsApp' : ''), empresa: c.d.empresa ?? c.l?.nome ?? '', pais: c.d.pais || (c.moeda === 'BRL' ? 'Brasil' : 'EUA') }[k] ?? c.d[k] ?? ''; const e = Array.isArray(t) ? el('select', { 'data-k': k }, opc(t, v)) : el('input', { 'data-k': k, type: t, value: v, inputmode: t === 'number' ? 'decimal' : null, min: t === 'number' ? 0 : null, step: t === 'number' ? 'any' : null, autocomplete: 'off', maxlength: t === 'text' ? 300 : null }); if (muda) e.onchange = () => muda(k, t === 'number' ? Number(e.value) || 0 : e.value.trim(), e); return el('label', cl || '', n, e); };
function verFicha() {
  const c = C.find(x => x.k === ficha), volta = el('button', { class: 'volta', onclick: () => history.length > 1 ? history.back() : vai('clientes') }, '‹ Voltar'); if (!c) return [volta, el('div', 'paz', 'Não achei este cliente.')];
  const muda = async (k, v, e) => { if (k === 'empresa' && !v) { e.value = c.nome; return toast('O cliente precisa de um nome.'); } const extra = k === 'pacote' && c.moeda === 'USD' && preco(v) ? { valor: preco(v) } : {}; if (await salva(c.k, { [k]: v, ...extra }, 'Salvo')) { e.blur?.(); pinta(true); } };
  const i = ORD[c.etapa], seg = i < 6 ? ETAPAS[i + 1] : null, pt = el('input', { id: 'p-t', value: c.d.proximo || '', placeholder: 'O que falta fazer?', 'aria-label': 'Próximo passo', maxlength: 300 }), pd = el('input', { id: 'p-d', type: 'date', value: c.d.proximo_em || '', 'aria-label': 'Quando' }), nt = el('textarea', { id: 'n-t', 'aria-label': 'Anotação', placeholder: 'O que você combinou, o que ele gosta', maxlength: 2000 });
  const etapa = async e => { if (await salva(c.k, { etapa: e }, 'Agora em: ' + nomeE(e))) pinta(); };
  const linha = c.notas.slice().reverse().map(n => n.e ? el('li', 'et', `${new Date(n.em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: TZ })} · passou para ${nomeE(n.e)}`) : el('li', '', n.t, el('small', '', diaL(n.em) + ', ' + hora(n.em))));
  const vende = c.l && c.l.tel && ORD[c.etapa] >= 3 && c.etapa !== 'perdido' && c.l.estado !== 'cliente' && c.l.estado !== 'nao_contatar';
  return [volta, el('div', 'cabe', el('h1', '', c.nome, el('small', '', [c.d.pessoa, c.d.cidade, c.l?.tel ? '+' + c.l.tel : c.d.whatsapp, c.l?.anuncio ? 'veio do anúncio' : ''].filter(Boolean).join(' · ') || (c.teste ? 'Seu teste com o atendente' : ''))), c.l ? el('button', { class: 'bt forte', onclick: () => vai('c=' + c.l.id) }, 'Abrir conversa') : null),
    c.por.filter(m => m.ja).length ? el('div', 'ur ja', el('p', 'pq', c.por.filter(m => m.ja).map(m => m.t).join(' '))) : null,
    el('div', { class: 'passo' }, el('small', '', c.passo.seu ? 'Próximo passo' + (c.passo.em ? ', ' + quandoD(c.passo.em) : '') : 'Próximo passo sugerido'), el('b', '', c.passo.t), el('div', 'botoes', c.passo.seu ? el('button', { class: 'bt', onclick: async () => { const t = c.d.proximo; if (await salva(c.k, { proximo: '', proximo_em: '' }, 'Feito')) { await nota(c.k, 'Feito: ' + t); pinta(); } } }, 'Feito') : null, c.etapa === 'fechado' && c.pago === 'nada' ? el('button', { class: 'bt', onclick: async () => { if (await salva(c.k, { pago: 'metade' }, 'Primeira metade paga')) pinta(); } }, 'Recebi a metade') : null, c.etapa === 'entregue' && c.pago !== 'tudo' ? el('button', { class: 'bt', onclick: async () => { if (await salva(c.k, { pago: 'tudo' }, 'Tudo pago')) pinta(); } }, 'Recebi tudo') : null, seg ? el('button', { class: 'bt vazado', onclick: () => etapa(seg[0]) }, 'Passar para ' + seg[1]) : null)),
    vende ? el('div', 'ur', el('p', 'pq', 'O atendente ainda não sabe que esta venda fechou.'), el('button', { class: 'bt', onclick: () => mexe('vendido', c.l.id) }, 'Avisar o atendente')) : null,
    c.l?.resumo ? [el('h2', '', 'O que ele quer'), el('p', '', c.l.resumo)] : null,
    el('h2', '', 'Venda'), el('div', 'campos', el('label', '', 'Etapa', el('select', { onchange: e => etapa(e.target.value) }, opc(ETAPAS, c.etapa))), VENDA.map(x => campo(c, x, muda))),
    el('h2', '', 'Marcar o próximo passo'), el('div', 'campos', el('label', 'larga', 'O que fazer', pt), el('label', '', 'Quando', pd)), el('div', 'botoes', el('button', { class: 'bt', onclick: async () => { if (!pt.value.trim()) return toast('Escreva o próximo passo.'); if (await salva(c.k, { proximo: pt.value.trim(), proximo_em: pd.value }, 'Próximo passo salvo')) pinta(); } }, 'Salvar próximo passo')),
    el('h2', '', 'Anotações'), nt, el('div', 'botoes', el('button', { class: 'bt', onclick: async e => { if (!nt.value.trim()) return toast('Escreva a anotação.'); e.target.disabled = true; if (await nota(c.k, nt.value.trim())) pinta(); else e.target.disabled = false; } }, 'Guardar anotação')), linha.length ? el('ul', 'notas', linha) : null,
    el('details', { id: 'd-dados' }, el('summary', '', 'Dados do cliente'), el('div', 'campos', CAMPOS.map(x => campo(c, x, muda)))),
    el('div', { class: 'botoes' }, c.etapa !== 'perdido' && ORD[c.etapa] < 3 ? el('button', { class: 'bt leve', onclick: () => etapa('perdido') }, 'Não avançou') : null, !c.l ? el('button', { class: 'bt leve', onclick: async e => { if (e.target.dataset.c !== '1') { e.target.dataset.c = '1'; e.target.textContent = 'Toque de novo para apagar'; return; } try { const r = await pede({ acao: 'apagar', chave: c.k }); if (!r.ok) throw 0; D.fichas = D.fichas.filter(f => f.k !== c.k); toast('Cliente apagado'); vai('clientes'); } catch (x) { toast('Não consegui apagar.'); } } }, 'Apagar cliente') : null)].flat().filter(Boolean);
}
async function nota(k, t) { try { const r = await pede({ acao: 'anotar', chave: k, texto: t }); if (!r.ok) throw 0; let x = D.fichas.find(f => f.k === k); if (!x) D.fichas.push(x = { k, d: {}, n: [] }); x.n.push({ em: new Date().toISOString(), t }); toast('Anotado'); return true; } catch (e) { toast('Não consegui guardar. Tente de novo.'); return false; } }
function novo() {
  const vz = { d: {}, moeda: 'USD', pago: 'nada', pacote: '', valor: 0 }, f = el('form', { onsubmit: async e => { e.preventDefault(); const d = {}; for (const i of f.querySelectorAll('[data-k]')) { const v = i.type === 'number' ? Number(i.value) || 0 : i.value.trim(); if (v) d[i.dataset.k] = v; } if (!d.empresa) { toast('Escreva o nome da empresa.'); f.querySelector('[data-k=empresa]').focus(); return; } const k = 'm-' + [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join(''); if (await salva(k, { etapa: 'contato', ...d }, 'Cliente salvo')) vai('f=' + k); } });
  f.append(el('div', 'campos', ['empresa', 'pessoa', 'whatsapp', 'instagram', 'origem', 'pais'].map(k => campo(vz, CAMPOS.find(x => x[0] === k))), campo(vz, VENDA[0]), el('label', '', 'Etapa', el('select', { 'data-k': 'etapa' }, opc(ETAPAS, 'contato')))), el('div', 'botoes', el('button', { class: 'bt forte' }, 'Salvar cliente'), el('button', { type: 'button', class: 'bt leve', onclick: () => vai('clientes') }, 'Cancelar')));
  return [el('div', 'cabe', el('h1', '', 'Novo cliente', el('small', '', 'Quem escreve no WhatsApp da M9 entra sozinho. Use aqui para os outros.'))), f];
}

// Conversas
const conversas = () => el('div', { class: 'conv', id: 'conv', 'data-a': String(aberto) }, el('div', { class: 'lista', id: 'lista' }), el('section', { class: 'chat', id: 'chat', 'aria-label': 'Conversa aberta' }));
function pintaLista() {
  const L = $('lista'), y = L.scrollTop, ord = D.leads.map(l => ({ l, u: das(l.id).at(-1) })).filter(x => x.u).sort((a, b) => (espera(b.l) - espera(a.l)) || b.u.id - a.u.id);
  L.replaceChildren(el('h1', '', 'Conversas'), ...(ord.length ? ord.map(({ l, u }) => { const n = naoVistas(l), [c, t] = seloL(l), k = C.find(x => x.l === l); return el('button', { class: 'item', 'aria-current': String(l.id === aberto), onclick: () => vai('c=' + l.id) }, el('div', 'l1', el('b', '', k?.nome || l.nome), el('time', '', dstr(u.q) === hojeS() ? hora(u.q) : br(dstr(u.q))), n ? el('span', 'bola', String(n)) : null), el('p', '', ({ agente: 'Atendente: ', marcel: 'Você: ', nao_saiu: 'Não chegou: ' }[u.a] || '') + u.t), el('span', 'sel ' + c, t)); }) : [el('p', 'vazio', 'Nenhuma conversa ainda. Quando alguém escrever para o WhatsApp da M9, aparece aqui.')])); L.scrollTop = y;
}
const ERRO = { janela: 'Não saiu. Faz mais de 24 horas que o cliente escreveu, e o WhatsApp só aceita resposta livre dentro desse prazo.', vazia: 'Escreva a mensagem antes de enviar.', longa: 'Não saiu. O WhatsApp aceita até 4.000 letras por mensagem.', parou: 'Não saiu. Esta pessoa pediu para não receber mais mensagens.', repetida: 'Esta mesma mensagem acabou de sair.', recusada: 'O WhatsApp recusou a mensagem. Ela não saiu.', contato: 'Não achei este contato.', rede: 'Sem resposta do sistema. Não sei se a mensagem saiu: espere ela aparecer aqui antes de mandar de novo.' };
function montaChat() {
  const X = $('chat'), l = D.leads.find(x => x.id === aberto); if (!l) { X.replaceChildren(el('p', 'vazio', aberto ? 'Não achei esta conversa.' : 'Escolha uma conversa na lista.'), ...(aberto ? [el('button', { class: 'bt', onclick: () => vai('conversas') }, 'Ver as conversas')] : [])); return; }
  const c = C.find(x => x.l === l), t = el('textarea', { id: 'texto', rows: 1, 'aria-label': 'Sua mensagem ao cliente', value: rasc[aberto] || '' }), cresce = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 160) + 'px'; };
  t.oninput = () => { rasc[aberto] = t.value; dicaChat = null; cresce(); pintaPe(); }; t.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); envia(); } };
  const poe = (n, s) => el('button', { class: 'chip', onclick: () => { t.value = (t.value.trim() ? t.value.trim() + '\n\n' : '') + s; t.oninput(); t.focus(); } }, n), pt = l.idioma === 'pt';
  const chips = [...(pt ? [] : (D.prontas || []).map(x => poe(...x))), ...(promo() ? D.links : []).map(k => poe(`Link ${k.nome}, US$ ${k.metade.toLocaleString('pt-BR')}`, pt ? `Aqui está o link da primeira metade do ${k.nome}, US$ ${k.metade.toLocaleString('pt-BR')}:\n${k.url}` : `Here's the link for the first half of the ${k.nome}, $${k.metade.toLocaleString('en-US')}:\n${k.url}`))];
  X.replaceChildren(el('div', 'cab', el('button', { class: 'volta', 'aria-label': 'Voltar às conversas', onclick: () => vai('conversas') }, '‹'), el('button', { class: 'quem', onclick: () => vai('f=wa-' + l.id) }, el('b', '', c?.nome || l.nome), el('span', '', l.tel ? `+${l.tel} · ver ficha` : 'Seu teste · ver ficha')), el('div', { id: 'acoes', class: 'botoes' })), el('div', { class: 'nota', id: 'nota' }), el('div', { class: 'msgs', id: 'msgs', tabindex: 0 }), el('div', 'pe', el('div', { class: 'fichas', id: 'chips' }, chips), el('div', 'escreve', t, el('button', { class: 'bt forte', id: 'enviar', onclick: envia }, 'Enviar')), el('p', { class: 'dica', id: 'dica', role: 'status' })));
  $('acoes').style.marginTop = 0; cresce(); pintaChat(true);
}
function pintaChat(fim) {
  const l = D.leads.find(x => x.id === aberto), M = $('msgs'); if (!l || !M) return; const perto = fim || M.scrollHeight - M.scrollTop - M.clientHeight < 90, y = M.scrollTop; let d = '', out = [];
  for (const m of das(aberto)) { const k = dstr(m.q); if (k !== d) { out.push(el('div', 'dia', k === hojeS() ? 'hoje' : diaL(m.q))); d = k; } out.push(el('div', 'm ' + m.a, m.t, el('small', '', ({ cliente: l.nome, agente: 'Atendente', marcel: 'Você', nao_saiu: 'Não foi entregue' })[m.a] + ' · ' + hora(m.q)))); }
  M.replaceChildren(...out); M.scrollTop = perto ? M.scrollHeight : y; if (!document.hidden) { const u = das(aberto).at(-1)?.id || 0; if (vistos[aberto] !== u) { vistos[aberto] = u; guarda('vistos', JSON.stringify(vistos)); limpaAviso(aberto); pintaLista(); } }
  const s = seloL(l); $('nota').className = 'nota ' + (['esp', 'seu'].includes(s[0]) ? s[0] : ''); $('nota').replaceChildren(el('b', '', s[1] + '. '), [espera(l) ? l.motivo : '', l.resumo].filter(Boolean).join(' '));
  const bt = (t, a, f) => el('button', { class: 'bt' + (f ? ' forte' : ' leve'), onclick: e => { e.target.disabled = true; mexe(a, l.id); } }, t); $('acoes').replaceChildren(...(l.estado === 'nao_contatar' ? [] : [comigo(l) ? bt('Devolver ao atendente', 'devolver', 1) : bt('Assumir a conversa', 'assumir', espera(l)), l.estado !== 'cliente' && l.tel ? bt('Venda fechada', 'vendido') : null].filter(Boolean))); pintaPe();
  if (perto) { M.scrollTop = M.scrollHeight; requestAnimationFrame(() => { M.scrollTop = M.scrollHeight; }); }
}
function pintaPe() {
  const l = D.leads.find(x => x.id === aberto), t = $('texto'); if (!l || !t) return; const ate = livreAte(aberto), pode = l.estado !== 'nao_contatar' && ate > agora(), d = $('dica');
  t.disabled = !pode || enviando; t.placeholder = pode ? 'Escreva ao cliente' : 'Não dá para escrever agora'; $('enviar').disabled = !pode || enviando || !t.value.trim(); $('enviar').textContent = enviando ? 'Enviando' : 'Enviar'; $('chips').hidden = !pode; d.className = 'dica' + (dicaChat?.erro ? ' erro' : '');
  d.textContent = dicaChat ? dicaChat.t : l.estado === 'nao_contatar' ? 'Esta pessoa pediu para não receber mais mensagens.' : !pode ? 'Faz mais de 24 horas que o cliente escreveu. O WhatsApp só libera resposta quando ele escrever de novo.' : comigo(l) ? `O atendente está quieto aqui. Você pode escrever até ${dstr(ate) === hojeS() ? '' : 'amanhã, '}${hora(ate)}.` : l.tel ? `Quando você envia, o atendente fica quieto por ${D.horas} horas nesta conversa.` : 'Este é o seu teste. O que você enviar chega no seu próprio WhatsApp.';
}
async function envia() {
  const id = aberto, s = $('texto').value.trim(); if (enviando || !s) return; enviando = true; dicaChat = null; pintaPe(); let r; try { r = await pede({ acao: 'enviar', lead: id, texto: s }); } catch (e) { r = { ok: false, erro: 'rede' }; } enviando = false;
  if (r.ok) { delete rasc[id]; if (aberto === id && $('texto')) { $('texto').value = ''; $('texto').style.height = 'auto'; } dicaChat = { t: 'Enviada.' }; } else dicaChat = { erro: 1, t: ERRO[r.erro] || ERRO.recusada }; await atualiza(); if (aberto === id) { pintaPe(); if (r.ok) { $('msgs').scrollTop = 1e9; $('texto').focus(); } }
}
async function mexe(acao, id) {
  const dito = { assumir: 'A conversa está com você. O atendente fica quieto.', devolver: 'O atendente voltou a cuidar desta conversa.', vendido: 'Marcada como venda fechada.' }[acao];
  try { const r = await pede({ acao, lead: id }); if (!r.ok) throw 0; const x = D.fichas.find(f => f.k === 'wa-' + id); if (acao === 'vendido' && x?.d.etapa && ORD[x.d.etapa] < 3) await salva('wa-' + id, { etapa: 'fechado' }); toast(dito); } catch (e) { toast('Não consegui mudar. Tente de novo.'); } await atualiza(); pinta(true);
}

// Mais: notificações, instalação e saída
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), solto = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const inscricao = async () => { if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null; const r = await navigator.serviceWorker.ready; return r.pushManager.getSubscription(); };
const nomeAp = () => ios() ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : /Windows/.test(navigator.userAgent) ? 'Windows' : 'Computador';
const chave64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function ligaAvisos() {
  if (EXEMPLO) return toast('No exemplo as notificações ficam desligadas.');
  try {
    if (!('PushManager' in window) || !('Notification' in window)) return toast(ios() ? 'No iPhone, instale o aplicativo primeiro.' : 'Este navegador não aceita notificações.');
    const p = await Notification.requestPermission(); if (p !== 'granted') return toast('A notificação está bloqueada neste aparelho. Libere nas configurações do aplicativo.');
    const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription(); const k = chave64(D.vapid); if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(k)) { await s.unsubscribe(); s = null; }
    s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); const r = await pede({ acao: 'ligar_aviso', nome: nomeAp(), aparelho: JSON.stringify(s) }); if (!r.ok) throw new Error(r.erro); guarda('avisos', '1'); avisosAqui = true; toast('Notificações ligadas neste aparelho'); pinta();
  } catch (e) { toast('Não consegui ligar as notificações neste aparelho.'); }
}
async function desligaAvisos() { try { const s = await inscricao(); if (s) { await pede({ acao: 'desligar_aviso', aparelho: JSON.stringify(s) }); await s.unsubscribe(); } guarda('avisos'); avisosAqui = false; toast('Notificações desligadas neste aparelho'); pinta(); } catch (e) { toast('Não consegui desligar. Tente de novo.'); } }
async function testaAviso(b) { b.disabled = true; try { const r = await pede({ acao: 'testar_aviso' }); toast(r.ok ? 'Teste enviado. Ele chega em alguns segundos.' : r.erro === 'nenhum' ? 'Nenhum aparelho com notificação ligada.' : 'O serviço de notificação recusou o teste.'); } catch (e) { toast('Não consegui mandar o teste.'); } b.disabled = false; }
const limpaAviso = async id => { try { const r = await navigator.serviceWorker?.getRegistration(); for (const n of await r.getNotifications({ tag: 'c' + id })) n.close(); } catch (e) {} };
async function confereAvisos() { if (EXEMPLO) return; try { const s = 'Notification' in window && Notification.permission === 'granted' && le('avisos') ? await inscricao() : null; avisosAqui = !!s; if (s) await pede({ acao: 'ligar_aviso', nome: nomeAp(), aparelho: JSON.stringify(s) }); else if (le('avisos') && Notification.permission === 'granted') await ligaAvisos(); } catch (e) { avisosAqui = false; } if (passe && pronto) pinta(true); }
function planilha() {
  const T = [['Empresa', 'Pessoa', 'Etapa', 'Pacote', 'Valor', 'Moeda', 'Pago', 'WhatsApp', 'Cidade', 'Origem', 'Próximo passo', 'Quando', 'Entrega'], ...C.filter(c => !c.teste).map(c => [c.nome, c.d.pessoa, nomeE(c.etapa), PAC[c.pacote]?.[0], c.valor || '', c.moeda, (PAGO.find(p => p[0] === c.pago) || [])[1], c.d.whatsapp || (c.l?.tel ? '+' + c.l.tel : ''), c.d.cidade, c.d.origem || (c.l?.anuncio ? 'Anúncio' : ''), c.passo.t, c.passo.em, c.d.prazo])];
  const cel = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + T.map(l => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv' })), download: `clientes-m9-${hojeS()}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function mais() {
  const liga = avisosAqui, op = (t, p, ...b) => el('section', 'op', el('h2', '', t), typeof p === 'string' ? el('p', '', p) : p, b.filter(Boolean).length ? el('div', 'botoes', b) : null), pas = (...l) => el('ol', '', l.map(x => el('li', '', x)));
  const inst = solto() ? el('p', '', 'Este aparelho já está com o aplicativo instalado.') : ios() ? pas('Abra esta página no Safari.', 'Toque em Compartilhar, o quadrado com a seta.', 'Toque em Adicionar à Tela de Início e confirme.', 'Abra o M9 CRM pelo ícone novo, entre e ligue as notificações.') : instalar ? el('p', '', 'Ele ganha ícone próprio e abre em janela separada, como qualquer aplicativo.') : /Android/.test(navigator.userAgent) ? pas('Abra esta página no Chrome.', 'Toque nos três pontos, no alto.', 'Toque em Instalar aplicativo ou Adicionar à tela inicial.') : pas('Abra esta página no Chrome ou no Edge.', 'Na barra do endereço, clique no ícone de instalar, um monitor com uma seta.', 'Confirme em Instalar.');
  return [el('div', 'cabe', el('h1', '', 'Mais')),
    op('Notificações', liga ? 'Ligadas neste aparelho. Cada mensagem de cliente chega com o nome e o texto.' : ios() && !solto() ? 'No iPhone, instale o aplicativo primeiro. Depois abra pelo ícone novo e ligue aqui.' : 'Desligadas neste aparelho. Ligue para receber cada mensagem de cliente na hora.', liga ? el('button', { class: 'bt forte', onclick: e => testaAviso(e.target) }, 'Mandar um teste') : ios() && !solto() ? null : el('button', { class: 'bt forte', onclick: ligaAvisos }, 'Ligar notificações'), liga ? el('button', { class: 'bt leve', onclick: desligaAvisos }, 'Desligar') : null),
    op('Instalar', inst, instalar && !solto() ? el('button', { class: 'bt forte', onclick: async () => { instalar.prompt(); await instalar.userChoice; instalar = null; pinta(); } }, 'Instalar neste aparelho') : null),
    op('Planilha', 'Baixe a lista de clientes para abrir no Excel.', el('button', { class: 'bt', onclick: planilha }, 'Baixar planilha')),
    op('Como funciona', pas('Quem escreve no WhatsApp da M9 vira cliente sozinho.', 'O atendente conversa. Quando ele precisa de você, o cliente sobe para o alto de Hoje.', 'Se você assumir ou responder, o atendente fica quieto naquela conversa. Devolver traz ele de volta.', 'Em Clientes, passe cada um de etapa e marque o próximo passo.')),
    EXEMPLO ? null : op('Sair', 'Este aparelho pede a senha de novo e para de receber notificações.', el('button', { class: 'bt', onclick: () => sai(true) }, 'Sair deste aparelho'))];
}
async function sai(dele) { if (dele) try { const s = await inscricao(); if (s) { await pede({ acao: 'desligar_aviso', aparelho: JSON.stringify(s) }).catch(() => {}); await s.unsubscribe(); } guarda('avisos'); } catch (e) {} passe = ''; guarda('passe'); pronto = false; D = { leads: [], msgs: [], fichas: [], links: [], horas: 12 }; C = []; rasc = {}; if (dele) { guarda('vistos'); vistos = {}; navigator.clearAppBadge?.().catch(() => {}); } entrar(dele ? '' : 'Entre de novo para continuar.'); }
function entrar(msg = '') {
  if ($('entra')) return; const u = el('input', { id: 'u', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', value: 'marcel', required: true }), s = el('input', { id: 's', type: 'password', name: 'password', autocomplete: 'current-password', required: true }), e = el('p', { class: 'erro', role: 'alert' }, msg), b = el('button', { class: 'bt forte' }, 'Entrar');
  $('app').replaceChildren(el('div', { class: 'entra', id: 'entra' }, el('form', { onsubmit: async ev => { ev.preventDefault(); b.disabled = true; b.textContent = 'Entrando'; e.textContent = '';
    try { const r = await fetch(API + '-entrar', { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { authorization: 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(u.value.trim() + ':' + s.value))) }, signal: AbortSignal.timeout(25000) }); if (r.status === 401 || r.status === 403) e.textContent = 'Usuário ou senha não conferem.'; else { const j = await r.json(); if (!j.ok) throw 0; s.value = ''; passe = j.passe; guarda('passe', passe); $('app').replaceChildren(); pinta(); await atualiza(); confereAvisos(); return; } } catch (x) { e.textContent = 'Sem resposta do sistema. Tente de novo em instantes.'; } b.disabled = false; b.textContent = 'Entrar'; } }, el('div', 'marca', logo(), 'M9 CRM'), el('p', '', 'É a mesma senha que você criou para a tela das conversas.'), el('label', '', 'Usuário', u), el('label', '', 'Senha', s), e, b)));
}

addEventListener('hashchange', rota); addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (tela === 'mais' && passe) pinta(true); }); addEventListener('appinstalled', () => { instalar = null; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && passe) { atualiza().then(() => { if (aberto && pronto) pintaChat(); }); gira(); } });
if ('serviceWorker' in navigator && !EXEMPLO) { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { if (e.data && 'abrir' in e.data) { if (passe) atualiza(); vai(e.data.abrir ? 'c=' + Number(e.data.abrir) : 'hoje'); } }); }
(async () => { if (EXEMPLO) { await new Promise((ok, no) => document.head.append(el('script', { src: 'exemplo.js', onload: ok, onerror: no }))); demo = window.M9_EXEMPLO; } rota(); if (passe) { await atualiza(); confereAvisos(); } gira(); })();
