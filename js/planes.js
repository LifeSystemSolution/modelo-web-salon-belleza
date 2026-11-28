/* Planes y módulos. Lo usan la página de planes (index.html) y el sistema (app.html).
   El plan se elige con ?plan=basico|control|completo, o ?plan=custom&mods=a,b,c para "Arma tu plan". */
(function () {
  const LG = (window.LG = window.LG || {});

  const MODULOS = {
    agenda: { nombre: 'Agenda por estilista', plan: 'basico', fijo: true, desc: 'El día de cada estilista en una pantalla. Crear, mover y confirmar citas sin cruces.' },
    cobro: { nombre: 'Cobro y boletas', plan: 'basico', fijo: true, desc: 'Cobra servicios y productos con propina, descuento, Yape, Plin o tarjeta. Emite boleta.' },
    clientes: { nombre: 'Fichas de clientas', plan: 'basico', fijo: true, desc: 'Historial de visitas, fórmula de color, alergias y su estilista de siempre.' },
    servicios: { nombre: 'Servicios y precios', plan: 'basico', desc: 'Catálogo con duración y precio de cada servicio.' },
    caja: { nombre: 'Caja diaria', plan: 'basico', desc: 'Apertura, salidas y cierre con arqueo de billetes y monedas.' },
    sugerencia: { nombre: 'Mejor horario', plan: 'control', desc: 'Al reservar, propone los mejores huecos con un puntaje de 0 a 100 y el porqué.' },
    midia: { nombre: 'Mi día (estilistas)', plan: 'control', desc: 'Cada estilista ve sus citas desde el celular, anota la fórmula y ve su comisión.' },
    comisiones: { nombre: 'Comisiones', plan: 'control', desc: 'Lo que gana cada estilista por servicio y por producto, con la fórmula a la vista.' },
    productos: { nombre: 'Productos y stock', plan: 'control', desc: 'Venta de productos con stock y aviso cuando quedan pocos.' },
    tablero: { nombre: 'Tablero de la dueña', plan: 'control', desc: 'Ocupación de hoy, huecos libres, lo cobrado y quién no vino.' },
    recordatorios: { nombre: 'Recordatorios y reactivación', plan: 'completo', desc: 'Confirma las citas de mañana y avisa a quien le toca su retoque, por WhatsApp.' },
    reservaweb: { nombre: 'Reservas desde la web', plan: 'completo', desc: 'Tus clientas reservan en tu web con horarios reales; la cita aparece en la agenda.' },
    reportes: { nombre: 'Reportes y ganancia', plan: 'completo', desc: 'Ventas, ocupación, inasistencias y ganancia estimada. Exporta a Excel.' }
  };

  const BASICO = ['agenda', 'cobro', 'clientes', 'servicios', 'caja'];
  const CONTROL = BASICO.concat(['sugerencia', 'midia', 'comisiones', 'productos', 'tablero']);
  const PLANES = {
    basico: { nombre: 'Básico', para: 'Salón que quiere dejar el cuaderno: agenda, cobro y fichas de clientas.', mods: BASICO },
    control: { nombre: 'Control', para: 'Salón con varias estilistas que necesita repartir bien la agenda y pagar comisiones claras.', mods: CONTROL },
    completo: { nombre: 'Completo', para: 'Salón que quiere llenar huecos solo: recordatorios, reactivación y reservas en la web.', mods: Object.keys(MODULOS) }
  };

  function planActual() {
    const q = new URLSearchParams(location.search);
    let clave = q.get('plan');
    let mods = q.get('mods');
    if (clave) {
      try { sessionStorage.setItem('lifeglam-plan', clave); sessionStorage.setItem('lifeglam-mods', mods || ''); } catch (e) { /* */ }
    } else {
      try { clave = sessionStorage.getItem('lifeglam-plan'); mods = sessionStorage.getItem('lifeglam-mods'); } catch (e) { clave = null; }
    }
    if (clave === 'custom') {
      const lista = String(mods || '').split(',').filter(m => MODULOS[m]);
      Object.keys(MODULOS).forEach(m => { if (MODULOS[m].fijo && !lista.includes(m)) lista.push(m); });
      return { clave: 'custom', nombre: 'A tu medida', mods: lista };
    }
    if (!PLANES[clave]) clave = 'completo';
    return Object.assign({ clave }, PLANES[clave]);
  }

  const planDe = mod => (MODULOS[mod] ? PLANES[MODULOS[mod].plan] : null);
  LG.planes = { MODULOS, PLANES, planActual, planDe, WHATSAPP: '51957111471' };
})();
