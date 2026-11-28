/* Tablero, comisiones, recordatorios y reactivación, servicios y productos, reportes */
(function () {
  const LG = (window.LG = window.LG || {});
  const U = LG.ui, esc = U.esc, icon = LG.icon, M = LG.motor;
  const db = () => LG.store.db;
  const st = () => LG.store;
  const DIA = 864e5, MIN = 6e4;
  const enDia = (t, iso) => M.diaISO(t) === iso;

  /* Ocupación de un día: minutos con cita / minutos de jornada */
  function ocupacion(iso, eid) {
    const ests = db().estilistas.filter(e => !eid || e.id === eid);
    const jor = ests.reduce((s, e) => s + (e.hasta - e.desde) * 60, 0);
    const occ = db().citas.filter(c => enDia(c.inicio, iso) && ests.some(e => e.id === c.estilista) && !['cancelada', 'no_vino'].includes(c.estado)).reduce((s, c) => s + c.dur, 0);
    return jor ? occ / jor : 0;
  }

  /* ===== Tablero ===== */
  function renderTablero(el) {
    const D = db(), hoy = M.diaISO(Date.now()), h0 = U.inicioDia();
    const citas = D.citas.filter(c => enDia(c.inicio, hoy) && c.estado !== 'cancelada');
    const cobrado = D.ventas.filter(v => v.t >= h0).reduce((s, v) => s + v.total, 0);
    const porCobrar = citas.filter(c => !['terminada', 'no_vino'].includes(c.estado)).reduce((s, c) => s + c.servicios.reduce((a, id) => a + st().servicio(id).precio, 0), 0);
    const noVino = D.citas.filter(c => c.estado === 'no_vino' && c.inicio > h0 - 7 * DIA).length;
    const sem = D.citas.filter(c => c.inicio > h0 - 7 * DIA && c.inicio < h0 && c.estado !== 'cancelada').length;
    const manana = siguienteDia();
    const diaTxt = U.fechaDia(M.minDia(manana, 12));
    const sinConf = D.citas.filter(c => enDia(c.inicio, manana) && c.estado === 'reservada' && !c.recordado).length;
    const reac = LG.tieneModulo('recordatorios') ? D.clientes.filter(c => st().reactivar(c.id)).length : 0;
    // Huecos libres de hoy (60 min o más)
    const huecos = [];
    D.estilistas.forEach(e => {
      const occ = M.ocupados(D.citas, e.id, hoy);
      let t = Math.max(M.minDia(hoy, e.desde), Date.now());
      t = Math.ceil(t / (15 * MIN)) * 15 * MIN;
      const fin = M.minDia(hoy, e.hasta);
      occ.concat([[fin, fin]]).forEach(b => { if (b[0] - t >= 60 * MIN) huecos.push({ e, ini: t, min: (b[0] - t) / MIN }); t = Math.max(t, b[1]); });
    });
    huecos.sort((a, b) => b.min - a.min);
    const dias = [];
    for (let i = 6; i >= 0; i--) { const iso = M.diaISO(h0 - i * DIA); dias.push({ l: i === 0 ? 'Hoy' : U.fechaDia(h0 - i * DIA).split(' ')[0], v: Math.round(ocupacion(iso) * 100), fmt: Math.round(ocupacion(iso) * 100) + '%', marca: !M.abierto(h0 - i * DIA + 12 * 36e5) }); }
    const prox = []; for (let i = 1; i <= 6; i++) { const iso = M.diaISO(h0 + i * DIA); if (M.abierto(h0 + i * DIA + 12 * 36e5)) prox.push({ l: U.fechaDia(h0 + i * DIA).split(' ')[0], v: Math.round(ocupacion(iso) * 100), fmt: Math.round(ocupacion(iso) * 100) + '%' }); }
    const al = [];
    if (sinConf) al.push(['', U.plural(sinConf, 'cita', 'citas') + ' del ' + diaTxt + ' sin confirmar.', LG.tieneModulo('recordatorios') ? '#/recordatorios' : '#/agenda?dia=' + manana, 'Confirmar']);
    if (reac) al.push(['', U.plural(reac, 'clienta', 'clientas') + ' ya pasaron su fecha de retoque y no tienen cita.', '#/recordatorios?t=reactivar', 'Avisar']);
    D.productos.filter(p => p.stock < p.min).forEach(p => al.push(['mal', p.nombre + ': quedan ' + p.stock + '.', LG.tieneModulo('productos') ? '#/productos' : null, 'Ver']));
    const ayer = D.cajas.find(c => c.fecha === M.diaISO(h0 - DIA));
    if (ayer && ayer.contado !== ayer.esperado) al.push(['', 'La caja de ayer cerró con ' + (ayer.contado < ayer.esperado ? 'faltante' : 'sobrante') + ' de ' + U.soles(Math.abs(ayer.contado - ayer.esperado)) + '.', null]);
    el.innerHTML = '<div class="kpis"><div class="kpi"><span>Ocupación de hoy</span><b class="num">' + Math.round(ocupacion(hoy) * 100) + '%</b><small>' + U.plural(citas.filter(c => c.estado !== 'no_vino').length, 'cita') + ' entre ' + D.estilistas.length + ' estilistas</small></div>' +
      '<div class="kpi"><span>Cobrado hoy</span><b class="num">' + U.soles(cobrado, 0) + '</b><small>faltan unos ' + U.soles(porCobrar, 0) + ' por atender</small></div>' +
      '<div class="kpi' + (huecos.length ? ' kpi-mal' : '') + '"><span>Huecos libres hoy</span><b class="num">' + huecos.length + '</b><small>de 1 hora o más</small></div>' +
      '<div class="kpi"><span>No vinieron</span><b class="num">' + noVino + '</b><small>en 7 días · ' + (sem ? Math.round(noVino / sem * 100) : 0) + '% de las citas</small></div></div>' +
      '<div class="tab-grid"><section class="caja caja-p"><div class="sec-h"><h2>Huecos para llenar hoy</h2><a href="#/agenda">Agenda</a></div>' + (huecos.length ? '<ul class="urg">' + huecos.slice(0, 6).map(h => '<li><button data-h="' + h.e.id + '|' + U.hora(h.ini) + '"><span class="urg-p num">' + (h.min >= 60 ? Math.floor(h.min / 60) + ' h' + (h.min % 60 ? ' ' + (h.min % 60) : '') : h.min + ' min') + '</span><span class="urg-t"><b>' + U.hora(h.ini) + ' · ' + esc(U.nombreCorto(h.e.nombre)) + '</b><small>' + esc(h.e.cargo) + ' · alcanza para ' + esc(sugServ(h.e, h.min)) + '</small></span>' + icon('plus') + '</button></li>').join('') + '</ul>' : U.vacio('check', 'Agenda llena', 'No quedan huecos de una hora hoy.')) + '</section>' +
      '<div class="tab-lado"><section class="caja caja-p"><div class="sec-h"><h2>Atender</h2></div>' + (al.length ? '<div class="alertas">' + al.map(a => '<p class="alerta ' + a[0] + '">' + icon('alert') + '<span>' + esc(a[1]) + '</span>' + (a[2] ? '<a class="btn btn-sm btn-line" href="' + a[2] + '">' + a[3] + '</a>' : '') + '</p>').join('') + '</div>' : '<p class="muted">Nada pendiente.</p>') + '</section>' +
      '<section class="caja caja-p"><div class="sec-h"><h2>Ocupación de la semana</h2></div>' + U.barras(dias, { alto: 100 }) + '<h3 class="sub-h">Próximos días (reservado)</h3>' + U.barras(prox, { alto: 70 }) + '</section></div></div>';
    el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const [e, h] = b.dataset.h.split('|'); LG.agenda.nueva({ estilista: e, dia: hoy, hora: h }); });
  }
  function sugServ(e, min) {
    const s = db().servicios.filter(x => e.cats.includes(x.cat) && x.dur <= min).sort((a, b) => b.precio - a.precio)[0];
    return s ? s.nombre.toLowerCase() + ' (' + U.soles(s.precio, 0) + ')' : 'un servicio corto';
  }

  /* ===== Comisiones ===== */
  function renderComisiones(el, params) {
    let rango = params.get('r') || 'mes';
    function pintar() {
      const D = db(), pct = D.ajustes.comisiones, h0 = U.inicioDia();
      const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
      const desde = rango === 'mes' ? m0.getTime() : rango === '15' ? h0 - 15 * DIA : h0 - 7 * DIA;
      const vs = D.ventas.filter(v => v.t >= desde && !v.anulada);
      const filas = D.estilistas.map(e => { const ls = vs.flatMap(v => v.lineas.filter(l => l.estilista === e.id)); const c = M.comision(ls, pct); const prop = vs.filter(v => v.propina && v.lineas.some(l => l.estilista === e.id)).reduce((s, v) => s + v.propina, 0); return { e, c, prop, n: vs.filter(v => v.lineas.some(l => l.estilista === e.id)).length }; });
      el.innerHTML = '<div class="barra-f"><div class="chips">' + [['7', '7 días'], ['15', 'Quincena'], ['mes', 'Este mes']].map(r => '<button class="chip' + (r[0] === rango ? ' on' : '') + '" data-r="' + r[0] + '">' + r[1] + '</button>').join('') + '</div></div>' +
        '<p class="formula">Comisión = servicios × % de su categoría + productos × ' + pct.productos + '%. Hoy: ' + Object.entries(pct).filter(([k]) => k !== 'productos').map(([k, v]) => k.toLowerCase() + ' ' + v + '%').join(', ') + '. Las propinas van completas a la estilista. Se cambian en Ajustes.</p>' +
        '<div class="tabla-wrap sec-s"><table class="tabla"><thead><tr><th>Estilista</th><th class="r">Atenciones</th><th class="r">Servicios</th><th class="r">Comisión servicios</th><th class="r">Productos</th><th class="r">Comisión productos</th><th class="r">Total a pagar</th><th class="r">Propinas</th><th></th></tr></thead><tbody>' +
        filas.map(f => '<tr><td><b>' + esc(f.e.nombre) + '</b><br><small class="muted">' + esc(f.e.cargo) + '</small></td><td class="r num">' + f.n + '</td><td class="r num">' + U.soles(f.c.ventaS, 0) + '</td><td class="r num">' + U.soles(f.c.serv) + '</td><td class="r num">' + U.soles(f.c.ventaP, 0) + '</td><td class="r num">' + U.soles(f.c.prod) + '</td><td class="r num"><b>' + U.soles(f.c.total) + '</b></td><td class="r num">' + U.soles(f.prop, 0) + '</td><td><button class="btn btn-sm btn-line" data-liq="' + f.e.id + '">' + icon('print') + 'Liquidación</button></td></tr>').join('') +
        '<tr><td><b>Total</b></td><td class="r num">' + filas.reduce((s, f) => s + f.n, 0) + '</td><td class="r num">' + U.soles(filas.reduce((s, f) => s + f.c.ventaS, 0), 0) + '</td><td></td><td class="r num">' + U.soles(filas.reduce((s, f) => s + f.c.ventaP, 0), 0) + '</td><td></td><td class="r num"><b>' + U.soles(filas.reduce((s, f) => s + f.c.total, 0)) + '</b></td><td class="r num">' + U.soles(filas.reduce((s, f) => s + f.prop, 0), 0) + '</td><td></td></tr></tbody></table></div>';
      el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { rango = b.dataset.r; pintar(); });
      el.querySelectorAll('[data-liq]').forEach(b => b.onclick = () => {
        const f = filas.find(x => x.e.id === b.dataset.liq);
        const ls = vs.flatMap(v => v.lineas.filter(l => l.estilista === f.e.id).map(l => Object.assign({ t: v.t }, l)));
        U.imprimir('<div class="guia"><header class="g-h"><div><h1>Liquidación de comisiones</h1><p>' + esc(D.empresa.razon) + '</p><p>' + esc(f.e.nombre) + ' · desde ' + U.fechaLarga(desde) + ' hasta ' + U.fechaLarga(Date.now()) + '</p></div></header><table><tr><td><b>Fecha</b></td><td><b>Concepto</b></td><td><b>Venta</b></td><td><b>%</b></td><td><b>Comisión</b></td></tr>' +
          ls.map(l => { const p = l.tipo === 'servicio' ? pct[l.cat] : pct.productos; return '<tr><td>' + U.fechaDia(l.t) + '</td><td>' + esc(l.nombre) + '</td><td>' + U.soles(l.total) + '</td><td>' + p + '%</td><td>' + U.soles(l.total * p / 100) + '</td></tr>'; }).join('') + '<tr><td colspan="4"><b>Total comisiones</b></td><td><b>' + U.soles(f.c.total) + '</b></td></tr><tr><td colspan="4">Propinas recibidas</td><td>' + U.soles(f.prop) + '</td></tr></table><div class="g-firmas"><div>Dueña</div><div>' + esc(f.e.nombre) + '</div></div></div>');
      });
    }
    pintar();
  }

  /* ===== Recordatorios y reactivación ===== */
  function texto(tpl, c, extra) { return tpl.replace('{nombre}', c.nombre.split(' ')[0]).replace('{hora}', extra.hora || '').replace('{servicio}', (extra.servicio || '').toLowerCase()).replace('{estilista}', extra.estilista || '').replace('{dias}', extra.dias || '').replace('{sugerencia}', extra.sugerencia || ''); }
  function renderRecordatorios(el, params) {
    let tab = params.get('t') || 'manana';
    function pintar() {
      const D = db(), h0 = U.inicioDia(), manana = siguienteDia(), P = D.ajustes.plantillas;
      const diaTxt = U.fechaDia(M.minDia(manana, 12));
      const citas = D.citas.filter(c => enDia(c.inicio, manana) && ['reservada', 'confirmada'].includes(c.estado)).sort((a, b) => a.inicio - b.inicio);
      const reac = D.clientes.map(c => ({ c, r: st().reactivar(c.id) })).filter(x => x.r).sort((a, b) => a.r.atraso - b.r.atraso);
      el.innerHTML = '<p class="alerta">' + icon('whatsapp') + '<span>Envío simulado: en el demo los mensajes no salen del navegador. En el sistema real se conectan con WhatsApp Business.</span></p>' +
        '<div class="chips sec-s"><button class="chip' + (tab === 'manana' ? ' on' : '') + '" data-t="manana">Citas del ' + diaTxt + ' <span class="num">' + citas.length + '</span></button><button class="chip' + (tab === 'reactivar' ? ' on' : '') + '" data-t="reactivar">Les toca volver <span class="num">' + reac.length + '</span></button></div><div id="tab" class="sec-s"></div>';
      const box = el.querySelector('#tab');
      if (tab === 'manana') {
        const pend = citas.filter(c => !c.recordado && c.estado === 'reservada');
        box.innerHTML = (citas.length ? '<div class="barra-f"><span class="muted grow">' + U.plural(pend.length, 'cita sin recordatorio', 'citas sin recordatorio') + ' de ' + citas.length + '</span>' + (pend.length ? '<button class="btn btn-primary" data-todos>' + icon('whatsapp') + 'Enviar a las ' + pend.length + '</button>' : '') + '</div><div class="rcd-lista">' +
          citas.map(c => { const cl = st().cliente(c.cliente); return '<article class="rcd"><div><b>' + U.hora(c.inicio) + ' · ' + esc(cl.nombre) + '</b><small>' + esc(st().nombreServs(c.servicios)) + ' con ' + esc(U.nombreCorto(st().estilista(c.estilista).nombre)) + '</small></div>' + LG.agenda.estado(c) + '<p class="wa-burbuja">' + esc(texto(P.recordatorio, cl, { hora: U.hora(c.inicio), servicio: st().nombreServs(c.servicios), estilista: U.nombreCorto(st().estilista(c.estilista).nombre) })) + '</p>' +
            '<div class="fila">' + (c.recordado ? '<span class="tag tag-ok">' + icon('check') + 'Enviado ' + U.cuando(c.recordado) + '</span>' : '<button class="btn btn-sm btn-dark" data-env="' + c.id + '">' + icon('whatsapp') + 'Enviar</button>') + (c.estado === 'reservada' && c.recordado ? '<button class="btn btn-sm btn-line" data-conf="' + c.id + '">Respondió SÍ</button>' : '') + '</div></article>'; }).join('') + '</div>' : U.vacio('calendar', 'No hay citas el ' + diaTxt, ''));
        const env = ids => { ids.forEach(id => { const c = st().cita(id); c.recordado = Date.now(); D.avisos.unshift({ t: Date.now(), cliente: c.cliente, tipo: 'recordatorio' }); }); st().log('Envió recordatorios', U.plural(ids.length, 'mensaje')); st().save(); U.toast(U.plural(ids.length, 'recordatorio enviado', 'recordatorios enviados') + ' (simulado)'); pintar(); };
        box.querySelectorAll('[data-env]').forEach(b => b.onclick = () => env([b.dataset.env]));
        const t = box.querySelector('[data-todos]'); if (t) t.onclick = () => env(pend.map(c => c.id));
        box.querySelectorAll('[data-conf]').forEach(b => b.onclick = () => { LG.agenda.cambiarEstado(st().cita(b.dataset.conf), 'confirmada', 'respondió por WhatsApp'); U.toast('Cita confirmada'); pintar(); });
      } else {
        box.innerHTML = reac.length ? '<p class="muted ayuda">Clientas que ya pasaron el tiempo en que suelen volver y no tienen cita. Primero las que recién pasaron su fecha: son las más fáciles de recuperar.</p><div class="rcd-lista">' + reac.slice(0, 30).map(x => {
          const hs = st().huecos({ iso: siguienteDia(), servicios: [x.r.id], preferida: x.c.preferida, horaPedida: 16 * 60, limite: 1 });
          const sug = hs[0] ? U.fechaDia(hs[0].inicio) + ' a las ' + U.hora(hs[0].inicio) : 'esta semana';
          const ya = D.avisos.some(a => a.cliente === x.c.id && a.tipo === 'reactivar');
          return '<article class="rcd"><div><b>' + esc(x.c.nombre) + '</b><small>' + esc(x.r.s.nombre) + ' hace ' + x.r.dias + ' días (suele cada ' + x.r.s.ciclo + ')</small></div><span class="tag tag-warn">' + icon('clock') + U.plural(x.r.atraso, 'día', 'días') + ' de atraso</span><p class="wa-burbuja">' + esc(texto(P.reactivar, x.c, { dias: x.r.dias, servicio: x.r.s.nombre, sugerencia: sug })) + '</p><div class="fila">' + (ya ? '<span class="tag tag-ok">' + icon('check') + 'Mensaje enviado</span>' : '<button class="btn btn-sm btn-dark" data-re="' + x.c.id + '">' + icon('whatsapp') + 'Enviar</button>') + '<button class="btn btn-sm btn-line" data-ag="' + x.c.id + '|' + x.r.id + '">Agendar</button></div></article>';
        }).join('') + '</div>' : U.vacio('check', 'Nadie atrasado', 'Todas tus clientas frecuentes tienen cita o aún no les toca.');
        box.querySelectorAll('[data-re]').forEach(b => b.onclick = () => { D.avisos.unshift({ t: Date.now(), cliente: b.dataset.re, tipo: 'reactivar' }); st().log('Envió mensaje de reactivación', st().cliente(b.dataset.re).nombre); st().save(); U.toast('Mensaje enviado (simulado)'); pintar(); });
        box.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => { const [c, s] = b.dataset.ag.split('|'); LG.agenda.nueva({ cliente: c, servicios: [s], dia: siguienteDia() }); });
      }
      el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; pintar(); });
    }
    pintar();
  }
  function siguienteDia() { let t = U.inicioDia() + DIA; while (!M.abierto(t + 12 * 36e5)) t += DIA; return M.diaISO(t); }

  /* ===== Servicios y productos ===== */
  function renderServicios(el) {
    const D = db(), duena = LG.sesion.rol === 'duena';
    const cats = [...new Set(D.servicios.map(s => s.cat))];
    el.innerHTML = cats.map(cat => '<section class="sec"><div class="sec-h"><h2>' + esc(cat) + '</h2><p>Comisión ' + D.ajustes.comisiones[cat] + '%</p></div><div class="tabla-wrap"><table class="tabla"><thead><tr><th>Servicio</th><th class="r">Duración</th><th class="r">Precio</th><th class="r">Vuelve cada</th></tr></thead><tbody>' +
      D.servicios.filter(s => s.cat === cat).map(s => '<tr><td><b>' + esc(s.nombre) + '</b></td><td class="r num">' + s.dur + ' min</td><td class="r">' + (duena ? '<input type="number" min="0" step="1" value="' + s.precio + '" data-pr="' + s.id + '" aria-label="Precio de ' + esc(s.nombre) + '">' : '<b class="num">' + U.soles(s.precio, 0) + '</b>') + '</td><td class="r num">' + (s.ciclo ? s.ciclo + ' días' : '—') + '</td></tr>').join('') + '</tbody></table></div></section>').join('') +
      (duena ? '<div class="fila sec-s"><button class="btn btn-dark" data-g>Guardar precios</button></div>' : '');
    const g = el.querySelector('[data-g]');
    if (g) g.onclick = () => { const c = []; el.querySelectorAll('[data-pr]').forEach(i => { const s = st().servicio(i.dataset.pr); const v = Number(i.value); if (v > 0 && v !== s.precio) { c.push(s.nombre + ': ' + U.soles(s.precio, 0) + ' → ' + U.soles(v, 0)); s.precio = v; } }); if (!c.length) { U.toast('No hay cambios que guardar', 'info'); return; } st().log('Cambió precio', c.join(' · ')); st().save(); U.toast('Precios guardados'); };
  }
  function renderProductos(el) {
    const D = db();
    const vend = {};
    D.ventas.filter(v => v.t > Date.now() - 30 * DIA).forEach(v => v.lineas.filter(l => l.tipo === 'producto').forEach(l => { vend[l.id] = (vend[l.id] || 0) + l.cant; }));
    el.innerHTML = '<div class="tabla-wrap"><table class="tabla tabla-cli"><thead><tr><th>Producto</th><th class="r">Precio</th><th class="r">Costo</th><th class="r">Margen</th><th class="r">Vendidos 30 d</th><th class="r">Stock</th><th></th></tr></thead><tbody>' +
      D.productos.map(p => '<tr><td><b>' + esc(p.nombre) + '</b></td><td class="r num">' + U.soles(p.precio) + '</td><td class="r num">' + U.soles(p.costo) + '</td><td class="r num">' + Math.round((p.precio - p.costo) / p.precio * 100) + '%</td><td class="r num">' + (vend[p.id] || 0) + '</td><td class="r">' + (p.stock < p.min ? '<span class="tag tag-red">' + icon('alert') + p.stock + '</span>' : '<span class="num">' + p.stock + '</span>') + '</td><td class="r"><button class="btn btn-sm btn-line" data-ing="' + p.id + '">Ingresar</button></td></tr>').join('') + '</tbody></table></div>';
    el.querySelectorAll('[data-ing]').forEach(b => b.onclick = async () => {
      const p = st().producto(b.dataset.ing);
      const r = await U.modal('Ingresar ' + p.nombre, '<label class="campo">Unidades que llegaron<input name="n" type="number" min="1" step="1" required></label>', [['no', 'Cancelar', 'btn-line'], ['ok', 'Sumar al stock', 'btn-dark']]);
      if (r.v !== 'ok') return;
      const n = Number(r.data.get('n'));
      if (!(n > 0) || !Number.isInteger(n)) { U.toast('Escribe cuántas unidades llegaron (número entero).', 'error'); return; }
      p.stock += n; st().log('Ingresó stock', p.nombre + ' +' + n); st().save(); U.toast('Stock de ' + p.nombre + ': ' + p.stock); LG.refrescar();
    });
  }

  /* ===== Reportes ===== */
  function renderReportes(el, params) {
    let rango = params.get('r') || '30';
    function pintar() {
      const D = db(), h0 = U.inicioDia(), A = D.ajustes;
      const desde = rango === 'hoy' ? h0 : h0 - Number(rango) * DIA;
      const vs = D.ventas.filter(v => v.t >= desde && !v.anulada);
      const cab = '<div class="barra-f"><div class="chips">' + [['hoy', 'Hoy'], ['7', '7 días'], ['30', '30 días']].map(r => '<button class="chip' + (r[0] === rango ? ' on' : '') + '" data-r="' + r[0] + '">' + r[1] + '</button>').join('') + '</div><button class="btn btn-line" data-csv' + (vs.length ? '' : ' disabled') + '>' + icon('download') + 'Exportar a Excel</button></div>';
      if (!vs.length) { el.innerHTML = cab + U.vacio('chart', rango === 'hoy' ? 'Hoy todavía no se cobró nada' : 'Sin ventas en este rango', rango === 'hoy' ? 'El día empieza en cero. Cobra una cita y vuelve aquí.' : '', '<button class="btn btn-line" data-r="7">Ver los últimos 7 días</button>'); enlazar(); return; }
      const total = vs.reduce((s, v) => s + v.total, 0);
      const ls = vs.flatMap(v => v.lineas);
      const com = M.comision(ls, A.comisiones);
      const insumos = ls.filter(l => l.tipo === 'servicio').reduce((s, l) => s + l.total * (A.insumos[l.cat] || 0) / 100, 0);
      const costoProd = ls.filter(l => l.tipo === 'producto').reduce((s, l) => s + (l.costo || 0) * l.cant, 0);
      const dias = new Set(vs.map(v => M.diaISO(v.t))).size;
      const fijos = dias * A.fijoDia;
      const ganancia = total - com.total - insumos - costoProd - fijos;
      const citasR = D.citas.filter(c => c.inicio >= desde && c.inicio < Date.now());
      const noVino = citasR.filter(c => c.estado === 'no_vino').length;
      let occ = 0, nd = 0; for (let t = desde; t < Math.min(Date.now(), h0 + DIA); t += DIA) { if (!M.abierto(t + 12 * 36e5)) continue; occ += ocupacion(M.diaISO(t)); nd++; }
      const porCat = {}, porEst = {}, porHora = {};
      ls.filter(l => l.tipo === 'servicio').forEach(l => { porCat[l.cat] = (porCat[l.cat] || 0) + l.total; porEst[l.estilista] = (porEst[l.estilista] || 0) + l.total; });
      citasR.filter(c => c.estado === 'terminada').forEach(c => { const h = new Date(c.inicio).getHours(); porHora[h] = (porHora[h] || 0) + 1; });
      const nds = rango === 'hoy' ? 1 : Number(rango); const porDia = [];
      for (let i = nds - 1; i >= 0; i--) { const a = h0 - i * DIA; const s = vs.filter(v => v.t >= a && v.t < a + DIA).reduce((x, v) => x + v.total, 0); porDia.push({ l: nds === 30 ? (i % 3 === 0 ? String(new Date(a).getDate()) : '') : U.fechaDia(a).split(' ').slice(0, 2).join(' '), v: Math.round(s), fmt: nds === 30 ? ' ' : U.soles(s, 0), marca: !M.abierto(a + 12 * 36e5) }); }
      const horas = []; for (let h = 9; h <= 19; h++) horas.push({ l: h + 'h', v: porHora[h] || 0 });
      el.innerHTML = cab + '<div class="kpis"><div class="kpi"><span>Ventas</span><b class="num">' + U.soles(total, 0) + '</b><small>' + U.plural(vs.length, 'atención', 'atenciones') + ' · ticket ' + U.soles(total / vs.length, 0) + '</small></div>' +
        '<div class="kpi"><span>Ocupación</span><b class="num">' + (nd ? Math.round(occ / nd * 100) : 0) + '%</b><small>promedio de ' + U.plural(nd, 'día') + ' abiertos</small></div>' +
        '<div class="kpi"><span>No vinieron</span><b class="num">' + (citasR.length ? Math.round(noVino / citasR.length * 100) : 0) + '%</b><small>' + U.plural(noVino, 'cita') + ' perdidas</small></div>' +
        '<div class="kpi"><span>Ganancia estimada</span><b class="num">' + U.soles(ganancia, 0) + '</b><small>' + Math.round(ganancia / total * 100) + '% de las ventas</small></div></div>' +
        '<p class="formula sec-s">Ganancia = ventas ' + U.soles(total, 0) + ' − comisiones ' + U.soles(com.total, 0) + ' − insumos ' + U.soles(insumos, 0) + ' (color ' + A.insumos.Color + '%, tratamientos ' + A.insumos.Tratamiento + '% del servicio…) − costo de productos ' + U.soles(costoProd, 0) + ' − gastos fijos ' + U.soles(fijos, 0) + ' (' + U.soles(A.fijoDia, 0) + ' × ' + U.plural(dias, 'día') + ') = <b>' + U.soles(ganancia, 0) + '</b>. Los supuestos se cambian en Ajustes.</p>' +
        '<div class="grid2 sec"><section class="caja caja-p"><div class="sec-h"><h2>Ventas por día</h2><p>Domingos cerrado</p></div>' + U.barras(porDia, { alto: 130 }) + '</section>' +
        '<section class="caja caja-p"><div class="sec-h"><h2>Por tipo de servicio</h2></div>' + U.barras(Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v: Math.round(v), fmt: U.soles(v, 0) })), { horizontal: true }) + '</section>' +
        '<section class="caja caja-p"><div class="sec-h"><h2>Por estilista</h2></div>' + U.barras(D.estilistas.map(e => ({ l: U.nombreCorto(e.nombre), v: Math.round(porEst[e.id] || 0), fmt: U.soles(porEst[e.id] || 0, 0) })), { horizontal: true }) + '</section>' +
        '<section class="caja caja-p"><div class="sec-h"><h2>Hora de inicio de las citas</h2><p>Para armar turnos</p></div>' + U.barras(horas, { alto: 120 }) + '</section></div>';
      enlazar();
      el.querySelector('[data-csv]').onclick = () => { U.csv('lifeglam-ventas-' + (rango === 'hoy' ? 'hoy' : rango + 'dias'), [['Fecha', 'Boleta', 'Clienta', 'Concepto', 'Tipo', 'Estilista', 'Total (S/)', 'Medio']].concat(vs.flatMap(v => v.lineas.map(l => [new Date(v.t).toLocaleString('es-PE'), v.serie + '-' + v.num, v.cliente ? st().cliente(v.cliente).nombre : '', l.nombre, l.tipo, l.estilista ? st().estilista(l.estilista).nombre : '', String(l.total.toFixed(2)).replace('.', ','), v.medio])))); U.toast('Descargaste ' + U.plural(vs.length, 'venta') + ' en Excel (CSV)'); };
    }
    function enlazar() { el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { rango = b.dataset.r; pintar(); }); }
    pintar();
  }

  LG.gestion = { ocupacion };
  LG.vistas.tablero = { titulo: 'Tablero de hoy', menu: 'Tablero', icono: 'home', modulo: 'tablero', render: renderTablero };
  LG.vistas.comisiones = { titulo: 'Comisiones', icono: 'cash', modulo: 'comisiones', render: renderComisiones };
  LG.vistas.recordatorios = { titulo: 'Recordatorios y reactivación', menu: 'Recordatorios', corto: 'Avisos', icono: 'whatsapp', modulo: 'recordatorios', badge: () => db().citas.filter(c => M.diaISO(c.inicio) === siguienteDia() && c.estado === 'reservada' && !c.recordado).length, render: renderRecordatorios };
  LG.vistas.servicios = { titulo: 'Servicios y precios', menu: 'Servicios', icono: 'note', modulo: 'servicios', render: renderServicios };
  LG.vistas.productos = { titulo: 'Productos y stock', menu: 'Productos', icono: 'box', modulo: 'productos', badge: () => db().productos.filter(p => p.stock < p.min).length, render: renderProductos };
  LG.vistas.reportes = { titulo: 'Reportes', icono: 'chart', modulo: 'reportes', render: renderReportes };
})();
