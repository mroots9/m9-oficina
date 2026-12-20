// M9 Oficina · versão foto + vídeo do roteiro "Coordenada M9"
// Cada folha tem uma foto da maquete (parada). Entre as paradas, um vídeo curto rola junto com a página
// (quando existir); sem vídeo, a troca é um empurrão de câmera com fusão. A Lente M9 vive na Folha 1.
const TX = JSON.parse(document.getElementById('textos').textContent);
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const palco = $('palco'), cena = $('cena'), janela = $('janela'), lente = $('lente'), sombra = $('sombra'), vidro = $('vidro'), etiqueta = $('etiqueta');
const paradas = [...document.querySelectorAll('.parada')];
const folhas = [...document.querySelectorAll('.folha')];
let W = innerWidth, H = innerHeight, celular = W < 760;
const ease = (t) => t * t * (3 - 2 * t);
const faixa = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// ---------- pontos medidos nas fotos (fração da imagem) ----------
const COMODOS = {
  vendas: { x: 0.49, y: 0.57 }, atendimento: { x: 0.69, y: 0.54 }, entrega: { x: 0.84, y: 0.56 },
  equipe: { x: 0.53, y: 0.28 }, estoque: { x: 0.67, y: 0.31 }, financeiro: { x: 0.885, y: 0.37 },
};
const ORDEM = ['vendas', 'atendimento', 'entrega', 'financeiro', 'estoque', 'equipe'];
// onde a câmera "entra" em cada troca: o empurrão aponta para cá (fração da imagem de saída)
const FOCO = [{ x: 0.67, y: 0.31 }, { x: 0.53, y: 0.33 }, { x: 0.6, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.45 }, { x: 0.5, y: 0.5 }];
const PULSO = { x: 0.497, y: 0.333 }; // célula âmbar do estoque na planta (f6)

const fotoBase = paradas[0].querySelector('.foto');
function caixaImg(img = fotoBase) {
  const iw = img.naturalWidth || 1672, ih = img.naturalHeight || 941;
  const r = img.getBoundingClientRect(); const esc = Math.max(r.width / iw, r.height / ih);
  const dw = iw * esc, dh = ih * esc; const pos = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
  return { x: r.left + (r.width - dw) * pos[0] / 100, y: r.top + (r.height - dh) * pos[1] / 100, w: dw, h: dh };
}
const naTela = (p, img) => { const c = caixaImg(img); return { x: c.x + p.x * c.w, y: c.y + p.y * c.h }; };

// ---------- vídeos de transição (opcionais): data-trans="i" vai da parada i para i+1 ----------
const trans = [...document.querySelectorAll('video.trans')].map((v) => ({ v, i: Number(v.dataset.trans), pronto: false }));
// o vídeo só entra quando já desenhou um quadro de verdade (iPhone não pinta nada antes de um play);
// até lá, a troca usa a fusão das fotos, então nunca aparece tela preta
function escorvar(t) {
  if (t.escorvado) return; t.escorvado = true;
  const p = t.v.play(); if (p && p.then) p.then(() => { t.v.pause(); t.v.currentTime = 0; }).catch(() => { t.escorvado = false; });
}
trans.forEach((t) => {
  t.v.muted = true; t.v.playsInline = true;
  const marca = () => { if (t.v.readyState >= 2) t.pronto = true; };
  if (t.v.requestVideoFrameCallback) t.v.requestVideoFrameCallback(marca); t.v.addEventListener('seeked', marca); t.v.addEventListener('playing', marca);
  t.v.addEventListener('loadeddata', () => escorvar(t)); if (t.v.readyState >= 2) escorvar(t);
});
['scroll', 'pointerdown', 'touchstart'].forEach((ev) => addEventListener(ev, () => trans.forEach(escorvar), { passive: true, once: true }));

// ---------- estado e interface (calculadora, chave antes/depois, produtos, WhatsApp) ----------
const estado = { escolha: null, horas: null, horasNum: 0, chaveUsuario: null, autoDepois: false, produto: 'atendimento', introFeita: false };
let f = 0, fAlvo = 0;
(function iniciarInterface() {
  const ind = $('folhaInd'), horasEl = $('horas'), ex = $('exemplo'), chaveTxt = $('chaveTexto'), bA = $('bAntes'), bD = $('bDepois');
  const nomeOp = (v) => TX.op[v] || '';
  const linkWA = () => {
    let msg = TX.wa.sem;
    if (estado.escolha) msg = (estado.horas ? TX.wa.com.replace('{h}', estado.horas) : TX.wa.so).replace('{g}', nomeOp(estado.escolha));
    const href = `https://wa.me/${TX.waNum}?text=${encodeURIComponent(msg)}`;
    document.querySelectorAll('[data-wa-principal]').forEach((a) => { a.href = href; });
    const r = $('resumo'), rt = $('resumoTxt');
    if (estado.escolha) { r.classList.add('on'); rt.textContent = nomeOp(estado.escolha) + (estado.horas ? ` · ${estado.horas} ${TX.res}` : ''); }
  };
  const loc = TX.lang === 'en' ? 'en-US' : 'pt-BR';
  const recalc = () => {
    const v = ['vezes', 'minutos', 'dias'].map((id) => parseFloat($(id).value));
    if (v.every((n) => n > 0)) { const h = (v[0] * v[1] * v[2]) / 60; estado.horas = (h < 10 ? Math.round(h * 10) / 10 : Math.round(h)).toLocaleString(loc); estado.horasNum = h; }
    else { estado.horas = null; estado.horasNum = 0; }
    horasEl.textContent = estado.horas ?? '—'; atualizaChave(); linkWA();
  };
  document.querySelectorAll('[data-passo]').forEach((b) => b.addEventListener('click', () => { const i = $(b.dataset.passo); i.value = Math.max(0, (parseFloat(i.value) || 0) + Number(b.dataset.d)); recalc(); }));
  ['vezes', 'minutos', 'dias'].forEach((id) => $(id).addEventListener('input', recalc));
  document.querySelectorAll('input[name="gargalo"]').forEach((r) => r.addEventListener('change', () => {
    estado.escolha = r.value; ex.textContent = TX.ex[r.value] || TX.ex.estoque; linkWA();
  }));
  function atualizaChave() {
    const depois = estado.chaveUsuario === 'depois' || (estado.chaveUsuario === null && estado.autoDepois);
    bA.setAttribute('aria-pressed', String(!depois)); bD.setAttribute('aria-pressed', String(depois));
    chaveTxt.textContent = depois ? TX.depoisTxt : (estado.horas ? `${estado.horas} ${TX.antesTxt}` : TX.antesSem);
    $('f3depois').classList.toggle('on', depois);
  }
  estado.atualizaChave = atualizaChave;
  bA.addEventListener('click', () => { estado.chaveUsuario = 'antes'; atualizaChave(); });
  bD.addEventListener('click', () => { estado.chaveUsuario = 'depois'; atualizaChave(); });
  document.querySelectorAll('[data-produto]').forEach((c) => c.addEventListener('click', () => {
    estado.produto = c.dataset.produto;
    document.querySelectorAll('[data-produto]').forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
    document.querySelectorAll('[data-demo]').forEach((d) => d.classList.toggle('on', d.dataset.demo === estado.produto));
    $('f4gerente').classList.toggle('on', estado.produto !== 'atendimento');
  }));
  const ler = () => {
    const meio = 1; let alvo = 0; // régua no topo da tela: a página parada no início é f = 0
    for (let i = 0; i < folhas.length; i++) { const r = folhas[i].getBoundingClientRect(); if (r.top <= meio && r.bottom > meio) { alvo = i + Math.min(0.999, (meio - r.top) / r.height); break; } if (r.top > meio) { alvo = i; break; } alvo = i + 0.999; }
    fAlvo = Math.max(0, Math.min(folhas.length - 0.001, alvo)); const ativa = Math.min(folhas.length - 1, Math.floor(fAlvo));
    ind.innerHTML = `${TX.folha} <b>${String(ativa + 1).padStart(2, '0')}</b>/06`;
    folhas.forEach((s, i) => { if (i === ativa && !s.classList.contains('aberto') && (i > 0 || estado.introFeita)) setTimeout(() => s.classList.add('aberto'), 250); });
    if (ativa !== 2) estado.chaveUsuario = null;
  };
  addEventListener('scroll', ler, { passive: true }); ler();
})();

// ---------- lente: mola amortecida que segue o mouse; varre os cômodos quando ninguém mexe ----------
const pos = { x: W * 0.75, y: H * 0.45 }, vel = { x: 0, y: 0 }; let alvo = { ...pos };
let ultimoMouse = -1e9, aberta = false, varredura = 0, atual = '', px = 0, py = 0;
let D = celular ? 200 : Math.min(360, W * 0.24);
lente.style.setProperty('--d', D + 'px'); sombra.style.setProperty('--d', D + 'px');
const naLoja = () => f < 0.95;
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || !naLoja()) return; alvo = { x: e.clientX, y: e.clientY }; ultimoMouse = performance.now(); });
addEventListener('pointerdown', (e) => {
  if (!naLoja() || (e.target.closest && e.target.closest('.bloco, .topo, .barra, a, button'))) return;
  alvo = { x: e.clientX, y: e.clientY }; ultimoMouse = performance.now(); if (e.pointerType === 'touch') alvo = maisPerto(alvo);
});
function maisPerto(p) { let m = null, dm = 1e9; for (const k in COMODOS) { const q = naTela(COMODOS[k]); const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < dm) { dm = d; m = q; } } return m; }
function comodoSob(p) { let m = null, dm = 1e9; for (const k in COMODOS) { const q = naTela(COMODOS[k]); const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < dm) { dm = d; m = k; } } return dm < D * 0.6 ? m : null; }
function varrer(k) { const n = ORDEM.length - 1, x = Math.min(n - 1e-6, k * n), i = Math.floor(x), u = ease(x - i); const a = naTela(COMODOS[ORDEM[i]]), b = naTela(COMODOS[ORDEM[i + 1]]); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }; }

// ---------- poeira no feixe de luz fria ----------
const cv = $('poeira'), g = cv.getContext('2d'); let graos = [];
function poeiraIni() { cv.width = W; cv.height = H; graos = Array.from({ length: celular ? 26 : 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.4 + Math.random() * 1.4, vx: 2 + Math.random() * 6, vy: -1 + Math.random() * 3, f: Math.random() * 6.28 })); }
function poeira(dt, forca) {
  g.clearRect(0, 0, W, H); if (reduz || forca <= 0) return;
  for (const p of graos) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.f += dt; if (p.x > W + 5) p.x = -5; if (p.y > H + 5) p.y = -5; if (p.y < -5) p.y = H + 5;
    const feixe = Math.max(0, 1 - Math.abs((p.y / H) - (0.15 + (p.x / W) * 0.55)) * 3.2);
    const a = forca * feixe * (0.25 + 0.25 * Math.sin(p.f * 1.3)); if (a <= 0.01) continue;
    g.fillStyle = `rgba(220,232,245,${a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
  }
}
poeiraIni();

// ---------- laço ----------
let ultimo = performance.now(), t0 = ultimo;
function quadro(agora) {
  const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora; const t = (agora - t0) / 1000;
  f += (fAlvo - f) * (reduz || window.__instantaneo ? 1 : Math.min(1, dt * 6));
  if (t > 1.2 && !aberta) { aberta = true; lente.classList.add('on'); }
  if (t > 2.2 && !estado.introFeita) { estado.introFeita = true; folhas[0].classList.add('aberto'); }
  const autoDepois = f > 2.4; if (autoDepois !== estado.autoDepois) { estado.autoDepois = autoDepois; estado.atualizaChave(); }

  // paradas: a parada i fica cheia até 55% da folha; no resto, empurra a câmera para o foco e funde com a próxima
  // a Folha 1 só troca depois do mergulho da lente (até 0,75); as outras trocam no fim da folha
  const i0 = Math.min(paradas.length - 1, Math.floor(f)), k = ease(faixa(i0 === 0 ? 0.78 : 0.55, 1, f - i0));
  const tv = trans.find((x) => x.i === i0 && x.pronto);
  paradas.forEach((p, i) => {
    let op = 0, esc = 1, ox = 0, oy = 0;
    if (i === i0) { op = tv ? (k > 0 ? 0 : 1) : 1 - faixa(0.35, 1, k); esc = 1 + k * 0.22; const fo = FOCO[i]; ox = (0.5 - fo.x) * k * 0.22 * 100; oy = (0.5 - fo.y) * k * 0.22 * 100; }
    else if (i === i0 + 1) { op = tv ? (k >= 0.999 ? 1 : 0) : faixa(0.25, 0.9, k); esc = 1.08 - k * 0.08; }
    p.style.opacity = op; p.style.visibility = op > 0.001 ? 'visible' : 'hidden';
    p.style.transform = `translate(${ox}%, ${oy}%) scale(${esc})`;
  });
  trans.forEach((x) => {
    const ativo = x === tv && k > 0 && k < 0.999;
    x.v.style.opacity = ativo ? 1 : 0;
    if (ativo && x.v.duration) { const alvoT = k * (x.v.duration - 0.05); if (Math.abs(x.v.currentTime - alvoT) > 0.03) x.v.currentTime = alvoT; }
  });

  // lente (Folha 1): segue, varre, e mergulha (cresce até a tela inteira) no fim da folha
  const ocioso = agora - ultimoMouse > 4000;
  if (celular && ocioso) alvo = varrer(Math.min(0.999, 0.05 + f * 1.4));
  else if (ocioso) { varredura += dt * 0.07; alvo = varrer((Math.sin(varredura * Math.PI * 2 - Math.PI / 2) + 1) / 2); }
  const kk = 60, c = 2 * Math.sqrt(kk);
  for (const e of ['x', 'y']) { const a = kk * (alvo[e] - pos[e]) - c * vel[e]; vel[e] += a * dt; pos[e] += vel[e] * dt; if (reduz) pos[e] = alvo[e]; }
  const em = ease(faixa(0.3, 0.75, f));
  const raio = D * 0.372 + em * Math.hypot(W, H);
  const rc = cena.getBoundingClientRect(), lx = pos.x - rc.left, ly = pos.y - rc.top, amp = 1 + 0.08 * (1 - em);
  const tr = `translate(${lx}px, ${ly}px) scale(${amp}) translate(${-lx}px, ${-ly}px)`;
  for (const img of janela.children) img.style.transform = tr;
  janela.style.clipPath = aberta ? `circle(${raio}px at ${lx}px ${ly}px)` : 'circle(0px at -100px -100px)';
  const lenteOp = aberta ? 1 - em : 0;
  lente.style.opacity = lenteOp; sombra.style.opacity = lenteOp * 0.9;
  lente.style.transform = `translate(${pos.x}px, ${pos.y}px) scale(${1 + em * 6})`;
  sombra.style.transform = `translate(${pos.x + D * 0.16 + vel.x * 0.02}px, ${pos.y + D * 0.22 + vel.y * 0.02}px) scale(${1 + em * 6})`;
  vidro.style.setProperty('--bx', (35 - vel.x * 0.02) + '%'); vidro.style.setProperty('--by', (28 - vel.y * 0.02) + '%');
  document.body.classList.toggle('com-lente', naLoja() && lenteOp > 0.5);
  lente.classList.toggle('marcou', Math.hypot(vel.x, vel.y) < 40 && lenteOp > 0.95);
  const nome = lenteOp > 0.95 ? comodoSob(pos) : null;
  if (nome && nome !== atual) { atual = nome; const [a, b] = TX.comodos[nome]; etiqueta.innerHTML = `<b>${a}</b>${b}`; }
  etiqueta.style.opacity = nome ? 1 : 0;
  etiqueta.style.transform = `translate(${Math.min(W - 270, pos.x + D * 0.42)}px, ${Math.max(80, pos.y - D * 0.45)}px)`;

  // paralaxe leve com o mouse (desktop)
  if (!celular && !reduz) { const tx = naLoja() ? (alvo.x / W - 0.5) * -14 : 0, ty = naLoja() ? (alvo.y / H - 0.5) * -10 : 0; px += (tx - px) * 0.06; py += (ty - py) * 0.06; cena.style.transform = `translate(${px}px, ${py}px)`; }

  // Folha 6: quadrado âmbar pulsando no cômodo que trava
  const pulso = $('pulso'), on6 = f > 4.9;
  pulso.classList.toggle('on', on6);
  if (on6) { const q = naTela(PULSO, paradas[5].querySelector('.foto')), r6 = paradas[5].getBoundingClientRect(); pulso.style.left = (q.x - r6.left) + 'px'; pulso.style.top = (q.y - r6.top) + 'px'; }

  poeira(dt, f < 1 || (f > 3.9 && f < 5) ? 1 : 0.35);
  requestAnimationFrame(quadro);
}
addEventListener('resize', () => { W = innerWidth; H = innerHeight; celular = W < 760; poeiraIni(); D = celular ? 200 : Math.min(360, W * 0.24); lente.style.setProperty('--d', D + 'px'); sombra.style.setProperty('--d', D + 'px'); });
Promise.all([...paradas[0].querySelectorAll('img')].map((i) => i.decode().catch(() => {}))).then(() => {
  t0 = performance.now(); document.body.classList.add('entrada'); requestAnimationFrame(quadro); window.__m9pronto = true;
});
window.__m9 = { estado, get f() { return f; } };
