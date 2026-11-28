/* Motor del rubro: horario, huecos libres, "mejor horario" (0–100), comisiones y reactivación.
   Lo usan el sistema (app.html), la web del salón (web.html) y la página de planes (index.html). */
(function () {
  const LG = (window.LG = window.LG || {});
  const MIN = 6e4, DIA = 864e5;
  const pad = n => String(n).padStart(2, '0');
  const diaISO = d => { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const r2 = n => Math.round(n * 100) / 100;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const FERIADOS = ['2026-12-08', '2026-12-09', '2026-12-25', '2027-01-01'];

  /* Horario del salón: lunes a sábado 9:00 a 20:00. Domingos y feriados cerrado. */
  const HORARIO = { abre: 9, cierra: 20, paso: 15 };
  const abierto = d => { d = new Date(d); return d.getDay() !== 0 && !FERIADOS.includes(diaISO(d)); };
  const minDia = (iso, h, m) => new Date(iso + 'T' + pad(h) + ':' + pad(m || 0) + ':00').getTime();

  /* Duración total de una lista de servicios */
  const duracion = (servs, catalogo) => servs.reduce((s, id) => s + (catalogo.find(x => x.id === id) || { dur: 0 }).dur, 0);

  /* Bloques ocupados de una estilista un día (citas que no están canceladas ni "no vino") */
  function ocupados(citas, estId, iso) {
    const a = minDia(iso, 0), b = a + DIA;
    return citas.filter(c => c.estilista === estId && c.inicio >= a && c.inicio < b && !['cancelada', 'no_vino'].includes(c.estado)).map(c => [c.inicio, c.inicio + c.dur * MIN]).sort((x, y) => x[0] - y[0]);
  }

  /* Puede atender: la estilista hace todas las categorías de los servicios */
  const puedeHacer = (est, servs, catalogo) => servs.every(id => { const s = catalogo.find(x => x.id === id); return s && est.cats.includes(s.cat); });

  /* ===== Mejor horario =====
     Cada hueco libre recibe un puntaje: cercanía a la hora pedida, especialidad de la estilista,
     encaje en la agenda (no deja tiempos muertos) y carga del día. Los pesos se editan en Ajustes. */
  const PESOS_BASE = { hora: 30, especialista: 25, encaje: 25, carga: 20 };
  const FACTORES = [
    { clave: 'hora', etiqueta: 'Hora' },
    { clave: 'especialista', etiqueta: 'Especialista' },
    { clave: 'encaje', etiqueta: 'Encaje' },
    { clave: 'carga', etiqueta: 'Carga' }
  ];

  function huecos(d) {
    // d: { iso, servicios, catalogo, estilistas, citas, horaPedida (min desde 0:00), preferida, ahora, pesos, limite }
    const P = Object.assign({}, PESOS_BASE, d.pesos || {});
    const dur = duracion(d.servicios, d.catalogo);
    if (!dur || !abierto(minDia(d.iso, 12))) return [];
    const ahora = d.ahora || Date.now();
    const out = [];
    const cats = [...new Set(d.servicios.map(id => d.catalogo.find(x => x.id === id).cat))];
    d.estilistas.filter(e => puedeHacer(e, d.servicios, d.catalogo)).forEach(e => {
      const occ = ocupados(d.citas, e.id, d.iso);
      const ini = minDia(d.iso, Math.max(HORARIO.abre, e.desde || HORARIO.abre)), fin = minDia(d.iso, Math.min(HORARIO.cierra, e.hasta || HORARIO.cierra));
      const cargaMin = occ.reduce((s, b) => s + (b[1] - b[0]) / MIN, 0);
      const jornada = (fin - ini) / MIN;
      for (let t = ini; t + dur * MIN <= fin; t += HORARIO.paso * MIN) {
        if (t < ahora + 30 * MIN) continue;
        const tf = t + dur * MIN;
        if (occ.some(b => t < b[1] && tf > b[0])) continue;
        // Huecos que quedan antes y después dentro de la jornada
        const antes = occ.filter(b => b[1] <= t).map(b => b[1]).concat([ini]).reduce((m, x) => Math.max(m, x), ini);
        const despues = occ.filter(b => b[0] >= tf).map(b => b[0]).concat([fin]).reduce((m, x) => Math.min(m, x), fin);
        const gapA = (t - antes) / MIN, gapD = (despues - tf) / MIN;
        const muerto = g => (g > 0 && g < 30 ? 1 : 0);
        const fr = [];
        // 1. Hora pedida
        const mins = new Date(t).getHours() * 60 + new Date(t).getMinutes();
        const delta = d.horaPedida == null ? 0 : Math.abs(mins - d.horaPedida);
        fr.push({ clave: 'hora', pts: Math.round(P.hora * clamp(1 - delta / 180, 0, 1)), peso: P.hora, motivo: d.horaPedida == null ? 'Sin hora pedida' : delta === 0 ? 'Justo a la hora pedida' : (delta >= 60 ? Math.floor(delta / 60) + ' h ' : '') + (delta % 60 ? (delta % 60) + ' min ' : '') + (mins > d.horaPedida ? 'después' : 'antes') + ' de lo pedido' });
        // 2. Especialista (nivel en la categoría y preferencia de la clienta)
        const nivel = Math.min(...cats.map(c => (e.nivel && e.nivel[c]) || 0.6));
        const pref = d.preferida && d.preferida === e.id;
        fr.push({ clave: 'especialista', pts: Math.round(P.especialista * clamp(pref ? 1 : nivel * 0.85, 0, 1)), peso: P.especialista, motivo: pref ? 'Es su estilista de siempre' : (nivel >= 1 ? 'Especialista senior en ' : nivel >= 0.8 ? 'Con experiencia en ' : 'Atiende ') + cats.join(' y ').toLowerCase() });
        // 3. Encaje: pegado a otra cita o al inicio/fin, sin dejar huecos muertos menores a 30 min
        const pegado = (gapA === 0 ? 1 : 0) + (gapD === 0 ? 1 : 0);
        const enc = clamp((pegado * 0.5) + (muerto(gapA) || muerto(gapD) ? -0.5 : 0.25), 0, 1);
        fr.push({ clave: 'encaje', pts: Math.round(P.encaje * enc), peso: P.encaje, motivo: muerto(gapA) || muerto(gapD) ? 'Deja ' + (muerto(gapA) ? gapA : gapD) + ' min muertos en la agenda' : pegado ? 'Va seguido de otra cita, sin tiempos muertos' : 'Hueco amplio, no corta la agenda' });
        // 4. Carga del día: reparte el trabajo
        const libre = clamp(1 - cargaMin / jornada, 0, 1);
        fr.push({ clave: 'carga', pts: Math.round(P.carga * libre), peso: P.carga, motivo: 'Tiene ' + Math.round(cargaMin / jornada * 100) + '% del día ocupado' });
        const factores = FACTORES.map(f => Object.assign({ etiqueta: f.etiqueta }, fr.find(x => x.clave === f.clave)));
        out.push({ estilista: e.id, inicio: t, fin: tf, dur, puntaje: clamp(factores.reduce((s, f) => s + f.pts, 0), 0, 100), factores });
      }
    });
    out.sort((a, b) => b.puntaje - a.puntaje || a.inicio - b.inicio);
    // No repetir la misma estilista con horas casi iguales en el top
    const top = [];
    for (const h of out) { if (top.some(x => x.estilista === h.estilista && Math.abs(x.inicio - h.inicio) < 60 * MIN)) continue; top.push(h); if (top.length >= (d.limite || 5)) break; }
    return top;
  }

  /* Choque con otra cita de la misma estilista */
  function choca(citas, estId, inicio, dur, ignorar) {
    const f = inicio + dur * MIN;
    return citas.find(c => c.id !== ignorar && c.estilista === estId && !['cancelada', 'no_vino'].includes(c.estado) && inicio < c.inicio + c.dur * MIN && f > c.inicio);
  }

  /* ===== Comisiones =====
     Comisión = Σ precio del servicio × % de su categoría + Σ productos vendidos × % de productos. */
  function comision(lineas, pct) {
    let serv = 0, prod = 0, ventaS = 0, ventaP = 0;
    lineas.forEach(l => {
      if (l.tipo === 'servicio') { ventaS += l.total; serv += l.total * (pct[l.cat] || 0) / 100; }
      else { ventaP += l.total; prod += l.total * (pct.productos || 0) / 100; }
    });
    return { ventaS: r2(ventaS), ventaP: r2(ventaP), serv: r2(serv), prod: r2(prod), total: r2(serv + prod) };
  }

  /* ===== Reactivación: a quién le toca volver =====
     Para cada servicio con ciclo (por ejemplo, tinte cada 35 días), compara los días desde la última vez. */
  function reactivar(cliente, historial, catalogo, ahora) {
    ahora = ahora || Date.now();
    const ult = {};
    historial.forEach(h => h.servicios.forEach(id => { const s = catalogo.find(x => x.id === id); if (s && s.ciclo && (!ult[id] || h.t > ult[id])) ult[id] = h.t; }));
    const lista = Object.entries(ult).map(([id, t]) => { const s = catalogo.find(x => x.id === id); const dias = Math.floor((ahora - t) / DIA); return { id, s, t, dias, atraso: dias - s.ciclo }; }).filter(x => x.atraso >= 0).sort((a, b) => b.atraso - a.atraso);
    return lista[0] || null;
  }

  LG.motor = { MIN, DIA, diaISO, r2, HORARIO, abierto, minDia, duracion, ocupados, puedeHacer, PESOS_BASE, FACTORES, huecos, choca, comision, reactivar, FERIADOS };
})();
