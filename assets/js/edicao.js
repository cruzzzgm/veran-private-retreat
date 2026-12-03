/* VÉRAN — Autonomous Edition v2. Um laço de rolagem (rAF) alimenta as cenas por variáveis CSS; o CSS desenha.
   Sem bibliotecas. Movimento reduzido: estados finais, sem cenas presas. */
(function () {
  'use strict';
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const retrato = matchMedia('(orientation: portrait)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (x) => 1 - Math.pow(1 - x, 3);

  /* ---------- curvas de nível (determinísticas), desenhadas por stroke-dashoffset ---------- */
  $$('svg[data-cotas]').forEach((svg, k) => {
    const n = +svg.dataset.cotas, ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < n; i++) {
      const base = 600 * (i + 1) / (n + 1), f1 = 1.2 + ((i * 7 + k * 3) % 5) * .35, f2 = 2.6 + ((i * 3 + k) % 4) * .5;
      const a1 = 26 + ((i * 11 + k * 5) % 7) * 5, a2 = 10 + ((i * 5) % 4) * 4, fase = i * .9 + k * 1.7;
      let d = '';
      for (let x = 0; x <= 1000; x += 20) {
        const t = x / 1000 * Math.PI * 2;
        d += (x ? ' L' : 'M') + x + ' ' + (base + Math.sin(t * f1 + fase) * a1 + Math.sin(t * f2 + fase * 1.6) * a2).toFixed(1);
      }
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d); p.setAttribute('pathLength', '1'); svg.appendChild(p);
    }
  });


  /* ---------- manifesto: palavras acendem com a leitura (nome acessível íntegro no h2) ---------- */
  const frase = $('[data-palavras]');
  let palavras = [];
  if (frase) {
    const texto = frase.textContent.trim();
    frase.setAttribute('aria-label', texto);
    frase.innerHTML = texto.split(/\s+/).map((w) => `<span class="palavra" aria-hidden="true">${w}</span>`).join(' ');
    palavras = $$('.palavra', frase);
  }

  /* ---------- hero: a marca e o texto nunca disputam o mesmo espaço ----------
     Medido em layout (offsets, sem transformações): se o topo do bloco de texto invade a base da marca,
     o hero compacta em dois degraus. Recalcula ao redimensionar e quando as fontes carregam. */
  const hero = $('[data-cena="hero"]'), palco = $('[data-palco]'), marca = $('[data-marca]'), texto = $('[data-hero-texto]');
  function guardaHero() {
    if (!hero) return;
    hero.classList.remove('is-compacto', 'is-minimo');
    const folga = 20;
    const colide = () => {
      const baseMarca = palco.offsetTop + marca.offsetTop + marca.offsetHeight * .94;
      return texto.offsetTop < baseMarca + folga;
    };
    if (colide()) { hero.classList.add('is-compacto'); if (colide()) hero.classList.add('is-minimo'); }
  }

  /* ---------- cenas ---------- */
  const manifesto = $('[data-cena="manifesto"]'), janela = $('[data-cena="janela"]'), arq = $('[data-cena="arq"]');
  const dia = $('[data-cena="dia"]'), reservar = $('[data-cena="reservar"]'), fecho = $('[data-cena="fecho"]');
  const prancha = $('[data-prancha]'), legenda = $$('.arq__legenda li');
  const progresso = (el) => { const r = el.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - innerHeight)); };
  const entrada = (el, k = .4) => { const r = el.getBoundingClientRect(); return lim((innerHeight - r.top) / (innerHeight + r.height * k)); };

  /* um dia no VÉRAN */
  const quadros = $$('.quadro'), momentos = $$('.momento'), corpos = $$('.dia__corpo'), numero = $('[data-numero]');
  const barraDia = $('[data-progresso]');
  let passo = 0;
  function irPara(i) {
    if (i === passo) return;
    const antes = quadros[passo];
    quadros.forEach((q) => { if (q !== antes) q.classList.remove('is-saindo'); });
    antes.classList.remove('is-ativo'); antes.classList.add('is-saindo');
    const novo = quadros[i];
    const limpar = (e) => { if (!e || e.target === novo) { antes.classList.remove('is-saindo'); novo.removeEventListener('transitionend', limpar); } };
    if (reduz) limpar(); else novo.addEventListener('transitionend', limpar);
    novo.classList.add('is-ativo');
    momentos.forEach((m, j) => { m.classList.toggle('is-ativo', j === i); if (j === i) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
    // numeral e texto trocam quando a nova fotografia já cobre o quadro (meia transição), nunca sobre a foto anterior
    clearTimeout(irPara.t);
    irPara.t = setTimeout(() => {
      corpos.forEach((c, j) => c.classList.toggle('is-ativo', j === passo));
      numero.textContent = String(passo + 1).padStart(2, '0');
    }, reduz ? 0 : 480);
    if (barraDia) barraDia.style.setProperty('--passo', i + 1);
    dia.dataset.momento = i;   // a luz da superfície acompanha a hora do dia
    passo = i;
  }
  // os momentos também são botões: levam a rolagem até o passo (alternativa à rolagem presa)
  momentos.forEach((m, i) => m.addEventListener('click', () => {
    const topo = dia.getBoundingClientRect().top + scrollY, curso = dia.offsetHeight - innerHeight;
    window.scrollTo({ top: topo + curso * (i + .5) / quadros.length, behavior: reduz ? 'auto' : 'smooth' });
  }));

  let pedido = false;
  function quadro() {
    pedido = false;
    if (hero && !reduz) { const p = progresso(hero); hero.style.setProperty('--p', p.toFixed(4)); hero.classList.toggle('is-alem', p > .42); }
    if (manifesto) {
      const p = reduz ? 1 : progresso(manifesto);
      manifesto.style.setProperty('--p', p.toFixed(4));
      manifesto.style.setProperty('--tracado', lim(.25 + p * 1.3).toFixed(4));
      const acesas = Math.round(lim(.1 + p / .55) * palavras.length);
      palavras.forEach((w, i) => w.classList.toggle('is-acesa', i < acesas));
    }
    if (janela) {
      const p = reduz ? 1 : progresso(janela);
      const ui = reduz ? 1 : lim((p - .46) / .14);
      janela.style.setProperty('--e', suave(lim(p / .46)).toFixed(4));
      janela.style.setProperty('--ui', ui.toFixed(4));
      janela.classList.toggle('is-aberta', ui > .5);
    }
    if (arq) {
      // desktop: a prancha presa anota uma cota por vez; retrato: as cotas se desenham conforme a foto entra
      const p = reduz ? 1 : (retrato.matches ? lim((entrada(prancha, .2) - .12) / .42) : progresso(arq));   // retrato: completa com a foto no centro
      [1, 2, 3, 4].forEach((n, i) => {
        const c = reduz ? 1 : lim((p - (.06 + i * .2)) / .2);
        arq.style.setProperty('--c' + n, c.toFixed(4));
        legenda[i].classList.toggle('is-ativo', c > .7);
      });
    }
    if (dia) irPara(Math.min(quadros.length - 1, Math.floor(progresso(dia) * quadros.length)));
    if (reservar) reservar.style.setProperty('--p', reduz ? 1 : suave(entrada(reservar)).toFixed(4));
    if (fecho) fecho.style.setProperty('--f', reduz ? 1 : lim((entrada(fecho, .1) - .05) / .62).toFixed(4));
    topo();
  }
  const agenda = () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', () => { guardaHero(); agenda(); });

  /* ---------- cabeçalho: sólido após o hero, tom pela superfície que está de fato sob ele, seção ativa ---------- */
  const cab = $('[data-topo]'), navs = $$('.topo__nav a');
  function topo() {
    cab.classList.toggle('is-solido', scrollY > innerHeight * .6);
    // ponto central sob o cabeçalho: respeita as bordas curvas (os cantos da laje não contam como superfície clara)
    cab.style.pointerEvents = 'none';
    const sob = document.elementFromPoint(innerWidth / 2, Math.round(cab.offsetHeight * .5));
    cab.style.pointerEvents = '';
    const sup = sob && sob.closest('[data-tom]');
    cab.dataset.tom = sup && sup !== cab ? sup.dataset.tom : 'escuro';
    const meio = innerHeight / 2;
    navs.forEach((a) => {
      const r = $(a.getAttribute('href')).getBoundingClientRect();
      if (r.top <= meio && r.bottom > meio) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- menu (telas estreitas): diálogo com foco preso, Escape fecha, foco volta ao botão ---------- */
  const menu = $('[data-menu]'), abrir = $('[data-menu-abrir]'), fechar = $('[data-menu-fechar]');
  const focaveis = () => $$('a[href], button:not([disabled])', menu);
  const fecharMenu = (devolver = true) => { menu.hidden = true; abrir.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; if (devolver) abrir.focus(); };
  abrir.addEventListener('click', () => { menu.hidden = false; abrir.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; fechar.focus(); });
  fechar.addEventListener('click', () => fecharMenu());
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { fecharMenu(); return; }
    if (e.key !== 'Tab') return;
    const f = focaveis(), primeiro = f[0], ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
  });
  $$('a', menu).forEach((a) => a.addEventListener('click', () => fecharMenu(false)));

  /* ---------- suítes: abas + ambientes na própria janela (setas, teclado, gesto horizontal) ---------- */
  const abas = $$('[data-suite]'), ambs = $$('.amb'), nomeAmb = $('[data-amb-nome]'), chips = $('[data-chips]');
  const cta = $('[data-reservar-suite]'), painel = $('#painel-amb');
  const NOMES = { panorama: 'Suíte Panorama', signature: 'Suíte Signature' };
  let suite = 'panorama', amb = 0;
  const daSuite = () => ambs.filter((a) => a.dataset.de === suite);
  function pintar() {
    const lista = daSuite();
    ambs.forEach((a) => a.classList.toggle('is-ativo', a === lista[amb]));
    nomeAmb.textContent = `${NOMES[suite]}, ${lista[amb].dataset.amb}`;
    // ambientes nomeados: o visitante vê onde está e para onde pode ir
    chips.innerHTML = lista.map((a, i) => `<button type="button" class="chip" aria-pressed="${i === amb}" data-amb-i="${i}">${a.dataset.amb}</button>`).join('');
  }
  function escolher(id, focar) {
    suite = id; amb = 0;
    abas.forEach((b) => { const on = b.dataset.suite === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focar) b.focus(); });
    painel.setAttribute('aria-labelledby', 'tab-' + id);
    cta.href = 'reservas/?suite=' + id; cta.textContent = 'Reservar a ' + NOMES[id];
    pintar();
  }
  const mudarAmb = (d) => { const n = daSuite().length; if (n > 1) { amb = (amb + d + n) % n; pintar(); } };
  abas.forEach((b, i) => {
    b.addEventListener('click', () => escolher(b.dataset.suite));
    b.addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const n = (i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length;
      escolher(abas[n].dataset.suite, true);
    });
  });
  chips.addEventListener('click', (e) => { const b = e.target.closest('[data-amb-i]'); if (b) { amb = +b.dataset.ambI; pintar(); chips.querySelector(`[data-amb-i="${amb}"]`).focus(); } });
  // gesto horizontal na fotografia: troca de ambiente (e, na Panorama, alterna para a Signature)
  const quadroJanela = $('[data-janela]');
  let x0 = null, y0 = 0;
  quadroJanela.addEventListener('pointerdown', (e) => { if (janela.classList.contains('is-aberta')) { x0 = e.clientX; y0 = e.clientY; } });
  quadroJanela.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) < 44 || Math.abs(dy) > Math.abs(dx)) return;
    const d = dx < 0 ? 1 : -1;
    if (daSuite().length > 1) mudarAmb(d); else escolher(suite === 'panorama' ? 'signature' : 'panorama');
  });
  quadroJanela.addEventListener('pointercancel', () => { x0 = null; });

  /* ---------- formulários de estadia: campos vazios não vão na URL ---------- */
  $$('[data-estadia]').forEach((f) => f.addEventListener('submit', () => {
    const vazios = $$('input, select', f).filter((c) => !c.value);
    vazios.forEach((c) => { c.disabled = true; });
    setTimeout(() => vazios.forEach((c) => { c.disabled = false; }), 0);
  }));

  /* ---------- revelação editorial ---------- */
  const revelas = $$('.revela');
  if (reduz || !('IntersectionObserver' in window)) revelas.forEach((el) => el.classList.add('is-visivel'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visivel'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    revelas.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(el); });
  }

  /* ---------- intro: VÉRAN vazado sobre o resort; a câmera entra pelo traço do R (letra do meio) até o hero ----------
     Em toda carga (decidido no <head>, antes da 1ª pintura); não toca com movimento reduzido. Toque, tecla ou rolagem pula. */
  const intro = $('[data-intro]');
  if (intro && document.documentElement.classList.contains('intro-on')) {
    const txt = $('[data-intro-txt]', intro);
    let feito = false;
    const fim = () => {
      if (feito) return; feito = true;
      document.documentElement.classList.remove('intro-on', 'intro-espera');
      intro.remove(); guardaHero(); agenda();
    };
    let iniciou = false;
    const iniciar = () => {
      if (iniciou || feito) return; iniciou = true;
      const W = innerWidth, H = innerHeight;
      let ox = W / 2, oy = H / 2, traco = W / 30;
      // geometria medida do É (Archivo 800): traço de 11% a 36% da largura; vão inferior ~0,09 em abaixo do centro
      try { const e = txt.getExtentOfChar(2), fs = parseFloat(getComputedStyle(txt).fontSize);
        ox = e.x + e.width * .217; oy = H / 2 + fs * .09; traco = e.width * .233; } catch (e) { /* mira no centro */ }
      // a camada inteira (já rasterizada) é ampliada no compositor: fluido, sem redesenhar a máscara a cada quadro
      const svg = $('.intro__svg', intro);
      svg.style.transformOrigin = `${ox}px ${oy}px`; svg.style.willChange = 'transform';
      // zoom final: o traço do R cobre a tela inteira (com folga)
      const dur = 3400, Z = Math.min(120, Math.max(30, 1.8 * W / traco));   // um só movimento: começa lento, acelera, entra no R, a letra do meio
      const dx = W / 2 - ox, dy = H / 2 - oy;   // e desliza até o traço ficar no centro: a câmera entra nele
      txt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
      // zoom exponencial = câmera em velocidade constante; suavizado nas pontas (ease-in-out)
      const passos = [];
      for (let k = 0; k <= 32; k++) { const t = k / 32, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        passos.push({ transform: `translate(${(dx * e).toFixed(1)}px, ${(dy * e).toFixed(1)}px) scale(${Math.pow(Z, e).toFixed(3)})`, offset: t }); }
      svg.animate(passos, { duration: dur, easing: 'linear', fill: 'forwards' });
      intro.animate([{ opacity: 1 }, { opacity: 1, offset: .86 }, { opacity: 0 }], { duration: dur, fill: 'forwards' }).onfinish = fim;
      // o hero começa a entrar no meio do mergulho: o título já sobe dentro da letra enquanto ela se abre
      setTimeout(() => document.documentElement.classList.remove('intro-espera'), dur * .55);
      setTimeout(fim, dur + 1500);   // segurança contada do início do mergulho, não da carga (senão corta no meio)
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(iniciar));
    setTimeout(() => requestAnimationFrame(iniciar), 1800);   // fonte lenta: começa com a que houver
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, fim, { once: true, passive: true }));
  }

  pintar();   // ambientes da suíte inicial já na primeira carga
  guardaHero();
  if (document.fonts) document.fonts.ready.then(() => { guardaHero(); agenda(); });
  retrato.addEventListener('change', () => { guardaHero(); agenda(); });
  quadro();
})();
