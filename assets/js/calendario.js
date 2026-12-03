/* VÉRAN — calendário de período (entrada → saída). Aprimora qualquer [data-periodo] que contenha dois
   <input type="date"> (entrada, saída): sem JavaScript, os campos nativos continuam funcionando.
   Os inputs viram ocultos e seguem sendo a fonte de verdade: o calendário só escreve neles e dispara "change". */
(function () {
  'use strict';
  const grupos = [...document.querySelectorAll('[data-periodo]')];
  if (!grupos.length) return;
  const DIA = 864e5, MAX_NOITES = 30;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const SEMANA_LONGA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deIso = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null; const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const limite = new Date(hoje.getFullYear(), hoje.getMonth() + 18, 0, 12);
  const noites = (a, b) => Math.round((b - a) / DIA);
  const curta = (d) => `${d.getDate()} ${CURTO[d.getMonth()]}`;

  /* ---------- gatilhos ---------- */
  grupos.forEach((g) => {
    const [ent, sai] = g.querySelectorAll('input');
    ent.type = 'hidden'; sai.type = 'hidden';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'periodo__botao'; b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = '<span class="periodo__rot">Datas</span><span class="periodo__valor"></span>';
    g.appendChild(b);
    g._ent = ent; g._sai = sai; g._botao = b;
    // se algo falhar ao montar o calendário, o visitante nunca fica com um painel vazio: volta o campo nativo
    b.addEventListener('click', () => { try { abrir(g); } catch (erro) { console.error(erro); nativo(g); } });
    [ent, sai].forEach((i) => i.addEventListener('change', () => rotular(g)));
    rotular(g);
  });
  function rotular(g) {
    const a = deIso(g._ent.value), b = deIso(g._sai.value);
    const v = g._botao.querySelector('.periodo__valor');
    if (a && b) { const n = noites(a, b); v.textContent = `${curta(a)} → ${curta(b)} · ${n} ${n === 1 ? 'noite' : 'noites'}`; }
    else v.textContent = 'Escolher entrada e saída';
    g._botao.setAttribute('aria-label', a && b ? `Datas: ${v.textContent}. Alterar` : 'Escolher datas de entrada e saída');
  }
  function nativo(g) {
    cal.hidden = true; document.body.style.overflow = '';
    g._ent.type = 'date'; g._sai.type = 'date'; g._botao.remove(); g.classList.add('periodo--nativo');
    try { g._ent.showPicker(); } catch (e) { g._ent.focus(); }
  }
  // reinícios feitos por outros scripts (ex.: "Recomeçar" em /reservas/) mudam o valor sem evento
  document.addEventListener('click', () => setTimeout(() => grupos.forEach(rotular), 0));
  // voltar pelo histórico (bfcache) restaura valores sem eventos e pode restaurar o diálogo aberto
  addEventListener('pageshow', () => { grupos.forEach(rotular); if (typeof cal !== 'undefined' && !cal.hidden) { cal.hidden = true; document.body.style.overflow = ''; } });

  /* ---------- diálogo (um só, compartilhado) ---------- */
  const cal = document.createElement('div');
  cal.className = 'cal'; cal.hidden = true;
  cal.innerHTML = `
    <div class="cal__fundo" data-fechar></div>
    <div class="cal__painel" role="dialog" aria-modal="true" aria-labelledby="cal-t">
      <div class="cal__topo">
        <div><p class="cal__t" id="cal-t">Escolha as datas</p><p class="cal__resumo" aria-live="polite"></p></div>
        <button type="button" class="cal__x" data-fechar aria-label="Fechar calendário">✕</button>
      </div>
      <div class="cal__nav">
        <button type="button" class="seta seta--clara" data-mes="-1" aria-label="Mês anterior">←</button>
        <button type="button" class="seta seta--clara" data-mes="1" aria-label="Próximo mês">→</button>
      </div>
      <div class="cal__meses"></div>
      <div class="cal__pe">
        <button type="button" class="cal__limpar" data-limpar>Limpar</button>
        <button type="button" class="acao acao--escura" data-confirmar>Confirmar datas</button>
      </div>
    </div>`;
  document.body.appendChild(cal);
  const painel = cal.querySelector('.cal__painel'), meses = cal.querySelector('.cal__meses'), resumo = cal.querySelector('.cal__resumo');
  let atual = null, ini = null, fim = null, mes0 = null, foco = null;

  const quantos = () => (innerWidth >= 760 ? 2 : 1);
  function abrir(g) {
    atual = g; ini = deIso(g._ent.value); fim = deIso(g._sai.value);
    if (ini && ini < hoje) { ini = null; fim = null; }
    const base = ini || hoje; mes0 = new Date(base.getFullYear(), base.getMonth(), 1, 12);
    foco = ini || hoje;
    cal.hidden = false; document.body.style.overflow = 'hidden';
    pintar(); focarDia();
  }
  function fechar() { cal.hidden = true; document.body.style.overflow = ''; if (atual) atual._botao.focus(); atual = null; }
  function confirmar() {
    if (!ini || !fim) { resumo.textContent = 'Escolha a data de saída.'; return; }
    atual._ent.value = iso(ini); atual._sai.value = iso(fim);
    atual._ent.dispatchEvent(new Event('change', { bubbles: true })); atual._sai.dispatchEvent(new Event('change', { bubbles: true }));
    fechar();
  }
  function escolher(d) {
    if (!ini || fim) { ini = d; fim = null; }
    else if (d <= ini) { ini = d; }
    else if (noites(ini, d) > MAX_NOITES) { resumo.textContent = `Esta demonstração aceita até ${MAX_NOITES} noites.`; return; }
    else fim = d;
    foco = d; pintar(); focarDia();
  }

  function pintar() {
    const n = quantos(); let html = '';
    for (let k = 0; k < n; k++) {
      const m = new Date(mes0.getFullYear(), mes0.getMonth() + k, 1, 12);
      const dias = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      html += `<section class="cal__mes" aria-label="${MESES[m.getMonth()]} de ${m.getFullYear()}"><p class="cal__mes-t">${MESES[m.getMonth()]} <span>${m.getFullYear()}</span></p>`;
      html += `<div class="cal__grade">${SEMANA.map((s, i) => `<abbr class="cal__sem" title="${SEMANA_LONGA[i]}">${s}</abbr>`).join('')}`;
      for (let v = 0; v < m.getDay(); v++) html += '<span></span>';
      for (let d = 1; d <= dias; d++) {
        const data = new Date(m.getFullYear(), m.getMonth(), d, 12), t = +data;
        const fora = data < hoje || data > limite;
        const ponta = (ini && t === +ini) || (fim && t === +fim);
        const dentro = ini && fim && t > +ini && t < +fim;
        const cls = ['cal__dia', ponta && 'is-ponta', dentro && 'is-dentro', ini && t === +ini && 'is-ini', fim && t === +fim && 'is-fim', t === +hoje && 'is-hoje'].filter(Boolean).join(' ');
        const nome = `${SEMANA_LONGA[data.getDay()]}, ${d} de ${MESES[m.getMonth()]} de ${m.getFullYear()}`;
        html += `<button type="button" class="${cls}" data-d="${iso(data)}" tabindex="-1" aria-label="${nome}${ponta ? (t === +ini ? ', entrada' : ', saída') : ''}" aria-pressed="${!!ponta}"${fora ? ' disabled' : ''}>${d}</button>`;
      }
      html += '</div></section>';
    }
    meses.innerHTML = html;
    cal.querySelector('[data-mes="-1"]').disabled = mes0 <= new Date(hoje.getFullYear(), hoje.getMonth(), 1, 12);
    resumo.textContent = ini && fim ? `${curta(ini)} → ${curta(fim)} · ${noites(ini, fim)} ${noites(ini, fim) === 1 ? 'noite' : 'noites'}`
      : ini ? `Entrada em ${curta(ini)}. Agora escolha a saída.` : 'Escolha a data de entrada.';
    cal.querySelector('[data-confirmar]').disabled = !(ini && fim);
  }
  function focarDia() {
    const b = meses.querySelector(`[data-d="${iso(foco)}"]:not([disabled])`) || meses.querySelector('.cal__dia:not([disabled])');
    if (b) { meses.querySelectorAll('.cal__dia').forEach((x) => { x.tabIndex = -1; }); b.tabIndex = 0; b.focus(); }
  }
  function moverFoco(dias) {
    const alvo = new Date(+foco + dias * DIA);
    if (alvo < hoje || alvo > limite) return;
    foco = alvo;
    const fimVisivel = new Date(mes0.getFullYear(), mes0.getMonth() + quantos(), 0, 12);
    if (alvo < mes0) mes0 = new Date(alvo.getFullYear(), alvo.getMonth(), 1, 12);
    else if (alvo > fimVisivel) mes0 = new Date(alvo.getFullYear(), alvo.getMonth() - quantos() + 1, 1, 12);
    pintar(); focarDia();
  }

  cal.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-fechar]');
    if (!t) return;
    e.stopPropagation();
    if (t.matches('[data-fechar]')) fechar();
    else if (t.dataset.d) escolher(deIso(t.dataset.d));
    else if (t.dataset.mes) { mes0 = new Date(mes0.getFullYear(), mes0.getMonth() + +t.dataset.mes, 1, 12); pintar(); }
    else if (t.matches('[data-limpar]')) { ini = fim = null; pintar(); focarDia(); }
    else if (t.matches('[data-confirmar]')) confirmar();
  });
  // prévia do intervalo ao passar o ponteiro
  meses.addEventListener('pointerover', (e) => {
    const b = e.target.closest('.cal__dia'); if (!b || !ini || fim) return;
    const h = +deIso(b.dataset.d);
    meses.querySelectorAll('.cal__dia').forEach((x) => { const t = +deIso(x.dataset.d); x.classList.toggle('is-previa', t > +ini && t <= h); });
  });
  cal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { fechar(); return; }
    if (e.key === 'Tab') {   // foco preso no diálogo
      const f = [...painel.querySelectorAll('button:not([disabled])')].filter((x) => x.tabIndex !== -1 || x === document.activeElement);
      const p = f[0], u = f[f.length - 1];
      if (e.shiftKey && document.activeElement === p) { e.preventDefault(); u.focus(); }
      else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus(); }
      return;
    }
    if (!e.target.classList.contains('cal__dia')) return;
    const mov = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (mov) { e.preventDefault(); moverFoco(mov); }
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const alvo = new Date(foco.getFullYear(), foco.getMonth() + (e.key === 'PageDown' ? 1 : -1), foco.getDate(), 12);
      moverFoco(noites(foco, alvo));
    }
  });
  addEventListener('resize', () => { if (!cal.hidden) pintar(); });
})();
