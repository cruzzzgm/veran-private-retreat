/* /reservas/ — fluxo demonstrativo. Estado só em memória: nada é persistido, enviado
   ou coletado. Sem chamadas externas. Valores são fictícios e estão marcados como tal.

   PENDENTE DE APROVAÇÃO COMERCIAL: diárias, área da Signature e capacidade por suíte
   são parâmetros provisórios, escolhidos apenas para a demonstração funcionar. */
(function () {
  const raiz = document.querySelector('[data-rsv]');
  if (!raiz) return;

  const SUITES = [
    { id: 'panorama',  nome: 'Suíte Panorama',   esp: '52 m² · até 2 hóspedes',
      diaria: 4200, cap: 2, img: '../assets/img/retiro/r01-suite-960.webp' },
    { id: 'signature', nome: 'Suíte Signature Duplex', esp: '90 m² · dois pavimentos · terraço privativo · até 4 hóspedes',
      diaria: 7800, cap: 4, img: '../assets/img/retiro/r03-signature-960.webp' },
  ];
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const DIA = 86400000;

  const estado = { etapa: 1, entrada: '', saida: '', hospedes: 2, suite: null };

  const $  = (s) => raiz.querySelector(s);
  const $$ = (s) => [...raiz.querySelectorAll(s)];
  const elEntrada = $('#entrada'), elSaida = $('#saida'), elHosp = $('#hospedes');

  // datas iniciais plausíveis, sem sugerir disponibilidade real
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const iso = (d) => d.toISOString().slice(0, 10);
  elEntrada.min = iso(hoje);
  elSaida.min = iso(new Date(hoje.getTime() + DIA));

  function noites() {
    if (!estado.entrada || !estado.saida) return 0;
    const a = new Date(estado.entrada + 'T12:00:00'), b = new Date(estado.saida + 'T12:00:00');
    return Math.round((b - a) / DIA);
  }
  function suite() { return SUITES.find((s) => s.id === estado.suite) || null; }
  function total() { const s = suite(); return s ? s.diaria * noites() : 0; }
  const dataBR = (v) => v ? new Date(v + 'T12:00:00').toLocaleDateString('pt-BR') : '—';

  function erro(etapa, msg) {
    const el = raiz.querySelector(`[data-erro="${etapa}"]`);
    if (!el) return;
    if (msg) { el.textContent = msg; el.hidden = false; } else { el.textContent = ''; el.hidden = true; }
  }

  function validar(etapa) {
    if (etapa === 1) {
      if (!estado.entrada || !estado.saida) return 'Informe a data de entrada e a de saída.';
      if (noites() < 1) return 'A data de saída precisa ser posterior à de entrada.';
      if (noites() > 30) return 'Esta demonstração aceita estadias de até 30 noites.';
      return '';
    }
    if (etapa === 2) {
      if (!estado.suite) return 'Escolha uma acomodação para continuar.';
      const s = suite();
      if (estado.hospedes > s.cap) return `A ${s.nome} acomoda até ${s.cap} hóspedes. Escolha outra categoria, ou volte para ajustar o número de hóspedes.`;
      return '';
    }
    return '';
  }

  function pintarSuites() {
    const cx = $('[data-suites-rsv]');
    cx.innerHTML = '';
    SUITES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'rsv-suite'; b.setAttribute('role', 'radio');
      const cabe = estado.hospedes <= s.cap;
      b.setAttribute('aria-checked', String(estado.suite === s.id));
      if (!cabe) { b.setAttribute('aria-disabled', 'true'); b.dataset.insuf = ''; }
      b.tabIndex = (estado.suite === s.id || (!estado.suite && s === SUITES[0])) ? 0 : -1;
      b.innerHTML =
        `<img class="rsv-suite__img" src="${s.img}" alt="" loading="lazy" decoding="async">` +
        `<span><span class="rsv-suite__nome">${s.nome}</span><span class="rsv-suite__esp">${s.esp}</span></span>` +
        `<span class="rsv-suite__preco"><b>${BRL.format(s.diaria)}</b><span>${cabe ? 'por noite · valor ilustrativo' : `não comporta ${estado.hospedes} hóspedes`}</span></span>`;
      b.addEventListener('click', () => {
        if (!cabe) { erro(2, `A ${s.nome} acomoda até ${s.cap} hóspedes. Volte para ajustar o número de hóspedes.`); return; }
        estado.suite = s.id; erro(2, ''); pintarSuites(); resumo();
      });
      cx.appendChild(b);
    });
    const p = document.createElement('p');
    p.className = 'rsv-prov';
    p.textContent = 'Diárias, capacidade e a área da Signature Duplex são parâmetros provisórios desta demonstração, ainda não aprovados.';
    cx.appendChild(p);

    cx.addEventListener('keydown', navRadio, { once: true });
  }
  function navRadio(ev) {
    const btns = [...raiz.querySelectorAll('.rsv-suite')];
    const k = ev.key;
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(k)) { ev.currentTarget.addEventListener('keydown', navRadio, { once: true }); return; }
    ev.preventDefault();
    const i = Math.max(0, btns.findIndex((b) => b.getAttribute('aria-checked') === 'true'));
    const n = (k === 'ArrowRight' || k === 'ArrowDown') ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
    estado.suite = SUITES[n].id; erro(2, ''); pintarSuites(); resumo();
    raiz.querySelectorAll('.rsv-suite')[n].focus();
  }

  function resumo() {
    const d = $('[data-resumo]'); const s = suite(), n = noites();
    // fotografia da acomodação escolhida (painel lateral da Autonomous Edition)
    document.querySelectorAll('[data-rsv-foto] [data-id]').forEach((f) => f.classList.toggle('is-ativa', f.dataset.id === (estado.suite || 'panorama')));
    const linhas = [
      ['Entrada', dataBR(estado.entrada)],
      ['Saída', dataBR(estado.saida)],
      ['Noites', n || '—'],
      ['Hóspedes', estado.hospedes],
      ['Acomodação', s ? s.nome : '—'],
    ];
    d.innerHTML = linhas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') +
      (s && n ? `<dt class="rsv-total">Total</dt><dd class="rsv-total">${BRL.format(total())}</dd>` : '');
  }

  function mostrar(etapa) {
    estado.etapa = etapa;
    $$('.rsv-etapa').forEach((el) => {
      const on = +el.dataset.etapa === etapa;
      el.classList.toggle('is-ativa', on); el.hidden = !on;
    });
    $$('.rsv-passos li').forEach((li, i) => {
      const num = i + 1;
      li.toggleAttribute('data-feito', num < etapa);
      if (num === etapa) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    const h2 = raiz.querySelector(`.rsv-etapa.is-ativa .rsv-h2`);
    if (h2) { h2.tabIndex = -1; h2.focus({ preventScroll: true }); }
    resumo();
  }

  function confirmar() {
    const s = suite(), n = noites();
    const id = 'VRN-' + String(Math.floor(Math.random() * 9000) + 1000);
    $('[data-confirm-lista]').innerHTML = [
      ['Identificador fictício', id],
      ['Acomodação', s.nome],
      ['Período', `${dataBR(estado.entrada)} a ${dataBR(estado.saida)}`],
      ['Noites', n], ['Hóspedes', estado.hospedes],
      ['Total ilustrativo', BRL.format(total())],
    ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  }

  elEntrada.addEventListener('change', () => {
    estado.entrada = elEntrada.value;
    if (estado.entrada) elSaida.min = iso(new Date(new Date(estado.entrada + 'T12:00:00').getTime() + DIA));
    erro(1, ''); resumo();
  });
  elSaida.addEventListener('change', () => { estado.saida = elSaida.value; erro(1, ''); resumo(); });
  elHosp.addEventListener('change', () => {
    estado.hospedes = +elHosp.value;
    const s = suite();
    if (s && estado.hospedes > s.cap) estado.suite = null;     // seleção inválida não sobrevive
    erro(2, ''); pintarSuites(); resumo();
  });

  $$('[data-avancar]').forEach((b) => b.addEventListener('click', () => {
    const msg = validar(estado.etapa);
    if (msg) { erro(estado.etapa, msg); return; }
    erro(estado.etapa, '');
    const destino = +b.dataset.avancar;
    if (destino === 4) confirmar();
    mostrar(destino);
  }));
  $$('[data-voltar]').forEach((b) => b.addEventListener('click', () => mostrar(+b.dataset.voltar)));
  $('[data-reiniciar]').addEventListener('click', () => {
    estado.entrada = estado.saida = ''; estado.suite = null; estado.hospedes = 2;
    elEntrada.value = ''; elSaida.value = ''; elHosp.value = '2';
    $$('.rsv-erro').forEach((e) => { e.hidden = true; e.textContent = ''; });
    pintarSuites(); mostrar(1);
  });

  // Parâmetros vindos do site (?entrada, ?saida, ?hospedes, ?suite). Valores inválidos são ignorados.
  const q = new URLSearchParams(location.search);
  const pedida = q.get('suite');
  if (SUITES.some((s) => s.id === pedida)) estado.suite = pedida;
  const h = +q.get('hospedes');
  if (h >= 1 && h <= 4) { estado.hospedes = h; elHosp.value = String(h); }
  const dataOk = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && v >= iso(hoje);
  if (dataOk(q.get('entrada')) && dataOk(q.get('saida'))) {
    estado.entrada = elEntrada.value = q.get('entrada'); estado.saida = elSaida.value = q.get('saida');
  }
  if (suite() && estado.hospedes > suite().cap) estado.suite = null;   // seleção incompatível não sobrevive

  pintarSuites(); resumo();
  mostrar(validar(1) ? 1 : 2);   // datas válidas vindas do site: o hóspede começa na escolha da acomodação
})();
