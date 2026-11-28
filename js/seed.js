/* Datos de ejemplo: 30 días de un salón de belleza ficticio y su agenda de los próximos días.
   Semilla fija: datos iguales en cada carga; fechas calculadas desde hoy.
   Nada se atendió ni cobró hoy: las citas de hoy están confirmadas y por atender. */
(function () {
  const LG = (window.LG = window.LG || {});

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // [id, nombre, categoría, minutos, precio, días para volver, ilustración]
  const SERVICIOS = [
    ['S01', 'Corte de dama', 'Corte', 45, 45, 40, 'tijera'], ['S02', 'Corte y brushing', 'Corte', 60, 65, 40, 'tijera'], ['S03', 'Corte de caballero', 'Corte', 30, 30, 28, 'tijera'], ['S04', 'Brushing', 'Corte', 40, 35, 0, 'secadora'],
    ['S05', 'Tinte de raíz', 'Color', 90, 120, 35, 'tinte'], ['S06', 'Tinte completo', 'Color', 120, 180, 45, 'tinte'], ['S07', 'Mechas o babylights', 'Color', 180, 280, 90, 'tinte'], ['S08', 'Balayage', 'Color', 210, 380, 120, 'tinte'],
    ['S09', 'Hidratación profunda', 'Tratamiento', 45, 70, 30, 'frasco'], ['S10', 'Keratina', 'Tratamiento', 150, 250, 100, 'frasco'], ['S11', 'Botox capilar', 'Tratamiento', 120, 200, 75, 'frasco'],
    ['S12', 'Peinado de evento', 'Peinado', 60, 90, 0, 'secadora'], ['S13', 'Ondas', 'Peinado', 45, 60, 0, 'secadora'],
    ['S14', 'Manicure clásica', 'Uñas', 40, 25, 14, 'esmalte'], ['S15', 'Manicure en gel', 'Uñas', 60, 55, 21, 'esmalte'], ['S16', 'Pedicure spa', 'Uñas', 60, 50, 28, 'esmalte'],
    ['S17', 'Diseño de cejas', 'Cejas', 20, 25, 21, 'pinza'], ['S18', 'Lifting de pestañas', 'Cejas', 60, 90, 45, 'pinza']
  ];
  const PRODUCTOS = [
    ['PR1', 'Shampoo profesional 300 ml', 65, 38, 14], ['PR2', 'Acondicionador profesional 300 ml', 60, 35, 11], ['PR3', 'Mascarilla reparadora 250 g', 85, 49, 9],
    ['PR4', 'Aceite de argán 50 ml', 70, 40, 3], ['PR5', 'Protector térmico 200 ml', 55, 31, 7], ['PR6', 'Esmalte en gel', 18, 8, 26]
  ];
  const NOMBRES = ['Daniela', 'Valeria', 'Andrea', 'Camila', 'Lucía', 'María Fernanda', 'Sofía', 'Fiorella', 'Ximena', 'Alessandra', 'Milagros', 'Katherine', 'Rosa', 'Patricia', 'Carmen', 'Gabriela', 'Nicole', 'Brenda', 'Melissa', 'Diana', 'Paola', 'Claudia', 'Mariana', 'Jimena'];
  const NOMBRES_H = ['Jorge', 'Luis', 'Carlos', 'Diego', 'Renzo', 'Sebastián', 'Miguel', 'Andrés'];
  const APELLIDOS = ['Quispe', 'Huamán', 'Flores', 'Rojas', 'Sánchez', 'García', 'Chávez', 'Torres', 'Ramírez', 'Mendoza', 'Vargas', 'Castillo', 'Paredes', 'Vega', 'Ríos', 'Salazar', 'Cárdenas', 'Espinoza', 'Cruz', 'Ramos', 'Gutiérrez', 'Villanueva'];
  const FORMULAS = ['7.1 + 6 % (20 vol), 35 min', '6.0 + 5.3 al 50 %, 9 % (30 vol), 40 min', 'Mechas con decolorante + 9 %, matiz 9.21', '8.13 + 6 %, 30 min', '5.0 cobertura canas + 6 %, 40 min', '4.5 + 6 %, 35 min'];

  function seed() {
    const rnd = mulberry32(20261124);
    const r = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    const peso = pares => { const tot = pares.reduce((s, p) => s + p[1], 0); let x = rnd() * tot; for (const p of pares) { if ((x -= p[1]) <= 0) return p[0]; } return pares[0][0]; };
    const M = LG.motor;
    const hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
    const CORTE = hoy0.getTime(), DIA = 864e5, MIN = 6e4;

    const servicios = SERVICIOS.map(s => ({ id: s[0], nombre: s[1], cat: s[2], dur: s[3], precio: s[4], ciclo: s[5], ill: s[6] }));
    const sv = id => servicios.find(s => s.id === id);
    const productos = PRODUCTOS.map(p => ({ id: p[0], nombre: p[1], precio: p[2], costo: p[3], stock: p[4], min: 4 }));

    const estilistas = [
      { id: 'E1', nombre: 'Valeria Torres Ríos', cargo: 'Colorista senior', cats: ['Color', 'Tratamiento', 'Corte', 'Peinado'], nivel: { Color: 1, Tratamiento: 0.9, Corte: 0.8, Peinado: 0.8 }, desde: 9, hasta: 18 },
      { id: 'E2', nombre: 'Fiorella Quispe Vega', cargo: 'Estilista', cats: ['Corte', 'Peinado', 'Tratamiento', 'Color'], nivel: { Corte: 1, Peinado: 1, Tratamiento: 0.8, Color: 0.7 }, desde: 11, hasta: 20 },
      { id: 'E3', nombre: 'Diego Salazar Poma', cargo: 'Barbero y estilista', cats: ['Corte', 'Color'], nivel: { Corte: 1, Color: 0.6 }, desde: 10, hasta: 19 },
      { id: 'E4', nombre: 'Lucía Mamani Cruz', cargo: 'Manicurista y cejas', cats: ['Uñas', 'Cejas'], nivel: { 'Uñas': 1, Cejas: 1 }, desde: 9, hasta: 18 }
    ];
    const personas = [
      { id: 'P1', nombre: 'Carmen Ríos Paredes', cargo: 'Recepción', rol: 'recepcion', demo: 'recepcion' },
      { id: 'P2', nombre: 'Valeria Torres Ríos', cargo: 'Colorista senior', rol: 'estilista', demo: 'estilista', estilista: 'E1' },
      { id: 'P3', nombre: 'Gabriela Mendoza Salas', cargo: 'Dueña', rol: 'duena', demo: 'duena' }
    ];

    // Clientes: cada una con su estilista de siempre y lo que suele hacerse
    const clientes = [];
    for (let i = 0; i < 160; i++) {
      const hombre = rnd() < 0.14;
      const est = hombre ? 'E3' : peso([['E1', 34], ['E2', 34], ['E3', 8], ['E4', 24]]);
      const tipicos = hombre ? ['S03'] : est === 'E4' ? [pick(['S14', 'S15']), pick(['S16', 'S17', 'S15'])] : est === 'E1' ? [pick(['S05', 'S06', 'S07', 'S08']), pick(['S09', 'S02', 'S11'])] : [pick(['S01', 'S02', 'S04']), pick(['S09', 'S13', 'S05', 'S10'])];
      clientes.push({
        id: 'C' + String(i + 1).padStart(3, '0'), nombre: (hombre ? pick(NOMBRES_H) : pick(NOMBRES)) + ' ' + pick(APELLIDOS) + ' ' + pick(APELLIDOS), cel: '9000' + String(r(10000, 99999)),
        preferida: est, tipicos, desde: CORTE - r(40, 700) * DIA, formula: tipicos.some(id => sv(id).cat === 'Color') ? pick(FORMULAS) : '', alergia: rnd() < 0.06 ? pick(['Sensible al amoníaco', 'Cuero cabelludo sensible', 'Alergia al látex']) : '', cumple: r(1, 12) + '-' + r(1, 28)
      });
    }
    const porEst = id => clientes.filter(c => c.preferida === id);
    // Visitas anteriores a los 30 días (sirven para saber a quién le toca volver)
    clientes.forEach(c => { c.previas = []; const n = r(1, 3); for (let k = 0; k < n; k++) c.previas.push({ t: CORTE - r(32, 160) * DIA + r(10, 18) * 36e5, servicios: [c.tipicos[k % c.tipicos.length]], estilista: c.preferida }); });

    const citas = [];
    const ventas = [];
    let nCita = 0, nVenta = 0, nB = 3210;
    const ORIGEN = [['whatsapp', 46], ['mostrador', 34], ['web', 20]];

    // Llena el día de una estilista con citas, dejando huecos para llegar a la ocupación deseada
    function llenarDia(e, iso, ocup, estado, creadoAntes) {
      let t = M.minDia(iso, e.desde);
      const fin = M.minDia(iso, e.hasta);
      while (t < fin) {
        if (rnd() > ocup) { t += peso([[30, 2], [60, 3], [90, 3], [120, 2]]) * MIN; continue; }
        const pool = porEst(e.id);
        const c = rnd() < 0.8 && pool.length ? pick(pool) : pick(clientes.filter(x => x.tipicos.every(id => e.cats.includes(sv(id).cat))));
        let servs = [c.tipicos[0]];
        if (rnd() < 0.35 && c.tipicos[1] && e.cats.includes(sv(c.tipicos[1]).cat)) servs.push(c.tipicos[1]);
        servs = servs.filter(id => e.cats.includes(sv(id).cat));
        if (!servs.length) servs = [e.cats.includes('Corte') ? 'S01' : 'S14'];
        const dur = M.duracion(servs, servicios);
        if (t + dur * MIN > fin) break;
        const cita = { id: 'A' + (++nCita), cliente: c.id, estilista: e.id, servicios: servs, inicio: t, dur, estado, origen: peso(ORIGEN), creado: creadoAntes(t) };
        citas.push(cita);
        t += dur * MIN;
      }
    }

    // 30 días pasados
    for (let dAgo = 30; dAgo >= 1; dAgo--) {
      const iso = M.diaISO(CORTE - dAgo * DIA);
      if (!M.abierto(CORTE - dAgo * DIA + 12 * 36e5)) continue;
      const sab = new Date(CORTE - dAgo * DIA).getDay() === 6;
      estilistas.forEach(e => llenarDia(e, iso, sab ? 0.87 : 0.7, 'terminada', t => t - r(1, 9) * DIA));
    }
    // Hoy: confirmadas (se confirmaron ayer) · próximos 7 días: reservadas, cada vez menos llenas
    const futuros = [[0, 0.7, 'confirmada'], [1, 0.58, 'reservada'], [2, 0.43, 'reservada'], [3, 0.33, 'reservada'], [4, 0.26, 'reservada'], [5, 0.18, 'reservada'], [6, 0.13, 'reservada'], [7, 0.09, 'reservada']];
    futuros.forEach(([d, oc, est]) => {
      const iso = M.diaISO(CORTE + d * DIA);
      if (!M.abierto(CORTE + d * DIA + 12 * 36e5)) return;
      estilistas.forEach(e => llenarDia(e, iso, oc, est, () => CORTE - r(1, 8) * DIA + r(9, 19) * 36e5));
    });
    citas.sort((a, b) => a.inicio - b.inicio);

    // Estados del pasado: algunas no vinieron o se cancelaron
    citas.filter(c => c.estado === 'terminada').forEach(c => { const x = rnd(); if (x < 0.045) c.estado = 'no_vino'; else if (x < 0.07) c.estado = 'cancelada'; });

    // Ventas de las citas terminadas
    citas.filter(c => c.estado === 'terminada').forEach(c => {
      const lineas = c.servicios.map(id => { const s = sv(id); return { tipo: 'servicio', id, nombre: s.nombre, cat: s.cat, cant: 1, precio: s.precio, total: s.precio, estilista: c.estilista }; });
      if (rnd() < 0.18) { const p = pick(productos); lineas.push({ tipo: 'producto', id: p.id, nombre: p.nombre, cant: 1, precio: p.precio, total: p.precio, costo: p.costo, estilista: c.estilista }); }
      const sub = lineas.reduce((s, l) => s + l.total, 0);
      const desc = rnd() < 0.06 ? Math.round(sub * 0.1) : 0;
      const propina = rnd() < 0.3 ? pick([5, 10, 10, 15, 20]) : 0;
      const fin = c.inicio + c.dur * MIN + r(2, 12) * MIN;
      const v = { id: 'V' + (++nVenta), serie: 'B001', num: ++nB, t: fin, cita: c.id, cliente: c.cliente, lineas, desc, propina, total: M.r2(sub - desc), medio: peso([['Yape', 38], ['Efectivo', 30], ['Tarjeta', 24], ['Plin', 8]]), por: 'P1' };
      ventas.push(v);
      c.venta = v.id;
      if (c.servicios.some(id => sv(id).cat === 'Color')) c.nota = 'Fórmula: ' + (clientes.find(x => x.id === c.cliente).formula || pick(FORMULAS));
    });

    // Reservas del próximo día de atención: algunas ya recordadas
    let tm = CORTE + DIA; while (!M.abierto(tm + 12 * 36e5)) tm += DIA;
    const manana = M.diaISO(tm);
    citas.filter(c => M.diaISO(c.inicio) === manana).forEach((c, i) => { if (i % 3 === 0) c.recordado = CORTE - DIA + 18 * 36e5; });

    // Cierres de caja
    const cajas = [];
    for (let dAgo = 30; dAgo >= 1; dAgo--) {
      const d0 = CORTE - dAgo * DIA;
      const vs = ventas.filter(v => v.t >= d0 && v.t < d0 + DIA);
      if (!vs.length) continue;
      const ef = vs.filter(v => v.medio === 'Efectivo').reduce((s, v) => s + v.total + v.propina, 0);
      const esperado = M.r2(100 + ef);
      const dif = rnd() < 0.85 ? 0 : (rnd() < 0.5 ? -1 : 1) * r(1, 10);
      cajas.push({ fecha: M.diaISO(d0), fondo: 100, abre: d0 + 8.75 * 36e5, cierra: d0 + 20.3 * 36e5, esperado, contado: M.r2(esperado + dif), por: 'P1' });
    }

    const historial = [
      { t: CORTE - 5 * DIA + 11 * 36e5, usuario: 'Gabriela Mendoza Salas', accion: 'Cambió precio', detalle: 'Balayage: S/ 350 → S/ 380' },
      { t: CORTE - 13 * DIA + 17 * 36e5, usuario: 'Gabriela Mendoza Salas', accion: 'Cambió comisión', detalle: 'Uñas: 40% → 45%' },
      { t: CORTE - 21 * DIA + 10 * 36e5, usuario: 'Carmen Ríos Paredes', accion: 'Editó plantilla', detalle: 'Recordatorio de cita' }
    ];

    return {
      empresa: { razon: 'LifeGlam Salón E.I.R.L. (ficticia)', nombre: 'LifeGlam Salón', ruc: '20999666001', direccion: 'Av. La Mar 1240, Miraflores, Lima (referencial)', horario: 'Lunes a sábado de 9:00 a. m. a 8:00 p. m.', whatsapp: '51957111471' },
      ajustes: {
        pesos: Object.assign({}, M.PESOS_BASE),
        comisiones: { Corte: 40, Color: 35, Tratamiento: 35, Peinado: 40, 'Uñas': 45, Cejas: 40, productos: 10 },
        insumos: { Corte: 3, Color: 16, Tratamiento: 18, Peinado: 4, 'Uñas': 10, Cejas: 6 },
        fijoDia: 420,
        plantillas: {
          recordatorio: 'Hola {nombre}, te esperamos mañana a las {hora} para tu {servicio} con {estilista}. ¿Nos confirmas? Responde SÍ o escríbenos si necesitas cambiar la hora.',
          reactivar: 'Hola {nombre}, ya pasaron {dias} días desde tu {servicio}. ¿Te separamos una cita esta semana? Tenemos espacio el {sugerencia}.'
        }
      },
      servicios, productos, estilistas, personas, clientes, citas, ventas, cajas, historial,
      avisos: [], cajaHoy: null, contadores: { cita: nCita, venta: nVenta, b: nB }
    };
  }

  LG.seed = seed;
})();
