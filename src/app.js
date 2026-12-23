// M9 Oficina · versão 2. Sem bibliotecas.
// A ideia central: o visitante digita o nome do negócio e ele aparece no letreiro da loja,
// nos sites-conceito, no endereço do navegador e na mensagem do WhatsApp.
const TX = JSON.parse(document.getElementById('textos').textContent);
const raiz = document.documentElement, calmo = raiz.classList.contains('calmo');
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const entre = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rampa = (x, a, b) => { const t = entre((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const deitado = matchMedia('(min-width: 901px) and (min-aspect-ratio: 1/1)');
const rato = matchMedia('(hover: hover) and (pointer: fine)');

// ---------- letreiro: a foto tem 1672 px de largura; o plano do nome acompanha a escala dela ----------
const mede = new ResizeObserver((es) => es.forEach(({ target: q }) => q.style.setProperty('--k', q.offsetWidth / 1672)));
$$('.quadro').forEach((q) => mede.observe(q));

const regua = document.body.appendChild(Object.assign(document.createElement('span'), { className: 'regua' }));
function encaixa(txt) { // letra larga quando o nome é curto, estreita quando é comprido
  const cabe = 1690; let corpo = txt.length < 10 ? 232 : 206;
  regua.textContent = txt.toLocaleUpperCase(raiz.lang); regua.style.fontSize = corpo + 'px';
  const larg = (w) => { regua.style.fontStretch = w + '%'; return regua.offsetWidth; };
  let a = 62, b = 125;
  if (larg(b) <= cabe) a = b;
  else if (larg(a) > cabe) corpo = Math.floor(corpo * cabe / regua.offsetWidth);
  else for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (larg(m) <= cabe) a = m; else b = m; }
  raiz.style.setProperty('--lw', a.toFixed(1) + '%'); raiz.style.setProperty('--lt', corpo + 'px');
}
const campos = $$('[data-nome-campo]'), placas = $$('[data-letreiro]'), enderecos = $$('[data-endereco]');
let nome = '';
const endereco = (n) => { const s = n.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').replace(/[^a-z0-9]/gi, '').toLowerCase(); return s ? s + TX.fimEnd : TX.endereco; };
function pinta(txt, vazio) { placas.forEach((p) => { p.textContent = txt; }); raiz.classList.toggle('sem-nome', vazio); encaixa(txt); }
function batiza(n, origem) {
  nome = n.trim();
  campos.forEach((c) => { if (c !== origem) c.value = n; });
  pinta(nome || TX.aqui, !nome);
  enderecos.forEach((e) => { e.textContent = endereco(nome); });
  $$('.tela iframe').forEach((f) => f.contentWindow?.postMessage({ m9nome: nome }, location.origin));
  try { sessionStorage.setItem('m9nome', nome); } catch { /* navegação privada */ }
  linkSite();
}
campos.forEach((c) => c.addEventListener('input', () => { parou = true; batiza(c.value, c); }));

// quem não digita vê a ideia sozinho: a loja experimenta dois nomes e volta a esperar o seu
let parou = calmo;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function ensaio() {
  await pausa(1500);
  for (const ex of TX.ensaio) {
    for (let i = 1; i <= ex.length && !parou; i++) { pinta(ex.slice(0, i), false); await pausa(70); }
    for (let i = 0; i < 18 && !parou; i++) await pausa(100);
    if (parou) return;
  }
  pinta(TX.aqui, true);
}
campos.forEach((c) => c.addEventListener('focus', () => { if (!parou) { parou = true; if (!nome) pinta(TX.aqui, true); } }));

// ---------- a loja acende quando as duas fotos chegam ----------
(async () => {
  const fotos = $$('#fachada img');
  await Promise.race([Promise.all(fotos.map((i) => i.decode().catch(() => {}))), pausa(3500)]);
  await Promise.race([document.fonts.ready, pausa(1200)]);
  let guardado = ''; try { guardado = sessionStorage.getItem('m9nome') || ''; } catch { /* idem */ }
  if (guardado) parou = true;
  batiza(guardado);
  if (!calmo) { await pausa(window.__instantaneo ? 0 : 450); raiz.classList.add('acesa'); }
  window.__m9pronto = true;
  if (!parou) ensaio();
})();

// ---------- sites-conceito dentro do navegador e do telefone ----------
const mostra = $('#mostra'), abas = $$('[role=tab]'), abrir = $('#abrirSite'), telas = $$('.tela');
let site = abas[0].dataset.site, carregou = false;
function linkSite() { abrir.href = site + (nome ? '?n=' + encodeURIComponent(nome) : ''); }
const ajusta = (t) => { // o site é desenhado no tamanho real e encolhido para caber na moldura
  const e = t.offsetWidth / t.dataset.tela; if (!e) return;
  t.style.setProperty('--e', e); $$('iframe', t).forEach((f) => { f.style.width = t.dataset.tela + 'px'; f.style.height = t.offsetHeight / e + 'px'; });
};
new ResizeObserver((es) => es.forEach(({ target }) => { ajusta(target); if (carregou && target.offsetWidth && !$('iframe', target)) poe(target); })).observe(telas[0]);
new ResizeObserver((es) => es.forEach(({ target }) => { ajusta(target); if (carregou && target.offsetWidth && !$('iframe', target)) poe(target); })).observe(telas[1]);
function poe(t) {
  if (!t.offsetWidth) return;
  const f = Object.assign(document.createElement('iframe'), { title: TX.quadro, tabIndex: -1 });
  f.setAttribute('aria-hidden', 'true'); f.setAttribute('scrolling', 'no');
  f.src = site + '?f=1&n=' + encodeURIComponent(nome);
  f.addEventListener('load', async () => {
    const d = f.contentDocument; if (d?.fonts) await Promise.race([d.fonts.ready, pausa(900)]);
    if (!f.isConnected) return;
    f.contentWindow.postMessage({ m9nome: nome }, location.origin); f.classList.add('on');
    setTimeout(() => $$('iframe', t).forEach((o) => { if (o !== f && $$('iframe', t).indexOf(o) < $$('iframe', t).indexOf(f)) o.remove(); }), 500);
  });
  t.append(f); ajusta(t);
}
function escolhe(aba, foco) {
  abas.forEach((a) => { a.setAttribute('aria-selected', a === aba); a.tabIndex = a === aba ? 0 : -1; });
  mostra.setAttribute('aria-labelledby', aba.id); if (foco) aba.focus();
  if (site === aba.dataset.site) return;
  site = aba.dataset.site; rolagem = 0; linkSite(); if (carregou) telas.forEach(poe);
}
abas.forEach((a, i) => {
  a.addEventListener('click', () => escolhe(a));
  a.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); escolhe(abas[(i + d + abas.length) % abas.length], true); }
  });
});
new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { carregou = true; telas.forEach(poe); o.disconnect(); } }, { rootMargin: '700px' }).observe(mostra);
mostra.addEventListener('click', () => abrir.click());

// passar o mouse rola o site-conceito, para mostrar que a página é de verdade; no toque, ele passeia sozinho
let rolagem = 0, rumo = 0, visto = false, relogio = 0;
function passeia(agora) {
  const dt = Math.min(.05, (agora - relogio) / 1000 || 0); relogio = agora;
  if (rumo > 0) rolagem += dt * 190; else rolagem += (0 - rolagem) * Math.min(1, dt * 5);
  let fim = true;
  $$('.tela iframe.on').forEach((f) => {
    const w = f.contentWindow, max = w.document.documentElement.scrollHeight - w.innerHeight;
    const y = Math.min(rolagem, max); w.scrollTo(0, y); if (rumo > 0 ? y < max : y > .5) fim = false;
  });
  if (!fim) requestAnimationFrame(passeia); else { relogio = 0; if (rumo < 0) rolagem = 0; anda = false; if (!rato.matches && visto) agenda(rumo > 0 ? -1 : 1, rumo > 0 ? 1600 : 3500); }
}
let anda = false, espera = 0;
function vai(r) { rumo = r; if (!anda) { anda = true; relogio = performance.now(); requestAnimationFrame(passeia); } }
function agenda(r, ms) { clearTimeout(espera); espera = setTimeout(() => visto && vai(r), ms); }
if (!calmo) {
  mostra.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') vai(1); });
  mostra.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') vai(-1); });
  new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (rato.matches) return; if (visto) agenda(1, 3000); else { clearTimeout(espera); vai(-1); } }, { threshold: .55 }).observe(mostra);
}

// ---------- rolagem: a câmera chega na porta; a loja sai da planta, sobe e abre ----------
const abre = $('.abre'), passos = $('.passos'), obra = $('#obra'), pronta = $('#pronta'), nivel = $('#nivel'), itens = $$('#lista-passos li');
let p = calmo ? 1 : 0, alvo = p, rodando = false;
const solta = matchMedia('(max-width: 900px) and (max-height: 520px) and (orientation: landscape)'); // celular deitado: a cena não fica presa, então a obra anda enquanto a foto entra na tela
function lePassos() { const r = passos.getBoundingClientRect(); return entre(solta.matches ? (innerHeight * .75 - r.top) / (innerHeight * 1.05) : -r.top / Math.max(1, r.height - innerHeight)); }
function monta() {
  const o = rampa(p, .2, .42), a = rampa(p, .57, .8), sobe = a > 0 ? a : o;
  obra.style.setProperty('--c', o * 100 + '%'); pronta.style.setProperty('--c', a * 100 + '%');
  nivel.style.setProperty('--n', sobe * 100 + '%'); nivel.style.setProperty('--no', sobe > .001 && sobe < .999 ? 1 : 0);
  const i = p < .3 ? 0 : p < .68 ? 1 : 2; itens.forEach((li, n) => li.classList.toggle('ativo', n === i));
}
function anima() {
  p += (alvo - p) * (window.__instantaneo ? 1 : .14); if (Math.abs(alvo - p) < .0006) p = alvo;
  monta(); if (p !== alvo) requestAnimationFrame(anima); else rodando = false;
}
function aoRolar() {
  raiz.classList.toggle('solto', scrollY > 24);
  if (calmo) return;
  if (deitado.matches) { const k = entre(scrollY / (innerHeight * .95)); abre.style.setProperty('--zoom', 1 + .3 * k * k + .06 * k); abre.style.setProperty('--fala', 1 - rampa(k, .18, .62)); } else { abre.style.removeProperty('--zoom'); abre.style.removeProperty('--fala'); }
  alvo = lePassos(); if (alvo !== p && !rodando) { rodando = true; requestAnimationFrame(anima); }
}
addEventListener('scroll', aoRolar, { passive: true }); addEventListener('resize', aoRolar); if (!calmo) monta(); aoRolar();

// ---------- vídeo: toca só quando aparece ----------
const rolo = $('#rolo'), roloBt = $('#rolo-bt'); let quis = true;
const estado = () => { const t = !rolo.paused; rolo.parentElement.classList.toggle('tocando', t); roloBt.setAttribute('aria-label', t ? TX.pausar : TX.tocar); };
['play', 'pause'].forEach((e) => rolo.addEventListener(e, estado));
const toca = () => { if (!rolo.src) rolo.src = rolo.dataset.src; rolo.play().catch(() => {}); };
roloBt.addEventListener('click', () => { quis = rolo.paused; if (quis) toca(); else rolo.pause(); });
if (calmo) quis = false;
new IntersectionObserver(([e]) => { if (e.isIntersecting && quis) toca(); else if (!e.isIntersecting && !rolo.paused) rolo.pause(); }, { threshold: .35 }).observe(rolo);

// ---------- tech: cada tarefa acende um pedaço da loja ----------
const LUZ = [['70.5%', '54%'], ['84.5%', '55%'], ['92%', '47%']]; // balcão com o aparelho, mesa com a tela, depósito com o fio de luz
const dentro = $('#dentro'), tarefas = $$('#tarefas button'); let vez = -1, ronda = 0;
function acende(i) { vez = i; dentro.classList.add('focada'); dentro.style.setProperty('--lx', LUZ[i][0]); dentro.style.setProperty('--ly', LUZ[i][1]); tarefas.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); }
tarefas.forEach((b, i) => { b.setAttribute('aria-pressed', false); ['click', 'focus', 'pointerenter'].forEach((ev) => b.addEventListener(ev, () => { clearInterval(ronda); ronda = -1; acende(i); })); });
new IntersectionObserver(([e]) => {
  if (ronda === -1) return; clearInterval(ronda); ronda = 0;
  if (e.isIntersecting) { acende(vez < 0 ? 0 : vez); if (!calmo) ronda = setInterval(() => acende((vez + 1) % 3), 3200); }
}, { threshold: .4 }).observe($('.tech-texto'));

// ---------- contato: monta a mensagem e abre o WhatsApp ----------
const contato = $('#contato');
function mensagem() {
  const q = $$('[name=quero]:checked', contato).map((i) => i.value), m = TX.msg;
  const lista = q.length > 1 ? q.slice(0, -1).join(', ') + m.e + q.at(-1) : q[0];
  return [m.oi, nome && m.nome.replace('{n}', nome), lista && m.quero.replace('{q}', lista), m.fim].filter(Boolean).join(' ');
}
contato.addEventListener('submit', (e) => { e.preventDefault(); const u = `https://wa.me/${TX.waNum}?text=${encodeURIComponent(mensagem())}`; window.__m9link = u; if (!window.__instantaneo && !window.open(u, '_blank', 'noopener')) { /* noopener devolve null mesmo quando abre */ } });
$('#porEmail')?.addEventListener('click', (e) => { e.currentTarget.href = `mailto:${TX.email}?subject=${encodeURIComponent(TX.msg.assunto + (nome ? ': ' + nome : ''))}&body=${encodeURIComponent(mensagem())}`; });
$$('form[data-ir]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); $(f.dataset.ir).scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); }));

// ---------- barra do celular: entra depois da abertura e sai no contato ou com o teclado aberto ----------
const barra = $('#barra'), visiveis = new Set(); let digitando = false;
const barraAjusta = () => { barra.classList.toggle('on', !visiveis.size && !digitando); raiz.classList.toggle('passou', !visiveis.size); };
const vigia = new IntersectionObserver((es) => { es.forEach((e) => visiveis[e.isIntersecting ? 'add' : 'delete'](e.target)); barraAjusta(); }, { rootMargin: '-15% 0px' });
[$('.nome'), $('.fim'), $('.abre-titulo')].forEach((e) => vigia.observe(e));
addEventListener('focusin', (e) => { digitando = e.target.matches('input[type=text]'); barraAjusta(); }); addEventListener('focusout', () => { digitando = false; barraAjusta(); });
