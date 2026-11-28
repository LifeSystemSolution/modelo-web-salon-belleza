/* Web pública de LifeGlam Salón: precios del catálogo real y reserva con los horarios libres de la agenda */
(function () {
  const LG = (window.LG = window.LG || {});
  const U = LG.ui, esc = U.esc, M = LG.motor;
  const WA = 'https://wa.me/51957111471?text=' + encodeURIComponent('Hola, vi la web de ejemplo de LifeGlam Salón y quiero una web así para mi negocio.');

  function precios() {
    const D = LG.store.db;
    const cats = [...new Set(D.servicios.map(s => s.cat))];
    document.getElementById('precios').innerHTML = cats.map(c => '<div class="precio-g"><h3>' + esc(c) + '</h3><ul>' + D.servicios.filter(s => s.cat === c).map(s => '<li><span>' + esc(s.nombre) + '<small>' + s.dur + ' min</small></span><b>' + U.soles(s.precio, 0) + '</b></li>').join('') + '</ul></div>').join('');
  }

  function proximosDias(n) {
    const out = [];
    let t = U.inicioDia();
    while (out.length < n) { if (M.abierto(t + 12 * 36e5)) out.push(M.diaISO(t)); t += 864e5; }
    return out;
  }

  function reserva() {
    const D = LG.store.db;
    const box = document.getElementById('reserva');
    const s = { serv: null, dia: proximosDias(1)[0], hueco: null, ok: null };
    function pintar() {
      if (s.ok) {
        const c = s.ok;
        box.innerHTML = '<div class="res-ok"><h3>¡Listo, ' + esc(LG.store.cliente(c.cliente).nombre.split(' ')[0]) + '!</h3><p>Tu cita de <b>' + esc(LG.store.nombreServs(c.servicios).toLowerCase()) + '</b> quedó separada para el <b>' + U.fechaDia(c.inicio) + ' a las ' + U.hora(c.inicio) + '</b> con ' + esc(U.nombreCorto(LG.store.estilista(c.estilista).nombre)) + '. Te escribiremos por WhatsApp para confirmar.</p>' +
          '<p class="nota-demo">Demo: la reserva se guardó en este navegador. Entra a <a href="app.html?demo=recepcion#/agenda?cita=' + c.id + '">Ingresar al sistema → Recepción</a> y la verás en la agenda.</p><button type="button" class="btn btn-secondary-dark" data-otra>Hacer otra reserva</button></div>';
        box.querySelector('[data-otra]').onclick = () => { s.ok = null; s.hueco = null; pintar(); };
        return;
      }
      const dias = proximosDias(6);
      let hs = [];
      if (s.serv) hs = LG.store.huecos({ iso: s.dia, servicios: [s.serv], limite: 40 }).sort((a, b) => a.inicio - b.inicio);
      // Un horario por hora de inicio (la mejor estilista disponible a esa hora)
      const porHora = {};
      hs.forEach(h => { const k = U.hora(h.inicio); if (!porHora[k] || porHora[k].puntaje < h.puntaje) porHora[k] = h; });
      const lista = Object.values(porHora).sort((a, b) => a.inicio - b.inicio).slice(0, 12);
      box.innerHTML = '<div class="paso"><h3>1. ¿Qué te quieres hacer?</h3><div class="op-grid">' + D.servicios.map(x => '<button type="button" class="op' + (s.serv === x.id ? ' on' : '') + '" data-s="' + x.id + '" aria-pressed="' + (s.serv === x.id) + '"><b>' + esc(x.nombre) + '</b><small>' + x.dur + ' min · ' + U.soles(x.precio, 0) + '</small></button>').join('') + '</div></div>' +
        '<div class="paso' + (s.serv ? '' : ' off') + '"><h3>2. ¿Qué día?</h3><div class="op-fila">' + dias.map(d => '<button type="button" class="op op-dia' + (s.dia === d ? ' on' : '') + '" data-d="' + d + '"' + (s.serv ? '' : ' disabled') + '>' + esc(U.fechaDia(M.minDia(d, 12))) + '</button>').join('') + '</div></div>' +
        '<div class="paso' + (s.serv ? '' : ' off') + '"><h3>3. ¿A qué hora?</h3>' + (!s.serv ? '<p class="sub">Primero elige un servicio.</p>' : lista.length ? '<div class="op-fila">' + lista.map((h, i) => '<button type="button" class="op op-hora' + (s.hueco && s.hueco.inicio === h.inicio && s.hueco.estilista === h.estilista ? ' on' : '') + '" data-h="' + i + '"><b>' + U.hora(h.inicio) + '</b><small>' + esc(LG.store.estilista(h.estilista).nombre.split(' ')[0]) + '</small></button>').join('') + '</div>' : '<p class="sub">Ese día ya no hay espacio para este servicio. Prueba otro día.</p>') + '</div>' +
        '<form class="paso' + (s.hueco ? '' : ' off') + '" data-form novalidate><h3>4. Tus datos</h3><div class="campos-w"><label>Nombre y apellido<input name="n" autocomplete="name" required' + (s.hueco ? '' : ' disabled') + '></label><label>Celular<input name="cel" inputmode="tel" maxlength="9" autocomplete="tel" required' + (s.hueco ? '' : ' disabled') + '></label></div>' +
        '<p class="error" data-err role="alert"></p><button class="btn btn-gold" ' + (s.hueco ? '' : 'disabled') + '>Reservar ' + (s.hueco ? U.fechaDia(s.hueco.inicio) + ' ' + U.hora(s.hueco.inicio) : '') + '</button></form>';
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { s.serv = b.dataset.s; s.hueco = null; pintar(); });
      box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { s.dia = b.dataset.d; s.hueco = null; pintar(); });
      box.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { s.hueco = lista[b.dataset.h]; pintar(); box.querySelector('[name=n]').focus(); });
      const f = box.querySelector('[data-form]');
      f.onsubmit = e => {
        e.preventDefault();
        const n = f.n.value.trim(), cel = f.cel.value.trim(), err = box.querySelector('[data-err]');
        if (n.split(/\s+/).length < 2) { err.textContent = 'Escribe tu nombre y tu apellido.'; f.n.focus(); return; }
        if (!/^9\d{8}$/.test(cel)) { err.textContent = 'El celular debe tener 9 dígitos y empezar con 9.'; f.cel.focus(); return; }
        if (M.choca(D.citas, s.hueco.estilista, s.hueco.inicio, s.hueco.dur)) { err.textContent = 'Ese horario se acaba de ocupar. Elige otro, por favor.'; s.hueco = null; pintar(); return; }
        let c = D.clientes.find(x => x.cel === cel);
        if (!c) { c = { id: 'C' + String(D.clientes.length + 1).padStart(3, '0'), nombre: n, cel, preferida: s.hueco.estilista, tipicos: [s.serv], desde: Date.now(), formula: '', alergia: '', previas: [] }; D.clientes.push(c); }
        const cita = { id: 'A' + LG.store.nextId('cita'), cliente: c.id, estilista: s.hueco.estilista, servicios: [s.serv], inicio: s.hueco.inicio, dur: s.hueco.dur, estado: 'reservada', origen: 'web', creado: Date.now() };
        D.citas.push(cita);
        D.historial.unshift({ t: Date.now(), usuario: 'Web del salón', accion: 'Reserva en línea', detalle: c.nombre + ' · ' + LG.store.nombreServs(cita.servicios) + ' · ' + U.fechaDia(cita.inicio) + ' ' + U.hora(cita.inicio) });
        LG.store.save();
        s.ok = cita;
        pintar();
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }
    pintar();
  }

  function reveal() {
    const els = document.querySelectorAll('.reveal');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((en, o) => en.forEach(x => { if (x.isIntersecting) { x.target.classList.add('is-visible'); o.unobserve(x.target); } }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
  }

  document.addEventListener('DOMContentLoaded', () => {
    LG.store.init();
    const E = LG.store.db.empresa;
    document.getElementById('w-dir').textContent = E.direccion + ' · ' + E.horario + '.';
    document.getElementById('w-razon').textContent = E.razon + ' · RUC ' + E.ruc + ' (ficticio)';
    document.querySelectorAll('.whatsapp').forEach(b => b.addEventListener('click', () => window.open(WA, '_blank', 'noopener,noreferrer')));
    precios();
    reserva();
    reveal();
  });
})();
