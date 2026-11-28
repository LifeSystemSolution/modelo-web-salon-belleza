/* Página de planes: simulador del mejor horario (mismo motor y misma agenda de ejemplo del sistema), planes, "arma tu plan", calculadora y accesos */
(function () {
  const LG = (window.LG = window.LG || {});
  const U = LG.ui, esc = U.esc, icon = LG.icon, M = LG.motor, P = LG.planes;
  const WA = P.WHATSAPP;
  const wa = txt => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt);
  const logo = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="var(--brand)"/><path d="M10 22c4-1 6.5-4 6.5-8.5V8.5M22 22c-4-1-6.5-4-6.5-8.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="16" cy="7" r="2" fill="#fff"/></svg><span class="logo-t oscuro">Life<b>Glam</b></span>';

  function tema(t) {
    try { if (t) localStorage.setItem('lifeglam-tema', t); } catch (e) { /* */ }
    let v = 'light';
    try { v = localStorage.getItem('lifeglam-tema') || 'light'; } catch (e) { /* */ }
    document.documentElement.dataset.theme = v;
    const b = document.getElementById('btn-tema');
    b.innerHTML = icon(v === 'dark' ? 'sun' : 'moon');
    b.setAttribute('aria-label', v === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro');
  }

  /* ===== Simulador: mejores horarios sobre la agenda de ejemplo, con el mismo motor del sistema ===== */
  function widget() {
    LG.store.init();
    const D = LG.store.db;
    const el = document.getElementById('widget');
    let t = U.inicioDia() + 864e5; while (!M.abierto(t + 12 * 36e5)) t += 864e5;
    const s = { serv: 'S05', hora: 16, pref: 'E1', dia: M.diaISO(t) };
    el.innerHTML = '<div class="w-h"><h2>Pruebe el mejor horario</h2><p class="muted">Una clienta pide cita para el ' + esc(U.fechaDia(t)) + ' en un salón de ejemplo.</p></div>' +
      '<div class="w-c"><label class="campo">Servicio<select data-w="serv">' + D.servicios.filter(x => ['S01', 'S02', 'S05', 'S06', 'S09', 'S14', 'S15', 'S17'].includes(x.id)).map(x => '<option value="' + x.id + '"' + (x.id === s.serv ? ' selected' : '') + '>' + esc(x.nombre) + ' · ' + x.dur + ' min</option>').join('') + '</select></label>' +
      '<label class="campo">Su estilista de siempre<select data-w="pref">' + D.estilistas.map(e => '<option value="' + e.id + '"' + (e.id === s.pref ? ' selected' : '') + '>' + esc(U.nombreCorto(e.nombre)) + '</option>').join('') + '</select></label>' +
      '<label class="campo">Hora que pide <output data-o="hora">4:00 p. m.</output><input type="range" min="9" max="19" step="1" value="16" data-w="hora"></label></div>' +
      '<div class="w-res" data-res></div>';
    const h12 = h => (h > 12 ? h - 12 : h) + ':00 ' + (h >= 12 ? 'p. m.' : 'a. m.');
    function pintar() {
      const hs = M.huecos({ iso: s.dia, servicios: [s.serv], catalogo: D.servicios, estilistas: D.estilistas, citas: D.citas, horaPedida: s.hora * 60, preferida: s.pref, pesos: D.ajustes.pesos, limite: 3, ahora: U.inicioDia() });
      el.querySelector('[data-o=hora]').textContent = h12(s.hora);
      el.querySelector('[data-res]').innerHTML = hs.length ? '<div class="sugs">' + hs.map((h, i) => '<div class="sug' + (i === 0 ? ' on' : '') + '"><span class="sug-p num">' + h.puntaje + '</span><span class="sug-t"><b>' + U.hora(h.inicio) + ' · ' + esc(U.nombreCorto(LG.store.estilista(h.estilista).nombre)) + '</b><small>' + h.factores.slice().sort((a, b) => b.pts - a.pts).slice(0, 2).map(f => esc(f.motivo)).join(' · ') + '</small></span><span class="sug-bar">' + h.factores.map(f => '<i class="seg-' + f.clave + '" style="width:' + f.pts + '%"></i>').join('') + '</span></div>').join('') + '</div><p class="muted sug-ley">Puntaje: hora pedida, especialista, encaje en la agenda y carga del día.</p>'
        : '<p class="accion">' + icon('alert') + '<span>Ese día ya no hay espacio para este servicio. El sistema sugeriría otro día.</span></p>';
    }
    el.querySelectorAll('[data-w]').forEach(i => i.oninput = () => { s[i.dataset.w] = i.type === 'range' ? Number(i.value) : i.value; pintar(); });
    pintar();
  }

  /* ===== Planes ===== */
  function planes() {
    const el = document.getElementById('planes-lista');
    const orden = ['basico', 'control', 'completo'];
    el.innerHTML = orden.map((k, i) => {
      const p = P.PLANES[k];
      const nuevos = i === 0 ? p.mods : p.mods.filter(m => !P.PLANES[orden[i - 1]].mods.includes(m));
      return '<article class="l-plan' + (k === 'control' ? ' l-plan-dest' : '') + '"><h3>' + esc(p.nombre) + '</h3><p class="l-plan-para">' + esc(p.para) + '</p>' +
        '<ul>' + (i ? '<li class="mas">' + icon('check') + 'Todo lo del plan ' + esc(P.PLANES[orden[i - 1]].nombre) + '</li>' : '') + nuevos.map(m => '<li>' + icon('check') + '<span><b>' + esc(P.MODULOS[m].nombre) + '</b><small>' + esc(P.MODULOS[m].desc) + '</small></span></li>').join('') + '</ul>' +
        '<div class="l-plan-acc"><a class="btn ' + (k === 'control' ? 'btn-primary' : 'btn-dark') + '" href="app.html?plan=' + k + '">Probar ' + esc(p.nombre) + '</a><a class="btn btn-ghost" target="_blank" rel="noopener" href="' + wa('Hola, quiero cotizar el sistema LifeGlam plan ' + p.nombre + ' para mi salón.') + '">Cotizar</a></div></article>';
    }).join('');

    const arma = document.getElementById('arma');
    const sel = new Set(P.PLANES.basico.mods);
    arma.innerHTML = '<div class="l-arma-h"><h3>Arme su plan</h3><p class="muted">Marque solo los módulos que necesita. Los tres primeros vienen siempre.</p></div><div class="l-mods">' +
      Object.keys(P.MODULOS).map(m => '<label class="l-mod' + (P.MODULOS[m].fijo ? ' fijo' : '') + '"><input type="checkbox" value="' + m + '"' + (sel.has(m) ? ' checked' : '') + (P.MODULOS[m].fijo ? ' disabled' : '') + '><span><b>' + esc(P.MODULOS[m].nombre) + '</b><small>' + esc(P.MODULOS[m].desc) + '</small></span></label>').join('') +
      '</div><div class="l-arma-f"><span data-n class="num"></span><a class="btn btn-primary" data-probar>Probar mi plan</a><a class="btn btn-line" data-wa target="_blank" rel="noopener">' + icon('whatsapp') + 'Cotizar este plan</a></div>';
    function act() {
      const mods = [...arma.querySelectorAll('input:checked')].map(i => i.value);
      arma.querySelector('[data-n]').textContent = U.plural(mods.length, 'módulo') + ' elegidos';
      arma.querySelector('[data-probar]').href = 'app.html?plan=custom&mods=' + mods.join(',');
      arma.querySelector('[data-wa]').href = wa('Hola, quiero cotizar el sistema LifeGlam con estos módulos: ' + mods.map(m => P.MODULOS[m].nombre).join(', ') + '.');
    }
    arma.querySelectorAll('input').forEach(i => i.onchange = act);
    act();
  }

  /* ===== Calculadora de sillas vacías (estimación) ===== */
  function calc() {
    const el = document.getElementById('calc');
    const res = document.getElementById('calc-res');
    const C = [['citas', 'Citas al mes', 500, 10, 10000, 10, ''], ['nv', 'De cada 100 citas, cuántas no vienen', 8, 0, 50, 1, '%'], ['ticket', 'Ticket promedio', 85, 10, 2000, 5, 'S/'], ['rec', 'Inasistencias que se evitan con recordatorio', 50, 0, 90, 5, '%'], ['perdidas', 'Clientas que dejan de venir al mes', 15, 0, 500, 1, ''], ['recup', 'De esas, cuántas vuelven si les escribes a tiempo', 25, 0, 90, 5, '%']];
    el.innerHTML = C.map(c => '<label class="campo">' + c[1] + '<span class="l-in"><input type="number" min="' + c[3] + '" max="' + c[4] + '" step="' + c[5] + '" value="' + c[2] + '" data-c="' + c[0] + '" inputmode="decimal"><em>' + c[6] + '</em></span></label>').join('');
    function pintar() {
      const v = {};
      el.querySelectorAll('[data-c]').forEach(i => { v[i.dataset.c] = Math.max(0, Number(i.value) || 0); });
      const noVienen = v.citas * v.nv / 100;
      const evitadas = noVienen * v.rec / 100;
      const recuperadas = v.perdidas * v.recup / 100;
      const total = (evitadas + recuperadas) * v.ticket;
      res.innerHTML = '<p class="muted">Estimación mensual</p><p class="l-big num">' + U.soles(total, 0) + '</p><p>al mes que hoy se pierden en sillas vacías y clientas que no vuelven.</p>' +
        '<p class="formula">' + U.num(v.citas) + ' citas × ' + v.nv + '% no vienen = ' + Math.round(noVienen) + '; × ' + v.rec + '% evitadas = ' + Math.round(evitadas) + ' citas · ' + v.perdidas + ' clientas × ' + v.recup + '% que vuelven = ' + Math.round(recuperadas) + ' · (' + Math.round(evitadas) + ' + ' + Math.round(recuperadas) + ') × S/ ' + v.ticket + '</p>' +
        '<p class="muted l-sup">Supuestos: los pone usted. El resultado depende de enviar los recordatorios y los mensajes de retoque; los porcentajes son un punto de partida, no una promesa.</p>';
    }
    el.querySelectorAll('[data-c]').forEach(i => i.oninput = pintar);
    pintar();
  }

  /* ===== Probar por rol ===== */
  function probar() {
    const sel = document.getElementById('plan-sel');
    const roles = document.getElementById('roles');
    let plan = 'completo';
    const R = [
      ['recepcion', 'Recepción', 'Carmen agenda con el mejor horario, recibe a las clientas y cobra.', 'agenda', 'agenda?nueva=1&ejemplo=1'],
      ['estilista', 'Estilista', 'Valeria ve su día desde el celular, la fórmula de color y su comisión.', 'tijera', 'midia'],
      ['duena', 'Dueña', 'Gabriela ve la ocupación, los huecos para llenar, comisiones y ganancia.', 'espejo', 'tablero']
    ];
    sel.innerHTML = ['basico', 'control', 'completo'].map(k => '<button type="button" data-p="' + k + '">Plan ' + P.PLANES[k].nombre + '</button>').join('');
    function pintar() {
      sel.querySelectorAll('[data-p]').forEach(b => { b.classList.toggle('on', b.dataset.p === plan); b.setAttribute('aria-pressed', b.dataset.p === plan); });
      roles.innerHTML = R.map(r => {
        const bloq = r[0] === 'estilista' && !P.PLANES[plan].mods.includes('midia');
        return bloq ? '<div class="l-rol bloq">' + LG.illus(r[3], 56) + '<span><b>' + r[1] + '</b><small>Este rol viene desde el plan Control.</small></span></div>'
          : '<a class="l-rol" href="app.html?plan=' + plan + '&demo=' + r[0] + '#/' + r[4] + '">' + LG.illus(r[3], 56) + '<span><b>' + r[1] + '</b><small>' + r[2] + '</small></span>' + icon('arrowR') + '</a>';
      }).join('');
    }
    sel.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { plan = b.dataset.p; pintar(); });
    pintar();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('l-logo').innerHTML = logo;
    tema();
    document.getElementById('btn-tema').onclick = () => tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    document.getElementById('wa-cierre').href = wa('Hola, vi el demo de LifeGlam y quiero verlo con la agenda de mi salón.');
    widget(); planes(); calc(); probar();
  });
})();
