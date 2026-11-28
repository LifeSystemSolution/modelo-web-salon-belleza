/* Agenda: vista del día por estilista, detalle de cita, estados y nueva cita con "mejor horario" */
(function () {
  const LG = (window.LG = window.LG || {});
  const U = LG.ui, esc = U.esc, icon = LG.icon, M = LG.motor;
  const db = () => LG.store.db;
  const st = () => LG.store;
  const MIN = 6e4, DIA = 864e5;
  const PX = 1.3; // píxeles por minuto
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  const ESTADOS = {
    reservada: { txt: 'Reservada', ic: 'clock' },
    confirmada: { txt: 'Confirmada', ic: 'check' },
    en_atencion: { txt: 'En atención', ic: 'bolt' },
    terminada: { txt: 'Atendida', ic: 'check' },
    no_vino: { txt: 'No vino', ic: 'x' },
    cancelada: { txt: 'Cancelada', ic: 'x' }
  };
  const estado = c => '<span class="est est-' + c.estado + '">' + icon(ESTADOS[c.estado].ic) + ESTADOS[c.estado].txt + '</span>';
  const catDe = c => st().servicio(c.servicios[0]).cat;
  let diaSel = M.diaISO(Date.now());

  function crear(d) {
    const c = { id: 'A' + st().nextId('cita'), cliente: d.cliente, estilista: d.estilista, servicios: d.servicios, inicio: d.inicio, dur: M.duracion(d.servicios, db().servicios), estado: d.estado || 'reservada', origen: d.origen || 'mostrador', creado: Date.now(), nota: d.nota || '' };
    db().citas.push(c);
    st().log('Agendó cita', st().cliente(c.cliente).nombre + ' · ' + st().nombreServs(c.servicios) + ' · ' + U.fechaDia(c.inicio) + ' ' + U.hora(c.inicio));
    st().save();
    return c;
  }
  function cambiarEstado(c, e, nota) {
    c.estado = e;
    if (e === 'en_atencion') c.llego = Date.now();
    st().log('Cita ' + ESTADOS[e].txt.toLowerCase(), st().cliente(c.cliente).nombre + ' · ' + U.hora(c.inicio) + (nota ? ' · ' + nota : ''));
    st().save();
  }

  /* Cita de ejemplo para hoy (botón Simular) */
  function simular() {
    const D = db();
    const n = D.citas.length;
    const cands = D.clientes.filter(c => !D.citas.some(x => x.cliente === c.id && x.inicio >= U.inicioDia()));
    const c = cands[n % cands.length];
    const ahora = new Date();
    const h = Math.min(18, ahora.getHours() + 2) * 60;
    for (const servs of [[c.tipicos[0]], ['S04'], ['S14'], ['S17']]) {
      const hs = st().huecos({ iso: M.diaISO(Date.now()), servicios: servs, horaPedida: h, preferida: c.preferida });
      if (hs.length) return crear({ cliente: c.id, estilista: hs[0].estilista, servicios: servs, inicio: hs[0].inicio, estado: 'confirmada', origen: 'whatsapp' });
    }
    return null;
  }

  /* ===== Detalle de cita ===== */
  function detalle(id) {
    const c = st().cita(id);
    const cl = st().cliente(c.cliente), e = st().estilista(c.estilista);
    const hist = st().historia(cl.id).filter(h => h.t < c.inicio).slice(0, 3);
    const precio = c.servicios.reduce((s, x) => s + st().servicio(x).precio, 0);
    const rol = LG.sesion.rol;
    const acc = [];
    if (rol !== 'estilista') {
      if (c.estado === 'reservada') { acc.push(['confirmar', 'Confirmar', 'btn-dark', 'check']); }
      if (c.estado === 'reservada' || c.estado === 'confirmada') { acc.push(['llego', 'Llegó', 'btn-primary', 'user']); acc.push(['mover', 'Cambiar hora', 'btn-line', 'swap']); acc.push(['novino', 'No vino', 'btn-line', 'x']); acc.push(['cancelar', 'Cancelar', 'btn-ghost', 'x']); }
    }
    if (c.estado === 'en_atencion' && LG.puede('cobro')) acc.push(['cobrar', 'Terminar y cobrar', 'btn-primary', 'cash']);
    if (c.estado === 'en_atencion' && rol === 'estilista') acc.push(['terminar', 'Terminé', 'btn-primary', 'check']);
    if (c.venta) acc.push(['boleta', 'Ver boleta', 'btn-line', 'receipt']);
    const html = '<div class="panel-h">' + LG.illus(st().servicio(c.servicios[0]).ill, 44) + '<div style="flex:1;min-width:0"><span class="sub">' + U.fechaDia(c.inicio) + ' · ' + U.hora(c.inicio) + ' a ' + U.hora(c.inicio + c.dur * MIN) + ' · ' + esc(U.nombreCorto(e.nombre)) + '</span><h2>' + esc(cl.nombre) + '</h2></div><button class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div>' +
      '<div class="panel-c"><div class="fila">' + estado(c) + '<span class="tag">' + esc({ web: 'Reservó en la web', whatsapp: 'Por WhatsApp', mostrador: 'En recepción' }[c.origen] || c.origen) + '</span>' + (c.recordado ? '<span class="tag tag-ok">' + icon('whatsapp') + 'Recordatorio enviado</span>' : '') + '</div>' +
      (cl.alergia ? '<p class="alerta mal">' + icon('alert') + '<span><b>Ojo:</b> ' + esc(cl.alergia) + '</span></p>' : '') +
      '<section class="bloque"><h3>Servicios</h3><ul class="desglose">' + c.servicios.map(x => { const s = st().servicio(x); return '<li><span>' + esc(s.nombre) + '<small>' + s.dur + ' min · ' + esc(s.cat) + '</small></span><b class="num">' + U.soles(s.precio) + '</b></li>'; }).join('') + '</ul><p class="res-total"><span>Total estimado</span><b class="num">' + U.soles(precio) + '</b></p></section>' +
      '<div class="dato-grid"><div class="dato"><span>Celular</span><b class="num">' + esc(cl.cel) + '</b></div><div class="dato"><span>Su estilista de siempre</span><b>' + esc(U.nombreCorto(st().estilista(cl.preferida).nombre)) + '</b></div>' +
      (cl.formula ? '<div class="dato" style="grid-column:1/-1"><span>Última fórmula de color</span><b>' + esc(cl.formula) + '</b></div>' : '') + '</div>' +
      (hist.length ? '<section class="bloque"><h3>Visitas anteriores</h3><ul class="desglose">' + hist.map(h => '<li><span>' + esc(st().nombreServs(h.servicios)) + '<small>' + U.fechaDia(h.t) + (h.estilista ? ' · ' + esc(U.nombreCorto(st().estilista(h.estilista).nombre)) : '') + '</small></span>' + (h.total ? '<b class="num">' + U.soles(h.total) + '</b>' : '') + '</li>').join('') + '</ul></section>' : '') +
      (c.nota ? '<p class="nota">' + esc(c.nota) + '</p>' : '') + '</div>' +
      (acc.length ? '<div class="panel-f">' + acc.map(a => '<button class="btn ' + a[2] + '" data-a="' + a[0] + '">' + icon(a[3]) + a[1] + '</button>').join('') + '</div>' : '');
    const p = U.panel(html);
    p.querySelectorAll('[data-a]').forEach(b => b.onclick = () => accion(c, b.dataset.a));
  }

  async function accion(c, a) {
    const cl = st().cliente(c.cliente);
    if (a === 'confirmar') { c.recordado = c.recordado || Date.now(); cambiarEstado(c, 'confirmada', 'por WhatsApp (simulado)'); U.toast(U.nombreCorto(cl.nombre) + ' confirmó su cita'); }
    if (a === 'llego') { cambiarEstado(c, 'en_atencion'); U.toast(U.nombreCorto(cl.nombre) + ' ya está en el salón. Avisamos a ' + U.nombreCorto(st().estilista(c.estilista).nombre) + '.'); }
    if (a === 'terminar') { c.listaCobrar = Date.now(); st().log('Terminó la atención', cl.nombre); st().save(); U.toast('Avisamos a recepción para cobrar'); }
    if (a === 'novino') { cambiarEstado(c, 'no_vino'); U.toast('Marcada como no vino. El hueco quedó libre.', 'info'); }
    if (a === 'cancelar') { const r = await U.modal('Cancelar cita', '<p>Se libera el horario de ' + esc(U.nombreCorto(st().estilista(c.estilista).nombre)) + ' a las ' + U.hora(c.inicio) + '.</p><label class="campo">Motivo<select name="m"><option>La clienta avisó que no puede</option><option>Reprogramará después</option><option>Error al agendar</option></select></label>', [['no', 'Volver', 'btn-line'], ['ok', 'Cancelar cita', 'btn-dark']]); if (r.v !== 'ok') return; cambiarEstado(c, 'cancelada', r.data.get('m')); U.toast('Cita cancelada'); }
    if (a === 'mover') { U.cerrarPanel(); nueva({ mover: c }); return; }
    if (a === 'cobrar') { U.cerrarPanel(); LG.ir('cobro', { cita: c.id }); return; }
    if (a === 'boleta') { LG.cobro.verVenta(c.venta); return; }
    LG.refrescar();
    detalle(c.id);
  }

  /* ===== Nueva cita (también sirve para cambiar de hora) ===== */
  function sugerenciaHTML(h, i) {
    const e = st().estilista(h.estilista);
    return '<button type="button" class="sug" data-i="' + i + '"><span class="sug-p num">' + h.puntaje + '</span><span class="sug-t"><b>' + U.hora(h.inicio) + ' · ' + esc(U.nombreCorto(e.nombre)) + '</b><small>' + h.factores.slice().sort((a, b) => b.pts - a.pts).slice(0, 2).map(f => esc(f.motivo)).join(' · ') + '</small></span>' +
      '<span class="sug-bar" aria-hidden="true">' + h.factores.map(f => '<i class="seg-' + f.clave + '" style="width:' + f.pts + '%"></i>').join('') + '</span></button>';
  }

  function nueva(pre) {
    pre = pre || {};
    const D = db();
    const m = pre.mover;
    const s = { cliente: m ? m.cliente : pre.cliente || null, servicios: m ? m.servicios.slice() : pre.servicios || [], dia: pre.dia || (m ? M.diaISO(m.inicio) : diaSel), hora: pre.hora || (m ? U.hora(m.inicio) : ''), estilista: pre.estilista || (m ? m.estilista : ''), origen: 'mostrador', elegida: null };
    const sugerir = LG.tieneModulo('sugerencia');
    const p = U.panel('<div class="panel-h"><h2>' + (m ? 'Cambiar la hora de la cita' : 'Nueva cita') + '</h2><button class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div><div class="panel-c" id="nc"></div><div class="panel-f" id="nc-f"></div>');
    const cont = p.querySelector('#nc'), pie = p.querySelector('#nc-f');
    let q = '';
    function pintar() {
      const cl = s.cliente ? st().cliente(s.cliente) : null;
      const dur = M.duracion(s.servicios, D.servicios);
      const precio = s.servicios.reduce((a, id) => a + st().servicio(id).precio, 0);
      const cats = [...new Set(D.servicios.map(x => x.cat))];
      cont.innerHTML =
        '<section class="bloque"><h3>Clienta</h3>' + (cl ? '<div class="cli-sel">' + U.avatar(cl.nombre) + '<div><b>' + esc(cl.nombre) + '</b><small>' + esc(cl.cel) + ' · va con ' + esc(U.nombreCorto(st().estilista(cl.preferida).nombre)) + '</small></div>' + (m ? '' : '<button class="btn btn-ghost btn-sm" data-cambiar>Cambiar</button>') + '</div>' :
          '<label class="buscar">' + icon('search') + '<input data-q placeholder="Nombre o celular" value="' + esc(q) + '" aria-label="Buscar clienta"></label><div class="cli-res" data-res></div>') + '</section>' +
        '<section class="bloque"><h3>Servicios ' + (dur ? '<small class="muted">· ' + dur + ' min · ' + U.soles(precio) + '</small>' : '') + '</h3>' + cats.map(cat => '<div class="serv-g"><span>' + esc(cat) + '</span><div class="chips-w">' + D.servicios.filter(x => x.cat === cat).map(x => '<button type="button" class="chip' + (s.servicios.includes(x.id) ? ' on' : '') + '" data-s="' + x.id + '" aria-pressed="' + s.servicios.includes(x.id) + '">' + esc(x.nombre) + ' <small>' + x.dur + '′</small></button>').join('') + '</div></div>').join('') + '</section>' +
        '<section class="bloque"><h3>¿Cuándo?</h3><div class="campos campos-sm"><label class="campo">Día<input type="date" data-k="dia" value="' + s.dia + '" min="' + M.diaISO(Date.now()) + '"></label><label class="campo">Hora ' + (sugerir ? 'preferida' : '') + '<input type="time" step="900" min="09:00" max="20:00" data-k="hora" value="' + s.hora + '"></label>' +
        '<label class="campo">Estilista<select data-k="estilista"><option value="">' + (sugerir ? 'La que convenga' : 'Elige') + '</option>' + D.estilistas.map(e => '<option value="' + e.id + '"' + (e.id === s.estilista ? ' selected' : '') + '>' + esc(U.nombreCorto(e.nombre)) + '</option>').join('') + '</select></label>' +
        (m ? '' : '<label class="campo">Llegó por<select data-k="origen"><option value="mostrador">Recepción</option><option value="whatsapp">WhatsApp</option><option value="telefono">Llamada</option></select></label>') + '</div>' +
        (!M.abierto(M.minDia(s.dia, 12)) ? '<p class="alerta">' + icon('alert') + '<span>Ese día el salón está cerrado. Elige otro día.</span></p>' : '') + '</section>' +
        (sugerir ? '<section class="bloque"><h3>Mejores horarios</h3><div data-sugs></div></section>' : '');
      // Eventos
      const qi = cont.querySelector('[data-q]');
      if (qi) { qi.oninput = () => { q = qi.value; pintarRes(); }; pintarRes(); setTimeout(() => qi.focus(), 30); }
      const cb = cont.querySelector('[data-cambiar]'); if (cb) cb.onclick = () => { s.cliente = null; pintar(); };
      cont.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = s.servicios.indexOf(b.dataset.s); if (i >= 0) s.servicios.splice(i, 1); else s.servicios.push(b.dataset.s); s.elegida = null; pintar(); });
      cont.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { s[i.dataset.k] = i.value; s.elegida = null; pintar(); });
      if (sugerir) pintarSugs();
      pintarPie();
    }
    function pintarRes() {
      const res = cont.querySelector('[data-res]');
      const qq = norm(q);
      const rows = qq.length < 2 ? [] : D.clientes.filter(c => norm(c.nombre + ' ' + c.cel).includes(qq)).slice(0, 6);
      res.innerHTML = rows.map(c => '<button type="button" class="cli-op" data-c="' + c.id + '">' + U.avatar(c.nombre) + '<span><b>' + esc(c.nombre) + '</b><small>' + esc(c.cel) + '</small></span></button>').join('') +
        (qq.length >= 2 ? '<button type="button" class="btn btn-line btn-sm" data-nueva>' + icon('plus') + 'Registrar a "' + esc(q) + '" como nueva clienta</button>' : '<p class="muted">Escribe al menos 2 letras o números.</p>');
      res.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { s.cliente = b.dataset.c; const c = st().cliente(s.cliente); if (!s.servicios.length) s.servicios = [c.tipicos[0]]; if (!s.estilista && !LG.tieneModulo('sugerencia')) s.estilista = c.preferida; pintar(); });
      const nb = res.querySelector('[data-nueva]');
      if (nb) nb.onclick = async () => {
        const r = await U.modal('Nueva clienta', '<label class="campo">Nombre y apellidos<input name="n" required value="' + esc(/\d/.test(q) ? '' : q) + '"></label><label class="campo">Celular<input name="cel" inputmode="tel" maxlength="9" required value="' + esc(/^\d+$/.test(q) ? q : '') + '"></label>', [['no', 'Cancelar', 'btn-line'], ['ok', 'Guardar', 'btn-primary']]);
        if (r.v !== 'ok') return;
        const n = String(r.data.get('n') || '').trim(), cel = String(r.data.get('cel') || '').trim();
        if (n.split(' ').length < 2 || !/^9\d{8}$/.test(cel)) { U.toast('Escribe nombre y apellido, y un celular de 9 dígitos que empiece con 9.', 'error'); return; }
        const c = { id: 'C' + String(D.clientes.length + 1).padStart(3, '0'), nombre: n, cel, preferida: '', tipicos: ['S01'], desde: Date.now(), formula: '', alergia: '', previas: [] };
        D.clientes.push(c); st().log('Registró clienta', n); st().save();
        s.cliente = c.id; pintar();
      };
    }
    function pintarSugs() {
      const box = cont.querySelector('[data-sugs]');
      if (!s.servicios.length) { box.innerHTML = '<p class="muted">Elige al menos un servicio para ver los horarios libres.</p>'; return; }
      const [hh, mm] = (s.hora || '').split(':').map(Number);
      const cl = s.cliente ? st().cliente(s.cliente) : null;
      const citas = m ? D.citas.filter(x => x.id !== m.id) : D.citas;
      let hs = LG.motor.huecos({ iso: s.dia, servicios: s.servicios, catalogo: D.servicios, estilistas: s.estilista ? D.estilistas.filter(e => e.id === s.estilista) : D.estilistas, citas, horaPedida: s.hora ? hh * 60 + (mm || 0) : null, preferida: cl ? cl.preferida : null, pesos: D.ajustes.pesos });
      if (!hs.length) { box.innerHTML = '<p class="alerta">' + icon('alert') + '<span>No hay ' + M.duracion(s.servicios, D.servicios) + ' minutos seguidos libres ese día' + (s.estilista ? ' con esa estilista' : '') + '. Prueba otro día' + (s.estilista ? ' o "La que convenga"' : '') + '.</span></p>'; s.elegida = null; pintarPie(); return; }
      box.innerHTML = '<div class="sugs">' + hs.map(sugerenciaHTML).join('') + '</div><p class="muted sug-ley">Puntaje de 0 a 100: hora pedida, especialidad, encaje en la agenda y carga del día. Se ajusta en Ajustes.</p>';
      box.querySelectorAll('[data-i]').forEach(b => { b.classList.toggle('on', s.elegida && s.elegida.inicio === hs[b.dataset.i].inicio && s.elegida.estilista === hs[b.dataset.i].estilista); b.onclick = () => { s.elegida = hs[b.dataset.i]; box.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('on', x === b)); pintarPie(); }; });
    }
    function pintarPie() {
      const ok = s.cliente && s.servicios.length && (s.elegida || (!LG.tieneModulo('sugerencia') && s.estilista && s.hora));
      const txt = s.elegida ? U.fechaDia(s.elegida.inicio) + ' ' + U.hora(s.elegida.inicio) + ' con ' + U.nombreCorto(st().estilista(s.elegida.estilista).nombre) : '';
      pie.innerHTML = '<span class="muted grow">' + (txt ? esc(txt) : !s.cliente ? 'Falta elegir la clienta' : !s.servicios.length ? 'Falta elegir el servicio' : LG.tieneModulo('sugerencia') ? 'Elige uno de los horarios' : 'Falta hora y estilista') + '</span><button class="btn btn-primary" data-ok' + (ok ? '' : ' disabled') + '>' + icon('check') + (m ? 'Mover cita' : 'Agendar cita') + '</button>';
      pie.querySelector('[data-ok]').onclick = guardar;
    }
    function guardar() {
      let est = s.estilista, ini;
      if (s.elegida) { est = s.elegida.estilista; ini = s.elegida.inicio; }
      else {
        const [hh, mm] = s.hora.split(':').map(Number);
        ini = M.minDia(s.dia, hh, mm);
        const e = st().estilista(est);
        if (!M.puedeHacer(e, s.servicios, D.servicios)) { U.toast(U.nombreCorto(e.nombre) + ' no hace ' + st().nombreServs(s.servicios).toLowerCase() + '. Elige otra estilista.', 'error'); return; }
        const dur = M.duracion(s.servicios, D.servicios);
        const fin = ini + dur * MIN;
        if (hh < e.desde || fin > M.minDia(s.dia, e.hasta)) { U.toast(U.nombreCorto(e.nombre) + ' atiende de ' + e.desde + ':00 a ' + e.hasta + ':00. Elige otra hora.', 'error'); return; }
        const ch = M.choca(D.citas, est, ini, dur, m ? m.id : null);
        if (ch) { U.toast('Se cruza con la cita de ' + U.nombreCorto(st().cliente(ch.cliente).nombre) + ' a las ' + U.hora(ch.inicio) + '. Elige otra hora.', 'error'); return; }
      }
      if (m) {
        m.inicio = ini; m.estilista = est; m.dur = M.duracion(m.servicios, D.servicios); m.estado = 'reservada'; delete m.recordado;
        st().log('Cambió la hora', st().cliente(m.cliente).nombre + ' → ' + U.fechaDia(ini) + ' ' + U.hora(ini)); st().save();
        U.cerrarPanel(); U.toast('Cita movida al ' + U.fechaDia(ini) + ' a las ' + U.hora(ini));
        diaSel = M.diaISO(ini); LG.refrescar(); return;
      }
      const c = crear({ cliente: s.cliente, estilista: est, servicios: s.servicios, inicio: ini, origen: s.origen, estado: M.diaISO(ini) === M.diaISO(Date.now()) ? 'confirmada' : 'reservada' });
      U.cerrarPanel();
      U.toast('Cita agendada: ' + U.fechaDia(c.inicio) + ' ' + U.hora(c.inicio) + ' con ' + U.nombreCorto(st().estilista(c.estilista).nombre));
      diaSel = M.diaISO(c.inicio);
      if (location.hash.startsWith('#/agenda')) LG.refrescar(); else LG.ir('agenda');
    }
    pintar();
  }

  /* ===== Vista del día ===== */
  function render(el, params) {
    const D = db();
    if (params.get('dia')) diaSel = params.get('dia');
    const idCita = params.get('cita');
    if (idCita && st().cita(idCita)) diaSel = M.diaISO(st().cita(idCita).inicio);
    const soloMia = LG.sesion.rol === 'estilista' ? LG.sesion.persona.estilista : '';
    let filtro = soloMia || '';
    const H = M.HORARIO;
    el.innerHTML = '<div class="ag-bar"><div class="ag-nav"><button class="btn btn-line btn-icon" data-d="-1" aria-label="Día anterior">' + icon('arrowL') + '</button><input type="date" data-fecha value="' + diaSel + '" aria-label="Día"><button class="btn btn-line btn-icon" data-d="1" aria-label="Día siguiente">' + icon('arrowR') + '</button><button class="btn btn-ghost" data-hoy>Hoy</button></div>' +
      '<div class="chips ag-est"><button class="chip' + (!filtro ? ' on' : '') + '" data-e="">Todas</button>' + D.estilistas.map(e => '<button class="chip' + (filtro === e.id ? ' on' : '') + '" data-e="' + e.id + '">' + esc(e.nombre.split(' ')[0]) + '</button>').join('') + '</div>' +
      (LG.sesion.rol !== 'estilista' ? '<button class="btn btn-primary" data-nueva>' + icon('plus') + 'Nueva cita</button>' : '') + '</div><div id="ag"></div>';
    const ag = el.querySelector('#ag');
    function pintar() {
      const ests = D.estilistas.filter(e => !filtro || e.id === filtro);
      el.querySelector('[data-fecha]').value = diaSel;
      if (!M.abierto(M.minDia(diaSel, 12))) { ag.innerHTML = U.vacio('calendar', 'El salón está cerrado ese día', 'Atendemos de lunes a sábado. Elige otro día.', '<button class="btn btn-line" data-d2="1">Ver el día siguiente</button>'); const b = ag.querySelector('[data-d2]'); b.onclick = () => mover(1); return; }
      const citas = D.citas.filter(c => M.diaISO(c.inicio) === diaSel && c.estado !== 'cancelada');
      const totalMin = (H.cierra - H.abre) * 60;
      const horas = [];
      for (let h = H.abre; h <= H.cierra; h++) horas.push('<span style="top:' + ((h - H.abre) * 60 * PX) + 'px">' + h + ':00</span>');
      const ahora = new Date();
      const linea = diaSel === M.diaISO(Date.now()) && ahora.getHours() >= H.abre && ahora.getHours() < H.cierra ? '<i class="ag-ahora" style="top:' + (((ahora.getHours() - H.abre) * 60 + ahora.getMinutes()) * PX) + 'px" aria-hidden="true"></i>' : '';
      const resumen = ests.map(e => { const min = citas.filter(c => c.estilista === e.id && c.estado !== 'no_vino').reduce((s, c) => s + c.dur, 0); return Math.round(min / ((e.hasta - e.desde) * 60) * 100); });
      ag.innerHTML = '<p class="muted ayuda">' + U.fechaLarga(M.minDia(diaSel, 12)) + ' · ' + U.plural(citas.filter(c => c.estado !== 'no_vino').length, 'cita') + '. Toca un espacio libre para agendar.</p>' +
        '<div class="ag-wrap"><div class="ag-grid" style="--cols:' + ests.length + ';--alto:' + (totalMin * PX) + 'px"><div class="ag-horas">' + horas.join('') + '</div>' +
        ests.map((e, i) => '<div class="ag-col" data-col="' + e.id + '"><div class="ag-h"><b>' + esc(U.nombreCorto(e.nombre)) + '</b><small>' + esc(e.cargo) + ' · ' + resumen[i] + '% ocupado</small></div><div class="ag-body">' +
          (e.desde > H.abre ? '<i class="ag-off" style="top:0;height:' + ((e.desde - H.abre) * 60 * PX) + 'px"></i>' : '') + (e.hasta < H.cierra ? '<i class="ag-off" style="top:' + ((e.hasta - H.abre) * 60 * PX) + 'px;bottom:0"></i>' : '') + linea +
          citas.filter(c => c.estilista === e.id).map(c => { const cl = st().cliente(c.cliente); const top = ((new Date(c.inicio).getHours() - H.abre) * 60 + new Date(c.inicio).getMinutes()) * PX; return '<button class="ag-cita cat-' + catDe(c).replace(/ñ/g, 'n') + ' e-' + c.estado + (c.dur < 45 ? ' corta' : c.dur < 60 ? ' media' : '') + (idCita === c.id ? ' foco' : '') + '" data-id="' + c.id + '" style="top:' + top + 'px;height:' + Math.max(26, c.dur * PX - 3) + 'px"><b>' + U.hora(c.inicio) + ' ' + esc(U.nombreCorto(cl.nombre)) + '</b><span>' + esc(st().nombreServs(c.servicios)) + '</span>' + estado(c) + (c.listaCobrar && c.estado === 'en_atencion' ? '<em>Lista para cobrar</em>' : '') + '</button>'; }).join('') +
          '</div></div>').join('') + '</div></div>';
      ag.querySelectorAll('[data-id]').forEach(b => b.onclick = ev => { ev.stopPropagation(); detalle(b.dataset.id); });
      if (LG.sesion.rol !== 'estilista') ag.querySelectorAll('.ag-body').forEach(b => b.onclick = ev => {
        if (ev.target.closest('.ag-cita')) return;
        const y = ev.clientY - b.getBoundingClientRect().top;
        const min = Math.floor(y / PX / 15) * 15;
        const hh = H.abre + Math.floor(min / 60), mm = min % 60;
        nueva({ estilista: b.parentElement.dataset.col, dia: diaSel, hora: String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') });
      });
      if (diaSel === M.diaISO(Date.now())) { const w = ag.querySelector('.ag-wrap'); const top = Math.max(0, ((ahora.getHours() - H.abre) * 60 - 60) * PX); w.scrollTop = top; }
    }
    function mover(n) { const d = new Date(M.minDia(diaSel, 12) + n * DIA); diaSel = M.diaISO(d); pintar(); }
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => mover(Number(b.dataset.d)));
    el.querySelector('[data-hoy]').onclick = () => { diaSel = M.diaISO(Date.now()); pintar(); };
    el.querySelector('[data-fecha]').onchange = e => { if (e.target.value) { diaSel = e.target.value; pintar(); } };
    el.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { filtro = b.dataset.e; el.querySelectorAll('[data-e]').forEach(x => x.classList.toggle('on', x === b)); pintar(); });
    const nb = el.querySelector('[data-nueva]'); if (nb) nb.onclick = () => nueva({ dia: diaSel });
    el.tabIndex = -1;
    el.onkeydown = e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowLeft') mover(-1); if (e.key === 'ArrowRight') mover(1); };
    pintar();
    if (idCita && st().cita(idCita)) detalle(idCita);
    if (params.get('nueva') === '1') {
      // Enlace para presentar: abre la reserva con una clienta de color ya elegida y la hora preferida a las 4 p. m.
      const cl = params.get('cliente') ? st().cliente(params.get('cliente')) : (params.get('ejemplo') ? (D.clientes.find(c => c.preferida === 'E1' && c.tipicos[0] === 'S05') || D.clientes.find(c => c.preferida === 'E1')) : null);
      let dia = diaSel; if (cl) { let t = U.inicioDia() + DIA; while (!M.abierto(t + 12 * 36e5)) t += DIA; dia = M.diaISO(t); }
      nueva(cl ? { cliente: cl.id, servicios: [cl.tipicos[0]], dia, hora: '16:00' } : { dia });
    }
  }

  LG.agenda = { crear, detalle, nueva, simular, estado, ESTADOS, cambiarEstado };
  LG.vistas.agenda = { titulo: 'Agenda', icono: 'calendar', modulo: 'agenda', badge: () => db().citas.filter(c => c.estado === 'en_atencion').length, render };
})();
