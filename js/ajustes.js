/* Ajustes: salón, mejor horario, comisiones, costos, plantillas, equipo, historial, datos del demo */
(function () {
  const LG = (window.LG = window.LG || {});
  const U = LG.ui, esc = U.esc, icon = LG.icon, M = LG.motor;
  const db = () => LG.store.db;
  const NOM_F = { hora: 'Hora pedida', especialista: 'Especialista', encaje: 'Encaje en la agenda', carga: 'Reparto de carga' };
  const sec = (t, d, c) => '<section class="aj-sec"><div><h2>' + t + '</h2><p>' + d + '</p></div><div>' + c + '</div></section>';

  function render(el) {
    const D = db(), E = D.empresa, A = D.ajustes;
    const cats = Object.keys(A.comisiones).filter(k => k !== 'productos');
    el.innerHTML =
      sec('Datos del salón', 'Salen en la boleta y en la web.', '<div class="campos"><label class="campo">Nombre<input data-emp="nombre" value="' + esc(E.nombre) + '"></label><label class="campo">Razón social<input data-emp="razon" value="' + esc(E.razon) + '"></label><label class="campo">RUC<input data-emp="ruc" value="' + esc(E.ruc) + '" inputmode="numeric" maxlength="11"></label><label class="campo">Dirección<input data-emp="direccion" value="' + esc(E.direccion) + '"></label><label class="campo">Horario<input data-emp="horario" value="' + esc(E.horario) + '"></label></div><button class="btn btn-dark" data-g-emp>Guardar datos</button>') +
      (LG.tieneModulo('sugerencia') ? sec('Mejor horario', 'Cuánto pesa cada criterio al proponer horarios. La suma debería ser 100.', '<div class="pesos">' + Object.keys(NOM_F).map(k => '<label class="peso"><span>' + NOM_F[k] + '</span><input type="range" min="0" max="60" data-p="' + k + '" value="' + A.pesos[k] + '"><output class="num">' + A.pesos[k] + '</output></label>').join('') + '</div><p class="suma" data-suma></p><div class="caja caja-p prev"><p class="muted">Vista previa: tinte de raíz mañana a las 4:00 p. m. para una clienta de Valeria</p><div data-prev class="sugs"></div></div><div class="fila"><button class="btn btn-dark" data-g-p>Guardar pesos</button><button class="btn btn-ghost" data-reset-p>Valores sugeridos</button></div>') : '') +
      (LG.tieneModulo('comisiones') ? sec('Comisiones', 'Porcentaje que gana la estilista sobre cada venta.', '<div class="campos campos-sm">' + cats.map(k => '<label class="campo">' + esc(k) + '<input type="number" min="0" max="80" data-c="' + esc(k) + '" value="' + A.comisiones[k] + '"><small>% del servicio</small></label>').join('') + '<label class="campo">Productos<input type="number" min="0" max="50" data-c="productos" value="' + A.comisiones.productos + '"><small>% de la venta</small></label></div><button class="btn btn-dark" data-g-c>Guardar comisiones</button>') : '') +
      (LG.tieneModulo('reportes') ? sec('Costos para la ganancia', 'Insumos que gasta cada servicio y gastos fijos del día (alquiler, recepción, luz).', '<div class="campos campos-sm">' + cats.map(k => '<label class="campo">Insumos ' + esc(k.toLowerCase()) + '<input type="number" min="0" max="60" data-i="' + esc(k) + '" value="' + A.insumos[k] + '"><small>% del precio</small></label>').join('') + '<label class="campo">Gastos fijos<input type="number" min="0" step="10" data-fijo value="' + A.fijoDia + '"><small>S/ por día abierto</small></label></div><button class="btn btn-dark" data-g-i>Guardar costos</button>') : '') +
      (LG.tieneModulo('recordatorios') ? sec('Mensajes de WhatsApp', 'Variables: {nombre} {hora} {servicio} {estilista} {dias} {sugerencia}', '<label class="campo">Recordatorio de cita<textarea data-pl="recordatorio" rows="3">' + esc(A.plantillas.recordatorio) + '</textarea></label><label class="campo">Les toca volver<textarea data-pl="reactivar" rows="3">' + esc(A.plantillas.reactivar) + '</textarea></label><button class="btn btn-dark" data-g-pl>Guardar mensajes</button>') : '') +
      sec('Equipo', 'Horario y especialidades de cada estilista.', '<div class="tabla-wrap"><table class="tabla"><thead><tr><th>Estilista</th><th>Horario</th><th>Hace</th></tr></thead><tbody>' + D.estilistas.map(e => '<tr><td>' + U.avatar(e.nombre, 'avatar-s') + ' <b>' + esc(e.nombre) + '</b><br><small class="muted">' + esc(e.cargo) + '</small></td><td class="num">' + e.desde + ':00 a ' + e.hasta + ':00</td><td>' + esc(e.cats.join(', ')) + '</td></tr>').join('') + '</tbody></table></div>') +
      sec('Historial de cambios', 'Quién cambió qué y cuándo.', '<ul class="hist">' + D.historial.slice(0, 25).map(h => '<li><time>' + U.cuando(h.t) + '</time><div><b>' + esc(h.usuario) + '</b> · ' + esc(h.accion) + (h.detalle ? '<small>' + esc(h.detalle) + '</small>' : '') + '</div></li>').join('') + '</ul>') +
      sec('Datos del demo', 'Son ficticios y se regeneran cada día.', '<button class="btn btn-line" data-reset>' + icon('refresh') + 'Reiniciar datos de ejemplo</button>');

    const on = (s, fn) => { const b = el.querySelector(s); if (b) b.onclick = fn; };
    const log = (a, d) => { LG.store.log(a, d); LG.store.save(); };
    on('[data-g-emp]', () => { const c = []; el.querySelectorAll('[data-emp]').forEach(i => { if (E[i.dataset.emp] !== i.value.trim()) { c.push(i.dataset.emp); E[i.dataset.emp] = i.value.trim(); } }); if (!c.length) return U.toast('No hay cambios que guardar', 'info'); log('Cambió datos del salón', c.join(', ')); U.toast('Datos guardados'); });
    const leer = () => { const p = {}; el.querySelectorAll('[data-p]').forEach(i => { p[i.dataset.p] = Number(i.value); i.nextElementSibling.textContent = i.value; }); return p; };
    const prev = el.querySelector('[data-prev]');
    const cli = D.clientes.find(c => c.preferida === 'E1');
    const pintar = () => {
      const p = leer(), s = Object.values(p).reduce((a, b) => a + b, 0);
      el.querySelector('[data-suma]').innerHTML = 'Suma: <b class="num">' + s + '</b> de 100' + (s !== 100 ? ' · <span class="aviso">' + (s > 100 ? 'pasa de 100: los puntajes se cortan en 100' : 'menos de 100: ningún horario llegará a 100') + '</span>' : '');
      let t = U.inicioDia() + 864e5; while (!M.abierto(t + 12 * 36e5)) t += 864e5;
      const hs = M.huecos({ iso: M.diaISO(t), servicios: ['S05'], catalogo: D.servicios, estilistas: D.estilistas, citas: D.citas, horaPedida: 16 * 60, preferida: cli.preferida, pesos: p, limite: 3 });
      prev.innerHTML = hs.length ? hs.map((h, i) => '<div class="sug">' + '<span class="sug-p num">' + h.puntaje + '</span><span class="sug-t"><b>' + U.hora(h.inicio) + ' · ' + esc(U.nombreCorto(LG.store.estilista(h.estilista).nombre)) + '</b><small>' + h.factores.map(f => esc(f.etiqueta) + ' +' + f.pts).join(' · ') + '</small></span><span class="sug-bar">' + h.factores.map(f => '<i class="seg-' + f.clave + '" style="width:' + f.pts + '%"></i>').join('') + '</span></div>').join('') : '<p class="muted">Mañana no hay hueco de 90 minutos.</p>';
    };
    if (prev) { el.querySelectorAll('[data-p]').forEach(i => i.oninput = pintar); pintar(); }
    on('[data-reset-p]', () => { el.querySelectorAll('[data-p]').forEach(i => { i.value = M.PESOS_BASE[i.dataset.p]; }); pintar(); });
    on('[data-g-p]', () => { const p = leer(); const c = Object.keys(p).filter(k => p[k] !== A.pesos[k]).map(k => NOM_F[k] + ': ' + A.pesos[k] + ' → ' + p[k]); if (!c.length) return U.toast('No hay cambios que guardar', 'info'); A.pesos = p; log('Ajustó el mejor horario', c.join(' · ')); U.toast('Pesos guardados'); });
    on('[data-g-c]', () => { const c = []; el.querySelectorAll('[data-c]').forEach(i => { const v = Number(i.value); if (v >= 0 && v !== A.comisiones[i.dataset.c]) { c.push(i.dataset.c + ': ' + A.comisiones[i.dataset.c] + '% → ' + v + '%'); A.comisiones[i.dataset.c] = v; } }); if (!c.length) return U.toast('No hay cambios que guardar', 'info'); log('Cambió comisión', c.join(' · ')); U.toast('Comisiones guardadas'); });
    on('[data-g-i]', () => { el.querySelectorAll('[data-i]').forEach(i => { A.insumos[i.dataset.i] = Number(i.value) || 0; }); A.fijoDia = Number(el.querySelector('[data-fijo]').value) || 0; log('Cambió costos de referencia', 'Insumos y gastos fijos'); U.toast('Costos guardados'); });
    on('[data-g-pl]', () => { el.querySelectorAll('[data-pl]').forEach(t => { A.plantillas[t.dataset.pl] = t.value.trim(); }); log('Editó mensajes de WhatsApp', ''); U.toast('Mensajes guardados'); });
    on('[data-reset]', async () => { const r = await U.modal('Reiniciar datos de ejemplo', '<p>Se borran las citas, cobros y cambios que hiciste en este navegador y se cargan otra vez los datos de ejemplo.</p>', [['no', 'Cancelar', 'btn-line'], ['ok', 'Reiniciar', 'btn-primary']]); if (r.v !== 'ok') return; LG.store.reset(); U.toast('Datos de ejemplo reiniciados'); LG.refrescar(); });
  }

  LG.vistas.ajustes = { titulo: 'Ajustes', icono: 'settings', render };
})();
