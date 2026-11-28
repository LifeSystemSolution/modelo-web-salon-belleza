/* Cobro (citas y venta de productos), boleta, fichas de clientas y "Mi día" de la estilista */
(function () {
  const LG = (window.LG = window.LG || {});
  const U = LG.ui, esc = U.esc, icon = LG.icon, M = LG.motor;
  const db = () => LG.store.db;
  const st = () => LG.store;
  const MIN = 6e4;
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  function boletaHTML(v) {
    const E = db().empresa, c = v.cliente ? st().cliente(v.cliente) : null;
    const base = M.r2(v.total / 1.18);
    return '<div class="ticket"><h1>' + esc(E.nombre) + '</h1><p>' + esc(E.razon) + '<br>RUC ' + E.ruc + ' (ficticio)<br>' + esc(E.direccion) + '</p><h2>BOLETA DE VENTA ELECTRÓNICA<br>' + v.serie + '-' + String(v.num).padStart(8, '0') + '</h2>' +
      '<p>' + U.fechaLarga(v.t) + ' ' + U.hora(v.t) + (c ? '<br>' + esc(c.nombre) : '') + '</p><table>' + v.lineas.map(l => '<tr><td>' + l.cant + ' ' + esc(l.nombre) + (l.estilista ? '<br><small>' + esc(U.nombreCorto(st().estilista(l.estilista).nombre)) + '</small>' : '') + '</td><td class="r">' + U.soles(l.total) + '</td></tr>').join('') + '</table>' +
      (v.desc ? '<p class="r">Descuento −' + U.soles(v.desc) + '</p>' : '') + '<p class="r">Op. gravada ' + U.soles(base) + '<br>IGV 18% ' + U.soles(v.total - base) + '</p><p class="r tk-total">TOTAL ' + U.soles(v.total) + '</p>' +
      (v.propina ? '<p>Propina para la estilista: ' + U.soles(v.propina) + ' (no forma parte de la boleta)</p>' : '') + '<p>' + esc(v.medio) + '</p><p class="peq">Representación impresa de demostración. Envío a SUNAT simulado. ¡Gracias por tu visita!</p></div>';
  }
  function verVenta(id) {
    const v = st().venta(id), c = v.cliente ? st().cliente(v.cliente) : null;
    const p = U.panel('<div class="panel-h"><div style="flex:1;min-width:0"><span class="sub">' + U.fechaDia(v.t) + ' ' + U.hora(v.t) + ' · ' + esc(v.medio) + '</span><h2>Boleta ' + v.serie + '-' + v.num + '</h2></div><button class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div>' +
      '<div class="panel-c">' + (c ? '<p><b>' + esc(c.nombre) + '</b></p>' : '') + '<ul class="desglose">' + v.lineas.map(l => '<li><span>' + esc(l.nombre) + '<small>' + (l.estilista ? esc(U.nombreCorto(st().estilista(l.estilista).nombre)) : '') + '</small></span><b class="num">' + U.soles(l.total) + '</b></li>').join('') + (v.desc ? '<li><span>Descuento</span><b class="num">−' + U.soles(v.desc) + '</b></li>' : '') + '</ul><p class="res-total"><span>Total</span><b class="num">' + U.soles(v.total) + '</b></p>' + (v.propina ? '<p class="muted">Propina: ' + U.soles(v.propina) + '</p>' : '') + '</div>' +
      '<div class="panel-f"><button class="btn btn-line" data-print>' + icon('print') + 'Imprimir boleta</button></div>');
    p.querySelector('[data-print]').onclick = () => U.imprimir(boletaHTML(v));
  }

  /* ===== Cobro ===== */
  function render(el, params) {
    const D = db();
    const cita = params.get('cita') ? st().cita(params.get('cita')) : null;
    const s = { lineas: [], cliente: cita ? cita.cliente : null, desc: 0, propina: 0, medio: 'Yape', cita };
    if (cita) cita.servicios.forEach(id => { const x = st().servicio(id); s.lineas.push({ tipo: 'servicio', id, nombre: x.nombre, cat: x.cat, cant: 1, precio: x.precio, total: x.precio, estilista: cita.estilista }); });
    const porCobrar = D.citas.filter(c => c.estado === 'en_atencion').sort((a, b) => (b.listaCobrar || 0) - (a.listaCobrar || 0) || a.inicio - b.inicio);
    el.innerHTML = '<div class="cob">' +
      '<section class="cob-izq"><h2 class="h-sec">Por cobrar</h2>' + (porCobrar.length ? '<div class="cob-lista">' + porCobrar.map(c => '<a class="cob-cita' + (cita && cita.id === c.id ? ' on' : '') + '" href="#/cobro?cita=' + c.id + '"><b>' + esc(U.nombreCorto(st().cliente(c.cliente).nombre)) + '</b><span>' + esc(st().nombreServs(c.servicios)) + ' · ' + esc(U.nombreCorto(st().estilista(c.estilista).nombre)) + '</span>' + (c.listaCobrar ? '<em>' + icon('check') + 'Terminó</em>' : '<em class="muted">En atención</em>') + '</a>').join('') + '</div>' : U.vacio('cash', 'Nadie está esperando para pagar', 'Cuando marques "Llegó" en una cita, aparecerá aquí para cobrar al terminar.', '<a class="btn btn-line" href="#/agenda">Ir a la agenda</a>')) +
      (LG.tieneModulo('productos') ? '<h2 class="h-sec">Agregar productos</h2><div class="cob-prods">' + D.productos.map(p => '<button type="button" class="cob-prod" data-p="' + p.id + '"' + (p.stock <= 0 ? ' disabled' : '') + '>' + LG.illus('frasco', 32) + '<span><b>' + esc(p.nombre) + '</b><small>' + U.soles(p.precio) + ' · ' + (p.stock <= 0 ? 'agotado' : U.plural(p.stock, 'unidad', 'unidades')) + '</small></span></button>').join('') + '</div>' : '') + '</section>' +
      '<aside class="cob-der caja caja-p" id="cuenta"></aside></div>';
    const cuenta = el.querySelector('#cuenta');
    function pintar() {
      const sub = s.lineas.reduce((a, l) => a + l.total, 0);
      const total = M.r2(Math.max(0, sub - s.desc));
      const c = s.cliente ? st().cliente(s.cliente) : null;
      if (!s.lineas.length) { cuenta.innerHTML = '<h2>Cuenta</h2>' + U.vacio('receipt', 'Elige a quién cobrar', 'Toca una clienta de "Por cobrar" o agrega productos para una venta de mostrador.'); return; }
      cuenta.innerHTML = '<h2>Cuenta' + (c ? ' de ' + esc(U.nombreCorto(c.nombre)) : '') + '</h2><ul class="car-items">' + s.lineas.map((l, i) => '<li><div><b>' + esc(l.nombre) + '</b><small>' + (l.tipo === 'servicio' ? esc(U.nombreCorto(st().estilista(l.estilista).nombre)) : 'Producto') + '</small></div>' + (l.tipo === 'producto' ? '<div class="qty"><button type="button" data-m="' + i + '" aria-label="Quitar uno">−</button><span class="num">' + l.cant + '</span><button type="button" data-a="' + i + '" aria-label="Agregar uno">+</button></div>' : '<span></span>') + '<b class="num">' + U.soles(l.total) + '</b></li>').join('') + '</ul>' +
        '<div class="campos campos-sm"><label class="campo">Descuento (S/)<input type="number" min="0" step="1" data-desc value="' + (s.desc || '') + '" placeholder="0"></label><label class="campo">Propina (S/)<input type="number" min="0" step="1" data-prop value="' + (s.propina || '') + '" placeholder="0"><small>Va a la estilista</small></label></div>' +
        '<dl class="car-tot"><dt>Subtotal</dt><dd class="num">' + U.soles(sub) + '</dd>' + (s.desc ? '<dt>Descuento</dt><dd class="num">−' + U.soles(s.desc) + '</dd>' : '') + '<dt class="t">Total</dt><dd class="t num">' + U.soles(total) + '</dd></dl>' +
        '<div class="medios" role="radiogroup" aria-label="Medio de pago">' + ['Yape', 'Efectivo', 'Tarjeta', 'Plin'].map(m => '<button type="button" data-medio="' + m + '"' + (s.medio === m ? ' class="on"' : '') + '>' + m + '</button>').join('') + '</div>' +
        '<button class="btn btn-primary btn-lg car-ok" data-ok>' + icon('check') + 'Cobrar ' + U.soles(total + (s.propina || 0)) + '</button>' + (s.propina ? '<p class="muted res-nota">Incluye ' + U.soles(s.propina) + ' de propina.</p>' : '');
      cuenta.querySelector('[data-desc]').onchange = e => { const d = Math.max(0, Number(e.target.value) || 0); if (d > sub) { U.toast('El descuento no puede ser mayor que el subtotal.', 'error'); } else s.desc = d; pintar(); };
      cuenta.querySelector('[data-prop]').onchange = e => { s.propina = Math.max(0, Number(e.target.value) || 0); pintar(); };
      cuenta.querySelectorAll('[data-medio]').forEach(b => b.onclick = () => { s.medio = b.dataset.medio; pintar(); });
      cuenta.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const l = s.lineas[b.dataset.m]; l.cant--; l.total = l.cant * l.precio; if (!l.cant) s.lineas.splice(b.dataset.m, 1); pintar(); });
      cuenta.querySelectorAll('[data-a]').forEach(b => b.onclick = () => agregarProd(s.lineas[b.dataset.a].id));
      cuenta.querySelector('[data-ok]').onclick = cobrar;
    }
    function agregarProd(pid) {
      const p = st().producto(pid);
      const l = s.lineas.find(x => x.id === pid);
      if ((l ? l.cant : 0) + 1 > p.stock) { U.toast('No hay más stock de ' + p.nombre + '.', 'error'); return; }
      if (l) { l.cant++; l.total = l.cant * l.precio; } else s.lineas.push({ tipo: 'producto', id: pid, nombre: p.nombre, cant: 1, precio: p.precio, total: p.precio, costo: p.costo, estilista: cita ? cita.estilista : null });
      pintar();
    }
    function cobrar() {
      const sub = s.lineas.reduce((a, l) => a + l.total, 0);
      const v = { id: 'V' + st().nextId('venta'), serie: 'B001', num: ++D.contadores.b, t: Date.now(), cita: cita ? cita.id : null, cliente: s.cliente, lineas: s.lineas.map(l => Object.assign({}, l)), desc: s.desc, propina: s.propina, total: M.r2(sub - s.desc), medio: s.medio, por: LG.sesion.personaId };
      v.lineas.filter(l => l.tipo === 'producto').forEach(l => { st().producto(l.id).stock -= l.cant; });
      D.ventas.push(v);
      if (cita) { cita.estado = 'terminada'; cita.venta = v.id; delete cita.listaCobrar; }
      st().log('Cobró', 'B001-' + v.num + ' · ' + U.soles(v.total) + ' · ' + v.medio);
      st().save();
      LG.refrescarNav();
      cuenta.innerHTML = '<div class="listo">' + LG.illus('cobro', 64) + '<h2>Boleta B001-' + v.num + '</h2><p class="num">' + U.soles(v.total) + ' · ' + esc(v.medio) + (v.propina ? ' · propina ' + U.soles(v.propina) : '') + '</p><div class="fila"><button class="btn btn-primary" data-print>' + icon('print') + 'Imprimir boleta</button><a class="btn btn-line" href="#/agenda">Volver a la agenda</a></div>' +
        (s.cliente && LG.tieneModulo('recordatorios') ? '<p class="muted">Te avisaremos cuando le toque su próximo retoque.</p>' : '') + '</div>';
      cuenta.querySelector('[data-print]').onclick = () => U.imprimir(boletaHTML(v));
    }
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => agregarProd(b.dataset.p));
    pintar();
  }

  /* ===== Clientas ===== */
  function ficha(id) {
    const c = st().cliente(id);
    const h = st().historia(id);
    const prox = db().citas.filter(x => x.cliente === id && x.inicio >= U.inicioDia() && !['cancelada', 'no_vino'].includes(x.estado)).sort((a, b) => a.inicio - b.inicio)[0];
    const re = st().reactivar(id);
    const gasto = h.filter(x => x.total && x.t > Date.now() - 90 * 864e5).reduce((s, x) => s + x.total, 0);
    const p = U.panel('<div class="panel-h">' + U.avatar(c.nombre) + '<div style="flex:1;min-width:0"><span class="sub">Clienta desde ' + U.fecha(c.desde) + ' · ' + esc(c.cel) + '</span><h2>' + esc(c.nombre) + '</h2></div><button class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div>' +
      '<div class="panel-c">' + (prox ? '<p class="alerta">' + icon('calendar') + '<span>Próxima cita: <b>' + U.fechaDia(prox.inicio) + ' ' + U.hora(prox.inicio) + '</b> · ' + esc(st().nombreServs(prox.servicios)) + '</span></p>' : re ? '<p class="alerta mal">' + icon('clock') + '<span>Le toca su <b>' + esc(re.s.nombre.toLowerCase()) + '</b>: van ' + re.dias + ' días (suele volver cada ' + re.s.ciclo + ').</span></p>' : '') +
      '<div class="dato-grid"><div class="dato"><span>Estilista de siempre</span><b>' + (c.preferida ? esc(U.nombreCorto(st().estilista(c.preferida).nombre)) : 'Aún no tiene') + '</b></div><div class="dato"><span>Gastó en 90 días</span><b class="num">' + U.soles(gasto) + '</b></div></div>' +
      '<label class="campo">Fórmula de color<textarea data-f rows="2" placeholder="Ej.: 7.1 + 6 % (20 vol), 35 min">' + esc(c.formula) + '</textarea></label><label class="campo">Alergias o cuidados<input data-al value="' + esc(c.alergia) + '" placeholder="Ninguna"></label>' +
      '<section class="bloque"><h3>Historial</h3>' + (h.length ? '<ul class="desglose">' + h.slice(0, 12).map(x => '<li><span>' + esc(st().nombreServs(x.servicios)) + '<small>' + U.fechaDia(x.t) + (x.estilista ? ' · ' + esc(U.nombreCorto(st().estilista(x.estilista).nombre)) : '') + '</small></span>' + (x.total ? '<b class="num">' + U.soles(x.total) + '</b>' : '<small class="muted">antes del sistema</small>') + '</li>').join('') + '</ul>' : '<p class="muted">Aún no tiene visitas.</p>') + '</section></div>' +
      '<div class="panel-f"><button class="btn btn-dark" data-g>Guardar ficha</button>' + (LG.sesion.rol !== 'estilista' ? '<button class="btn btn-primary" data-cita>' + icon('plus') + 'Agendar cita</button>' : '') + '</div>');
    p.querySelector('[data-g]').onclick = () => { c.formula = p.querySelector('[data-f]').value.trim(); c.alergia = p.querySelector('[data-al]').value.trim(); st().log('Actualizó ficha', c.nombre); st().save(); U.toast('Ficha de ' + U.nombreCorto(c.nombre) + ' guardada'); };
    const b = p.querySelector('[data-cita]'); if (b) b.onclick = () => { U.cerrarPanel(); LG.agenda.nueva({ cliente: id, servicios: re ? [re.id] : [c.tipicos[0]] }); };
  }
  function renderClientes(el) {
    let q = '', filtro = '';
    const mia = LG.sesion.rol === 'estilista' ? LG.sesion.persona.estilista : '';
    el.innerHTML = '<div class="barra-f"><label class="buscar">' + icon('search') + '<input type="search" data-buscar placeholder="Nombre o celular" aria-label="Buscar clientas"><kbd>/</kbd></label><div class="chips"><button class="chip on" data-f="">Todas</button><button class="chip" data-f="toca">Les toca volver</button>' + (mia ? '<button class="chip" data-f="mias">Mis clientas</button>' : '') + '</div></div><p class="muted ayuda">Datos ficticios.</p><div id="lista"></div>';
    const lista = el.querySelector('#lista');
    function pintar() {
      const qq = norm(q);
      let rows = db().clientes.filter(c => !qq || norm(c.nombre + ' ' + c.cel).includes(qq)).map(c => ({ c, h: st().historia(c.id), re: filtro === 'toca' || !qq ? st().reactivar(c.id) : null }));
      if (filtro === 'toca') rows = rows.filter(x => x.re).sort((a, b) => b.re.atraso - a.re.atraso);
      else if (filtro === 'mias') rows = rows.filter(x => x.c.preferida === mia);
      else rows.sort((a, b) => (b.h[0] ? b.h[0].t : 0) - (a.h[0] ? a.h[0].t : 0));
      if (!rows.length) { lista.innerHTML = U.vacio('users', 'No encontramos a "' + q + '"', 'Regístrala al agendar su primera cita.'); return; }
      lista.innerHTML = '<div class="tabla-wrap"><table class="tabla tabla-cli"><thead><tr><th>Clienta</th><th>Estilista</th><th>Última visita</th><th>Lo que suele hacerse</th>' + (filtro === 'toca' ? '<th>Le toca</th>' : '') + '</tr></thead><tbody>' +
        rows.slice(0, 80).map(x => '<tr data-id="' + x.c.id + '" tabindex="0"><td><b>' + esc(x.c.nombre) + '</b>' + (x.c.alergia ? ' <span class="tag tag-red">' + icon('alert') + 'Alergia</span>' : '') + '<br><small class="muted">' + esc(x.c.cel) + '</small></td><td>' + (x.c.preferida ? esc(U.nombreCorto(st().estilista(x.c.preferida).nombre)) : '—') + '</td><td>' + (x.h[0] ? U.fechaDia(x.h[0].t) : '—') + '</td><td>' + esc(st().nombreServs(x.c.tipicos)) + '</td>' + (filtro === 'toca' ? '<td><b>' + esc(x.re.s.nombre) + '</b><br><small class="muted">hace ' + x.re.dias + ' días</small></td>' : '') + '</tr>').join('') + '</tbody></table></div>';
      lista.querySelectorAll('tr[data-id]').forEach(tr => { tr.onclick = () => ficha(tr.dataset.id); tr.onkeydown = e => { if (e.key === 'Enter') ficha(tr.dataset.id); }; });
    }
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; el.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); pintar(); });
    const inp = el.querySelector('[data-buscar]'); let t;
    inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { q = inp.value; pintar(); }, 150); };
    pintar();
  }

  /* ===== Mi día (estilista) ===== */
  function renderMiDia(el) {
    const eid = LG.sesion.persona.estilista;
    const e = st().estilista(eid);
    const h0 = U.inicioDia();
    const hoy = db().citas.filter(c => c.estilista === eid && c.inicio >= h0 && c.inicio < h0 + 864e5 && c.estado !== 'cancelada').sort((a, b) => a.inicio - b.inicio);
    const pct = db().ajustes.comisiones;
    const lineasDe = desde => db().ventas.filter(v => v.t >= desde && !v.anulada).flatMap(v => v.lineas.filter(l => l.estilista === eid));
    const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    const cH = M.comision(lineasDe(h0), pct), cM = M.comision(lineasDe(mes.getTime()), pct);
    const propM = db().ventas.filter(v => v.t >= mes.getTime() && v.propina && v.lineas.some(l => l.estilista === eid)).reduce((s, v) => s + v.propina, 0);
    const sig = hoy.find(c => ['reservada', 'confirmada', 'en_atencion'].includes(c.estado));
    el.innerHTML = '<div class="kpis"><div class="kpi"><span>Citas de hoy</span><b class="num">' + hoy.filter(c => c.estado !== 'no_vino').length + '</b><small>' + U.plural(hoy.filter(c => c.estado === 'terminada').length, 'atendida') + '</small></div><div class="kpi"><span>Comisión de hoy</span><b class="num">' + U.soles(cH.total) + '</b><small>de ' + U.soles(cH.ventaS + cH.ventaP, 0) + ' vendidos</small></div>' +
      '<div class="kpi"><span>Comisión del mes</span><b class="num">' + U.soles(cM.total, 0) + '</b><small>+ propinas ' + U.soles(propM, 0) + '</small></div><div class="kpi"><span>Siguiente</span><b>' + (sig ? U.hora(sig.inicio) : '—') + '</b><small>' + (sig ? esc(U.nombreCorto(st().cliente(sig.cliente).nombre)) : 'Sin más citas hoy') + '</small></div></div>' +
      '<h2 class="h-sec">Mi día · ' + esc(U.nombreCorto(e.nombre)) + '</h2>' + (hoy.length ? '<ol class="paradas">' + hoy.map(c => { const cl = st().cliente(c.cliente); return '<li class="parada' + (c.estado === 'terminada' ? ' hecha' : '') + '"><span class="par-n">' + U.hora(c.inicio) + '</span><div class="par-c"><div class="par-h"><b>' + esc(cl.nombre) + '</b>' + LG.agenda.estado(c) + '</div><p>' + icon('clock') + esc(st().nombreServs(c.servicios)) + ' · ' + c.dur + ' min</p>' + (cl.formula ? '<p class="muted">Fórmula anterior: ' + esc(cl.formula) + '</p>' : '') + (cl.alergia ? '<p class="neg">' + icon('alert') + esc(cl.alergia) + '</p>' : '') + '<div class="par-acc"><button class="btn btn-line" data-ficha="' + cl.id + '">Ficha</button><button class="btn btn-ghost" data-cita="' + c.id + '">Detalle</button>' + (c.estado === 'en_atencion' && !c.listaCobrar ? '<button class="btn btn-primary" data-term="' + c.id + '">' + icon('check') + 'Terminé</button>' : '') + '</div></div></li>'; }).join('') + '</ol>' : U.vacio('calendar', 'No tienes citas hoy', 'Cuando recepción te asigne una, aparecerá aquí.')) +
      '<p class="formula sec-s">Comisión = servicios × % de su categoría (corte ' + pct.Corte + '%, color ' + pct.Color + '%, tratamiento ' + pct.Tratamiento + '%) + productos × ' + pct.productos + '%. Las propinas son aparte.</p>';
    el.querySelectorAll('[data-ficha]').forEach(b => b.onclick = () => ficha(b.dataset.ficha));
    el.querySelectorAll('[data-cita]').forEach(b => b.onclick = () => LG.agenda.detalle(b.dataset.cita));
    el.querySelectorAll('[data-term]').forEach(b => b.onclick = () => { const c = st().cita(b.dataset.term); c.listaCobrar = Date.now(); st().log('Terminó la atención', st().cliente(c.cliente).nombre); st().save(); U.toast('Avisamos a recepción para cobrar'); LG.refrescar(); });
  }

  LG.cobro = { verVenta, boletaHTML };
  LG.clientes = { ficha };
  LG.vistas.cobro = { titulo: 'Cobrar', icono: 'cash', modulo: 'cobro', badge: () => db().citas.filter(c => c.estado === 'en_atencion' && c.listaCobrar).length, render };
  LG.vistas.clientes = { titulo: 'Clientas', icono: 'users', modulo: 'clientes', render: renderClientes };
  LG.vistas.midia = { titulo: 'Mi día', icono: 'home', modulo: 'midia', render: renderMiDia };
})();
