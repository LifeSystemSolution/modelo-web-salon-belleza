/* Arranque: plan (?plan=), rol (?demo=counter|transportista|jefe), navegación por hash, tema y atajos */
(function () {
  const LG = (window.LG = window.LG || {});
  LG.vistas = LG.vistas || {};
  const esc = LG.ui.esc, icon = LG.icon;

  const ROLES = {
    recepcion: { persona: 'P1', etiqueta: 'Recepción', desc: 'Carmen arma la agenda, recibe a las clientas, cobra y confirma las citas de mañana.', ill: 'agenda', nav: ['agenda', 'cobro', 'clientes', 'recordatorios', 'caja', 'servicios'], inicio: 'agenda' },
    estilista: { persona: 'P2', etiqueta: 'Estilista', desc: 'Valeria ve su día desde el celular, anota la fórmula de color y su comisión.', ill: 'tijera', nav: ['midia', 'agenda', 'clientes'], inicio: 'midia', requiere: 'midia' },
    duena: { persona: 'P3', etiqueta: 'Dueña', desc: 'Gabriela ve la ocupación, los huecos libres, las comisiones y la ganancia.', ill: 'espejo', nav: ['tablero', 'agenda', 'comisiones', 'reportes', 'clientes', 'recordatorios', 'productos', 'servicios', 'caja', 'ajustes'], inicio: 'tablero' }
  };
  LG.ROLES = ROLES;
  LG.plan = LG.planes.planActual();

  const modDe = v => (LG.vistas[v] && LG.vistas[v].modulo) || null;
  const habilitada = v => { const m = modDe(v); return !m || LG.plan.mods.includes(m); };
  LG.tieneModulo = m => LG.plan.mods.includes(m);
  const puede = v => LG.sesion && ROLES[LG.sesion.rol].nav.includes(v);
  LG.puede = v => puede(v) && habilitada(v);

  function tema(t) {
    try { if (t) localStorage.setItem('lifeglam-tema', t); } catch (e) { /* sin almacenamiento */ }
    let v = 'light';
    try { v = localStorage.getItem('lifeglam-tema') || 'light'; } catch (e) { /* claro por defecto */ }
    document.documentElement.dataset.theme = v;
    const b = document.getElementById('btn-tema');
    if (b) { b.innerHTML = icon(v === 'dark' ? 'sun' : 'moon'); b.setAttribute('aria-label', v === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro'); }
  }

  function rolInicial() {
    const q = new URLSearchParams(location.search).get('demo');
    if (q && ROLES[q]) { try { sessionStorage.setItem('lifeglam-rol', q); } catch (e) { /* */ } return q; }
    try { return sessionStorage.getItem('lifeglam-rol'); } catch (e) { return null; }
  }
  const rolDisponible = rol => !ROLES[rol].requiere || LG.tieneModulo(ROLES[rol].requiere);

  function iniciarSesion(rol) {
    const p = LG.store.persona(ROLES[rol].persona);
    LG.sesion = { rol, personaId: p.id, nombre: p.nombre, cargo: p.cargo, agencia: p.agencia, persona: p };
    document.body.dataset.rol = rol;
  }

  function itemNav(v, tab) {
    const def = LG.vistas[v];
    if (!def) return '';
    const bloq = !habilitada(v);
    const badge = !bloq && def.badge ? def.badge() : 0;
    const txt = tab ? (def.corto || def.menu || def.titulo) : (def.menu || def.titulo);
    return '<a href="#/' + v + '" data-v="' + v + '"' + (bloq ? ' class="bloq" title="Disponible en el plan ' + esc(LG.planes.planDe(def.modulo).nombre) + '"' : '') + '>' + icon(def.icono) + '<span>' + esc(txt) + '</span>' +
      (bloq ? icon('lock', 'ic-lock') : badge ? '<em class="num">' + badge + '</em>' : '') + '</a>';
  }

  function pintarNav() {
    const r = ROLES[LG.sesion.rol];
    document.getElementById('nav').innerHTML = r.nav.map(v => itemNav(v)).join('');
    const prim = r.nav.filter(habilitada).slice(0, r.nav.length <= 3 ? 3 : 4);
    const tb = document.getElementById('tabbar');
    tb.innerHTML = prim.map(v => itemNav(v, true)).join('') + (r.nav.length > prim.length ? '<button type="button" id="tab-mas">' + icon('menu') + '<span>Más</span></button>' : '');
    const mas = document.getElementById('tab-mas');
    if (mas) mas.onclick = abrirMas;
    const u = LG.sesion;
    document.getElementById('side-user').innerHTML = LG.ui.avatar(u.nombre) + '<div><b>' + esc(LG.ui.nombreCorto(u.nombre)) + '</b><span>' + esc(u.cargo) + '</span></div>';
    document.getElementById('btn-sim').hidden = u.rol === 'transportista';
    const plan = document.getElementById('plan-pill');
    plan.innerHTML = icon('box') + '<span>Plan ' + esc(LG.plan.nombre) + '</span>';
  }

  function abrirMas() {
    const r = ROLES[LG.sesion.rol];
    const p = LG.ui.panel('<div class="panel-h"><h2>Menú</h2><button class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div><div class="panel-c mas-menu">' +
      r.nav.map(v => { const d = LG.vistas[v]; return '<a href="#/' + v + '" data-close>' + icon(d.icono) + esc(d.menu || d.titulo) + (habilitada(v) ? '' : icon('lock', 'ic-lock')) + '</a>'; }).join('') +
      '<hr><a href="#" data-cambiar data-close>' + icon('swap') + 'Cambiar de rol</a><a href="web.html">' + icon('globe') + 'Ver la web de la empresa</a><a href="index.html#planes">' + icon('box') + 'Ver los planes</a></div>');
    p.querySelector('[data-cambiar]').onclick = e => { e.preventDefault(); salir(); };
  }

  function ruta() {
    const h = location.hash.replace(/^#\/?/, '');
    const [v, qs] = h.split('?');
    return { vista: v, params: new URLSearchParams(qs || '') };
  }
  LG.ir = (v, params) => { location.hash = '#/' + v + (params ? '?' + new URLSearchParams(params) : ''); };

  /* Vista de módulo no incluido en el plan: explica qué hace y cómo probarlo */
  function renderBloqueada(el, v) {
    const def = LG.vistas[v];
    const mod = LG.planes.MODULOS[def.modulo];
    const plan = LG.planes.planDe(def.modulo);
    const claveP = Object.keys(LG.planes.PLANES).find(k => LG.planes.PLANES[k] === plan);
    const msg = encodeURIComponent('Hola, quiero cotizar el sistema LifeGlam con el módulo "' + mod.nombre + '".');
    el.innerHTML = '<div class="bloqueo">' + icon('lock') + '<h2>' + esc(mod.nombre) + ' no está en tu plan</h2><p>' + esc(mod.desc) + '</p><p class="muted">Viene desde el plan <b>' + esc(plan.nombre) + '</b>. Puedes probarlo ahora sin perder nada.</p>' +
      '<div class="fila"><a class="btn btn-primary" href="app.html?plan=' + claveP + '&demo=' + LG.sesion.rol + '#/' + v + '">Probar con plan ' + esc(plan.nombre) + '</a>' +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/' + LG.planes.WHATSAPP + '?text=' + msg + '">' + icon('whatsapp') + 'Cotizar por WhatsApp</a></div></div>';
  }

  function render() {
    if (!LG.sesion) return;
    LG.ui.cerrarPanel();
    let { vista, params } = ruta();
    const r = ROLES[LG.sesion.rol];
    if (!puede(vista)) { vista = r.nav.find(v => v === r.inicio && habilitada(v)) || r.nav.find(habilitada); history.replaceState(null, '', '#/' + vista); }
    const def = LG.vistas[vista];
    document.getElementById('titulo').textContent = def.titulo;
    document.title = def.titulo + ' · LifeGlam';
    document.querySelectorAll('#nav a, #tabbar a').forEach(a => a.classList.toggle('on', a.dataset.v === vista));
    // Nodo nuevo en cada render: así no se acumulan los eventos de la vista anterior
    const viejo = document.getElementById('vista');
    const el = viejo.cloneNode(false);
    viejo.replaceWith(el);
    el.className = 'vista v-' + vista;
    if (!habilitada(vista)) renderBloqueada(el, vista); else def.render(el, params);
    document.getElementById('main').scrollTop = 0;
    window.scrollTo(0, 0);
  }
  LG.refrescar = () => { pintarNav(); render(); };
  LG.refrescarNav = () => { pintarNav(); const { vista } = ruta(); document.querySelectorAll('#nav a, #tabbar a').forEach(a => a.classList.toggle('on', a.dataset.v === vista)); };

  function salir() {
    try { sessionStorage.removeItem('lifeglam-rol'); } catch (e) { /* */ }
    LG.sesion = null;
    history.replaceState(null, '', location.pathname);
    mostrarSelector();
  }

  function logo(claro) {
    return '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="var(--brand)"/><path d="M10 22c4-1 6.5-4 6.5-8.5V8.5M22 22c-4-1-6.5-4-6.5-8.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="16" cy="7" r="2" fill="#fff"/></svg><span class="logo-t' + (claro ? ' oscuro' : '') + '">Life<b>Glam</b></span>';
  }
  LG.logo = logo;

  function mostrarSelector() {
    document.body.classList.add('en-selector');
    const s = document.getElementById('selector');
    s.hidden = false;
    const db = LG.store.db;
    const card = rol => {
      const R = ROLES[rol];
      if (!rolDisponible(rol)) {
        const p = LG.planes.planDe(R.requiere);
        return '<div class="rol rol-bloq">' + LG.illus(R.ill, 56) + '<span><b>' + esc(R.etiqueta) + '</b><span>' + esc(R.desc) + '</span><span class="rol-nota">' + icon('lock') + 'Disponible desde el plan ' + esc(p.nombre) + '</span></span></div>';
      }
      return '<button class="rol" data-rol="' + rol + '">' + LG.illus(R.ill, 56) + '<span><b>' + esc(R.etiqueta) + '</b><span>' + esc(R.desc) + '</span></span>' + icon('arrowR') + '</button>';
    };
    s.innerHTML = '<div class="sel-box"><a class="marca" href="web.html" aria-label="Ir a la web de LifeGlam">' + logo(true) + '</a>' +
      '<h1>¿Con qué rol quieres entrar?</h1><p class="sel-sub">Sistema interno de <b>' + esc(db.empresa.razon) + '</b>, con ' + db.estilistas.length + ' estilistas, ' + db.clientes.length + ' clientas y ' + LG.ui.num(db.ventas.length) + ' atenciones en los últimos 30 días. Estás probando el <b>plan ' + esc(LG.plan.nombre) + '</b>.</p>' +
      '<div class="roles">' + Object.keys(ROLES).map(card).join('') + '</div>' +
      '<p class="sel-nota">' + icon('alert') + 'Demo con datos ficticios: SUNAT, RENIEC y los mensajes de WhatsApp son simulados.</p>' +
      '<p class="sel-links"><a href="web.html">' + icon('arrowL') + 'Volver a la web</a><a href="index.html#planes">Ver los planes</a></p></div>';
    s.querySelectorAll('[data-rol]').forEach(b => b.onclick = () => {
      try { sessionStorage.setItem('lifeglam-rol', b.dataset.rol); } catch (e) { /* */ }
      history.replaceState(null, '', location.pathname + '?demo=' + b.dataset.rol);
      entrar(b.dataset.rol);
    });
  }

  function entrar(rol) {
    if (!rolDisponible(rol)) { mostrarSelector(); return; }
    iniciarSesion(rol);
    document.getElementById('selector').hidden = true;
    document.body.classList.remove('en-selector');
    pintarNav();
    if (!location.hash) { const r = ROLES[rol]; location.hash = '#/' + (habilitada(r.inicio) ? r.inicio : r.nav.find(habilitada)); } else render();
  }

  function atajos(e) {
    if (!LG.sesion || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.key === 'Escape') { LG.ui.cerrarPanel(); return; }
    if (e.key === '/') { const s = document.querySelector('#vista [data-buscar]'); if (s) { e.preventDefault(); s.focus(); } }
    if ((e.key === 'n' || e.key === 'N') && LG.puede('agenda') && LG.sesion.rol !== 'estilista') { e.preventDefault(); LG.agenda.nueva({}); }
    if (e.key === '?') { e.preventDefault(); ayudaAtajos(); }
  }
  function ayudaAtajos() {
    LG.ui.modal('Atajos de teclado', '<dl class="atajos"><dt><kbd>/</kbd></dt><dd>Buscar en la pantalla</dd><dt><kbd>N</kbd></dt><dd>Nueva cita</dd><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Día anterior o siguiente en la agenda</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar el detalle</dd><dt><kbd>?</kbd></dt><dd>Ver esta ayuda</dd></dl><p class="muted">También puedes usar un lector de código de barras en cualquier buscador: lee el código del producto.</p>', [['ok', 'Entendido', 'btn-dark']]);
  }

  function init() {
    tema();
    LG.store.init();
    document.getElementById('side-logo').innerHTML = logo();
    document.getElementById('btn-tema').onclick = () => tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    document.getElementById('btn-salir').onclick = salir;
    document.getElementById('btn-atajos').onclick = ayudaAtajos;
    document.getElementById('btn-sim').onclick = () => {
      const c = LG.agenda.simular();
      if (!c) { LG.ui.toast('No hay huecos libres hoy para una cita de ejemplo. Prueba mañana en la agenda.', 'error'); return; }
      LG.ui.toast('Llamó ' + LG.ui.nombreCorto(LG.store.cliente(c.cliente).nombre) + ': cita a las ' + LG.ui.hora(c.inicio) + ' con ' + LG.ui.nombreCorto(LG.store.estilista(c.estilista).nombre), 'info');
      LG.ir('agenda', { cita: c.id });
    };
    window.addEventListener('hashchange', render);
    document.addEventListener('keydown', atajos);
    const rol = rolInicial();
    if (rol && ROLES[rol] && rolDisponible(rol)) entrar(rol); else mostrarSelector();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
