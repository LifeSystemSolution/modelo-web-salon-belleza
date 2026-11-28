/* Almacenamiento en localStorage con versión de esquema.
   Si cambia SCHEMA o es otro día, se regeneran los datos de ejemplo: hoy siempre empieza en 0. */
(function () {
  const LG = (window.LG = window.LG || {});
  const KEY = 'lifeglam-datos';
  const SCHEMA = 4;

  const store = {
    db: null,
    SCHEMA,
    KEY,
    init() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
      if (!raw || raw.schema !== SCHEMA || raw.seedDay !== LG.motor.diaISO(Date.now())) {
        raw = LG.seed();
        raw.schema = SCHEMA;
        raw.seedDay = LG.motor.diaISO(Date.now());
        this.db = raw;
        this.save();
      } else {
        this.db = raw;
      }
      return this.db;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.db)); }
      catch (e) { if (LG.ui) LG.ui.toast('No se pudo guardar en este navegador. Libera espacio o prueba con otro navegador.', 'error'); }
    },
    reset() {
      try { localStorage.removeItem(KEY); } catch (e) { /* sin almacenamiento */ }
      return this.init();
    },
    nextId(tipo) {
      const c = this.db.contadores;
      c[tipo] = (c[tipo] || 0) + 1;
      return c[tipo];
    },
    log(accion, detalle) {
      const u = LG.sesion ? LG.sesion.nombre : 'Sistema';
      this.db.historial.unshift({ t: Date.now(), usuario: u, accion, detalle: detalle || '' });
      if (this.db.historial.length > 300) this.db.historial.length = 300;
    },
    persona(id) { return this.db.personas.find(p => p.id === id); },
    cliente(id) { return this.db.clientes.find(c => c.id === id); },
    servicio(id) { return this.db.servicios.find(x => x.id === id); },
    producto(id) { return this.db.productos.find(x => x.id === id); },
    estilista(id) { return this.db.estilistas.find(x => x.id === id); },
    cliente(id) { return this.db.clientes.find(x => x.id === id); },
    cita(id) { return this.db.citas.find(x => x.id === id); },
    venta(id) { return this.db.ventas.find(x => x.id === id); },
    /* Historial de una clienta: visitas anteriores + ventas registradas */
    historia(cid) {
      const c = this.cliente(cid);
      const v = this.db.ventas.filter(x => x.cliente === cid).map(x => ({ t: x.t, servicios: x.lineas.filter(l => l.tipo === 'servicio').map(l => l.id), estilista: (x.lineas.find(l => l.estilista) || {}).estilista, total: x.total, venta: x.id }));
      return (c.previas || []).concat(v).sort((a, b) => b.t - a.t);
    },
    huecos(d) { return LG.motor.huecos(Object.assign({ catalogo: this.db.servicios, estilistas: this.db.estilistas, citas: this.db.citas, pesos: this.db.ajustes.pesos }, d)); },
    reactivar(cid) {
      const fut = this.db.citas.some(x => x.cliente === cid && x.inicio >= Date.now() - 36e5 && !['cancelada', 'no_vino'].includes(x.estado));
      return fut ? null : LG.motor.reactivar(this.cliente(cid), this.historia(cid), this.db.servicios);
    },
    nombreServs(ids) { return ids.map(id => this.servicio(id).nombre).join(' + '); }
  };

  LG.store = store;
})();
