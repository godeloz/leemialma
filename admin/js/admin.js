/* Arranque, guardado automático, publicación y vista previa. */
(function () {
  const L = window.LMA, U = L.ui, { h, ic, bt } = U, app = document.getElementById('app');
  const E = { sec: 'paginas', pagina: 'inicio', bloque: null, pest: 'contenido', libro: null, encuesta: null, pestE: 'general', disp: 'pc', ver: false };
  let marco, panel, estado, btPub, tGuardar, guardando = null, sucio = false, publicado = '', tTabla = {}, listo = false;

  const entrar = (msj) => {
    const err = h('p', { class: 'avisos', role: 'alert' }, msj || ''), co = h('input', { id: 'co', type: 'email', autocomplete: 'username', required: true }), cl = h('input', { id: 'cl', type: 'password', autocomplete: 'current-password', required: true }), b = h('button', { class: 'bt fuerte ancho' }, 'Entrar');
    app.replaceChildren(h('main', { class: 'entrar' }, h('form', { onsubmit: async (e) => { e.preventDefault(); err.textContent = ''; b.disabled = true; try { await L.adm.entrar(co.value.trim(), cl.value); await abrir(); } catch (x) { err.textContent = x.message; } b.disabled = false; } }, h('span', { class: 'lg', html: L.logo({ marca: { nombre: 'Lee mi alma', logos: { principal: { cual: 'completo', alto: 110, altoMovil: 110 } } } }) }), h('h1', {}, 'Administrador'), h('div', { class: 'campo' }, h('label', { for: 'co' }, 'Correo'), co), h('div', { class: 'campo' }, h('label', { for: 'cl' }, 'Contraseña'), cl), err, b, h('a', { href: '../' }, 'Ir al sitio'))));
  };

  const poner = (t, mal) => { if (estado) { estado.textContent = t; estado.classList.toggle('mal', !!mal); } };
  const refrescar = () => { const hay = JSON.stringify(E.doc) !== publicado; btPub.disabled = !hay || E.choque; btPub.querySelector('span:last-child').textContent = hay ? 'Publicar cambios' : 'Todo publicado'; };
  async function guardar() {
    clearTimeout(tGuardar);
    if (guardando) { await guardando; if (!sucio) return true; }
    if (!sucio || E.choque) return !E.choque;
    sucio = false; poner('Guardando…');
    guardando = (async () => {
      try {
        const v = await L.adm.guardar(E.doc, E.version);
        if (v == null) { E.choque = true; poner('Otra persona editó al mismo tiempo', true); refrescar(); if (await U.confirmar('Alguien más guardó cambios', 'Para no borrar su trabajo, hay que cargar lo último. Lo que acabas de escribir se pierde.', 'Cargar lo último')) location.reload(); return false; }
        E.version = v; poner('Guardado'); return true;
      } catch (e) { sucio = true; poner('Sin guardar', true); U.aviso(e.message, true); return false; }
    })();
    const r = await guardando; guardando = null; return r;
  }
  const A = {
    cambio() { sucio = true; poner('Sin guardar'); clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 900); refrescar(); A.vista(); },
    vista(mover) {
      if (!listo || !marco) return;
      const enc = E.sec === 'encuestas' && E.encuestas.find((x) => x.id === E.encuesta), pb = L.biblioteca.pagina(E.doc), enB = pb && (E.sec === 'biblioteca' || E.sec === 'libros');
      const ficha = enB && E.sec === 'libros' && E.lecturas.some((x) => x.libro === E.libro && x.estado !== 'proximo') ? '/' + E.libro : '';
      marco.contentWindow.postMessage({ tipo: 'lma-vista', slug: enc ? `encuesta/${enc.id}/${E.pestE === 'datos' ? 'datos' : E.pestE === 'resultados' ? 'resultados' : 'votar'}` : enB ? pb.slug + ficha : E.pagina, bloque: E.sec === 'paginas' ? E.bloque : E.sec === 'marca' && E.pestM === 'pie' ? 'pie' : null, mover: !!mover, datos: { doc: L.copiar(E.doc), clubes: L.copiar(E.clubes.filter((c) => c.visible)), libros: L.copiar(E.libros), lecturas: E.lecturas.map((x) => Object.assign({}, x, { grupo: (E.gruposClub.find((g) => g.id === x.grupo) || {}).nombre || '' })), categorias: L.copiar(E.categorias.filter((x) => x.visible)), estantes: L.copiar(E.estantes.filter((x) => x.visible)), encuestas: L.copiar(E.encuestas.filter((x) => x.visible || x === enc)).map((x) => Object.assign(x, { opciones: x.opciones.map((o) => { const l = o.libro && E.libros.find((y) => y.id === o.libro); return l ? Object.assign({}, o, { titulo: l.titulo, autor: l.autor, sinopsis: l.sinopsis, portada: l.portada, portada_web: l.portada_web, arte: l.arte }) : o; }).filter((o) => !o.libro || o.titulo) })) } }, location.origin);
    },
    pintar() {
      const s = L.secciones[E.sec], donde = E.sec + E.bloque + E.libro + E.encuesta + E.pestE + (E.sec === 'biblioteca' ? E.pestB : '') + (E.sec === 'marca' ? E.pestM + E.paletaE : ''), y = panel.dataset.donde === donde ? panel.scrollTop : 0; U.encuestas = E.encuestas;
      panel.replaceChildren(...s.dibujar(E, A).flat(9).filter(Boolean)); panel.dataset.donde = donde; panel.scrollTop = y;
      app.firstChild.classList.toggle('solo', !!s.ancho);
      document.querySelectorAll('.lado [data-sec]').forEach((b) => (b.dataset.sec === E.sec ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    },
    ir(sec) { E.sec = sec; if (sec !== 'paginas') E.bloque = null; A.pintar(); A.vista(); },
    // Clubes, libros, lecturas y encuestas se guardan directo en su tabla
    tabla(t, fila) {
      const k = t + (fila.id || fila.libro + fila.club), c = L.copiar(fila); clearTimeout((tTabla[k] || {}).t); poner('Guardando…');
      const hacer = async () => { delete tTabla[k]; try { await L.adm.poner(t, c); poner('Guardado'); } catch (e) { poner('Sin guardar', true); U.aviso(e.message, true); } };
      // Una lectura espera a que su libro nuevo ya exista
      tTabla[k] = { hacer: async () => { if (t === 'lecturas' && tTabla['libros' + fila.libro]) { const p = tTabla['libros' + fila.libro]; clearTimeout(p.t); await p.hacer(); } await hacer(); } };
      tTabla[k].t = setTimeout(() => tTabla[k] && tTabla[k].hacer(), 700); A.vista();
    },
    async borrar(t, filtro) { const k = t + (filtro.id || filtro.libro + filtro.club); if (tTabla[k]) { clearTimeout(tTabla[k].t); delete tTabla[k]; } try { await L.adm.quitar(t, filtro); poner('Guardado'); A.vista(); return true; } catch (e) { U.aviso(e.message, true); return false; } }
  };

  async function publicar() {
    btPub.disabled = true;
    try {
      if (E.nuevo) sucio = true;
      if (!await guardar()) { refrescar(); return; }
      const foto = JSON.stringify(E.doc);
      if (!await L.adm.publicar(E.version)) throw new Error('Alguien más cambió el sitio. Recarga la página para ver lo último.');
      publicado = foto; E.nuevo = false; U.aviso('Publicado. Ya se ve en el sitio.');
    } catch (e) { U.aviso(e.message, true); }
    refrescar();
  }

  async function abrir() {
    if (!await L.adm.sesion()) return entrar();
    let admin; try { admin = await L.adm.esAdmin(); } catch (e) { return entrar(e.message); }
    if (!admin) { await L.adm.salir(); return entrar('Esa cuenta no tiene permiso de administrador. Se da con 02-hacerme-admin.sql.'); }
    const mia = await L.adm.sb.rpc('mi_cuenta');
    if (mia.data && mia.data.pendiente) { location.href = '../#/ingresar'; return; } // primero cambia la clave temporal
    let d; try { d = await L.adm.cargar(); } catch (e) { return entrar(e.message); }
    // Se guarda lo publicado completo para comparar con la misma forma del documento
    publicado = d.publicado && d.publicado !== 'null' ? JSON.stringify(L.completar(JSON.parse(d.publicado))) : ''; delete d.publicado; Object.assign(E, d);
    estado = h('span', { class: 'estado', role: 'status' }, E.nuevo ? 'Listo para empezar' : 'Guardado'); btPub = bt(h('span', {}, 'Publicar cambios'), 'subir', publicar, 'fuerte');
    panel = h('div', { class: 'panel', tabindex: -1 }); marco = h('iframe', { title: 'Vista previa del sitio', src: '../index.html?vista=1&v=' + L.VERSION });
    const disp = (v, t, i) => h('button', { type: 'button', 'aria-label': t, title: t, 'aria-pressed': String(E.disp === v), onclick: (e) => { E.disp = v; zona.dataset.disp = v; e.currentTarget.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); medir(); } }, ic(i, 20));
    const lienzo = h('div', { class: 'lienzo' }, marco), zona = h('section', { class: 'vista', 'data-disp': 'pc', 'aria-label': 'Vista previa' }, h('div', { class: 'v-cab' }, h('div', { class: 'disp' }, disp('pc', 'Computador', 'pantalla'), disp('movil', 'Celular', 'movil')), h('span', {}, 'Vista previa'), h('a', { href: '../', target: '_blank', rel: 'noopener' }, 'Abrir el sitio')), lienzo);
    // El computador se dibuja a 1280 px y se encoge para que quepa
    const medir = () => { const w = lienzo.clientWidth, a = lienzo.clientHeight; if (!w) return; if (E.disp === 'pc') { const k = Math.min(1, w / 1280); marco.style.cssText = `width:${w / k}px;height:${a / k}px;transform:scale(${k})`; } else marco.style.cssText = `width:390px;height:${a}px;max-width:100%;margin:0 auto`; };
    new ResizeObserver(medir).observe(lienzo);
    app.replaceChildren(h('div', { class: 'todo' }, h('nav', { class: 'lado', 'aria-label': 'Secciones del administrador' }, h('span', { class: 'lg', html: L.logo({ marca: { nombre: 'Lee mi alma', logos: { principal: { cual: 'completo', alto: 58, altoMovil: 36 } } } }) }), Object.entries(L.secciones).map(([k, s]) => h('button', { type: 'button', 'data-sec': k, onclick: () => A.ir(k) }, ic(s.icono, 22), h('span', {}, s.nombre))), h('button', { type: 'button', class: 'salir', onclick: async () => { await guardar(); await L.adm.salir(); location.reload(); } }, ic('salir', 22), h('span', {}, 'Salir'))),
      h('main', { class: 'medio' }, h('div', { class: 'barra-e' }, estado, h('button', { type: 'button', class: 'bt ver', onclick: () => { app.firstChild.classList.toggle('viendo'); medir(); } }, ic('ojo', 18), 'Ver'), btPub), panel), zona));
    A.pintar(); refrescar();
  }

  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !marco || e.source !== marco.contentWindow || !e.data) return;
    if (e.data.tipo === 'lma-lista') { listo = true; A.vista(); }
    if (e.data.tipo === 'lma-tocar' && e.data.id === 'menu') { E.pestM = 'encabezado'; A.ir('marca'); app.firstChild.classList.remove('viendo'); return; }
    if (e.data.tipo === 'lma-tocar') { E.sec = 'paginas'; E.bloque = e.data.id; E.pest = E.pest || 'contenido'; A.pintar(); A.vista(); app.firstChild.classList.remove('viendo'); }
  });
  window.addEventListener('beforeunload', (e) => { if ((sucio && !E.choque) || guardando || Object.keys(tTabla).length) { e.preventDefault(); e.returnValue = ''; } });
  if (!L.adm.sb) entrar('Falta la conexión con Supabase en config.js.'); else abrir();
})();
