/* La página de una encuesta: #/encuesta/<id>. Pide datos si la encuesta los
   exige, recibe los votos y muestra resultados. Cada respuesta se guarda en
   este dispositivo y sale hacia la base de inmediato; si no hay conexión,
   espera y se envía después. */
(function () {
  const L = window.LMA, N = L.encuestas, esc = L.esc, $ = (s, e = document) => e.querySelector(s);
  const AUTORIZA = 'Autorizo a Lee mi alma a guardar estos datos para organizar los clubes y contar los votos.';
  const PULGAR = '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>'; // Lucide, licencia ISC
  const ico = (v, t, g = 1.9) => v === 'si' ? L.ic('corazon', t, g) : `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PULGAR}</svg>`;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const UNDO = '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 5 4.5 9l4 4M4.5 9H14a5 5 0 0 1 0 10H9"/></svg>';
  const LISTA = '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>';

  /* ---------- Lo guardado en este dispositivo ---------- */
  const llaveNueva = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const barajar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const vacio = () => ({ llave: llaveNueva(), empezo: false, orden: [], votos: {}, pasos: [], pend: {}, guiado: false });
  const K = (id) => 'lma:encuesta:' + id, memoria = {};
  const leer = (id) => {
    if (!memoria[id]) { let g = null; try { g = JSON.parse(localStorage.getItem(K(id))); } catch (e) { /* bloqueado */ } memoria[id] = g && g.llave ? Object.assign(vacio(), g) : vacio(); }
    return memoria[id];
  };
  const guardar = (id) => { try { localStorage.setItem(K(id), JSON.stringify(memoria[id])); } catch (e) { /* bloqueado: queda mientras no recargue */ } };

  let e = null, E = null, ctx = null, main = null, vista = '', avisoCierre = '', ocupada = false, tGesto = 0, guiando = null, demo = false;
  const conCuenta = () => { const y = !demo && L.cuenta.yo(); return y && !y.nueva ? y : null; };
  const pide = () => !!(e.datos || {}).activo, op = (id) => e.opciones.find((o) => o.id === id);
  const faltan = () => E.orden.filter((id) => !E.votos[id]), hechos = () => e.opciones.filter((o) => E.votos[o.id]).length;
  const cuantos = (n) => `${n} ${n === 1 ? 'libro' : 'libros'}`, nombreDe = (o) => o.titulo || o.texto || '';
  // Conserva el orden de cada persona aunque el equipo agregue o quite libros
  const ordenar = () => { const hay = e.opciones.map((o) => o.id); E.orden = [...E.orden.filter((x) => hay.includes(x)), ...barajar(hay.filter((x) => !E.orden.includes(x)))]; E.pasos = E.pasos.filter((x) => hay.includes(x)); };

  /* ---------- Conversación con la base ---------- */
  const rpc = (n, c) => L.cuenta.rpc(n, c);
  const enviando = {}; let tReintento = 0;
  async function enviar(id) {
    if (demo || enviando[id]) return; const M = leer(id); if (!Object.keys(M.pend).length) return;
    enviando[id] = true; const va = Object.assign({}, M.pend), llave = M.llave; let sigue = false;
    try {
      await rpc('encuesta_votar', { p_encuesta: id, p_llave: llave, p_votos: va });
      if (M.llave === llave) { Object.keys(va).forEach((k) => { if (M.pend[k] === va[k]) delete M.pend[k]; }); M.empezo = true; guardar(id); sigue = true; }
    } catch (x) {
      if (x.codigo === 'LM001') { M.empezo = false; guardar(id); if (e && e.id === id && !['datos', 'listo'].includes(vista)) ir('datos'); }
      else if (x.codigo === 'P0001') { avisoCierre = x.message; M.pend = {}; guardar(id); }
      else { clearTimeout(tReintento); tReintento = setTimeout(() => enviar(id), 8000); }
    }
    enviando[id] = false; if (sigue && Object.keys(M.pend).length) return enviar(id); estado();
  }
  const reintentar = () => Object.keys(memoria).forEach(enviar);
  window.addEventListener('online', reintentar); document.addEventListener('visibilitychange', () => { if (!document.hidden) reintentar(); });
  const responder = (id, v) => {
    if (e.tipo === 'una' && v) Object.keys(E.votos).forEach((k) => { if (k !== id) { delete E.votos[k]; delete E.pend[k]; } });
    if (v) E.votos[id] = v; else delete E.votos[id];
    if (!demo) { E.pend[id] = v || null; guardar(e.id); enviar(e.id); }
  };
  const estado = () => { const p = $('.eq-estado'); if (!p || !E) return; const n = Object.keys(E.pend).length; p.innerHTML = avisoCierre ? esc(avisoCierre) : n ? `Falta guardar ${n === 1 ? 'una respuesta' : n + ' respuestas'}. Revisa tu conexión y deja esta página abierta. <button type="button" class="enlace eq-otra">Intentar ahora</button>` : ''; p.hidden = !p.textContent; const b = $('.eq-otra', p); if (b) b.addEventListener('click', () => enviar(e.id)); };
  // Trae lo que ya había respondido, por si votó con su cuenta en otro lugar
  async function sincronizar() {
    if (demo || !e) return; const id = e.id, M = E, antes = JSON.stringify([M.empezo, M.votos]); let r;
    try { r = await rpc('encuesta_mia', { p_encuesta: id, p_llave: M.llave }); } catch (x) { return; }
    if (E !== M || !e || e.id !== id) return;
    if (r) {
      M.empezo = !pide() || !!r.completo; const v = Object.assign({}, r.votos); Object.entries(M.pend).forEach(([k, x]) => { if (x) v[k] = x; else delete v[k]; });
      M.votos = v; M.pasos = M.pasos.filter((k) => v[k]);
    } else if (M.empezo && !Object.keys(M.pend).length) { memoria[id] = E = Object.assign(vacio(), { guiado: M.guiado }); ordenar(); } // otra persona, o el equipo borró la prueba
    guardar(id); if (Object.keys(E.pend).length) enviar(id);
    if (JSON.stringify([E.empezo, E.votos]) !== antes && !(vista === 'datos' && !E.empezo)) dibujar();
  }

  /* ---------- Piezas ---------- */
  const url = (o) => L.imagenSegura(o.portada) || L.imagenSegura(o.portada_web), dibujada = (o) => L.portada(Object.assign({}, o, { id: o.libro || o.id, portada: '', portada_web: '' }));
  const tapa = (o, clase = '') => (url(o) ? `<img${clase ? ` class="${clase}"` : ''} src="${esc(url(o))}" alt="" data-tapa="${esc(o.id)}" draggable="false">` : clase === 'halo' ? '' : dibujada(o));
  // Si una portada no carga, sale la dibujada del sitio
  document.addEventListener('error', (x) => { const i = x.target; if (!e || !i.dataset || !i.dataset.tapa) return; const o = op(i.dataset.tapa); if (!o || i.classList.contains('halo')) { i.remove(); return; } const c = document.createElement('div'); c.innerHTML = dibujada(o); i.replaceWith(c.firstChild); }, true);
  const capa = (id, et) => { let c = document.getElementById(id); if (!c) { c = document.createElement(et); c.id = id; document.body.append(c); if (id === 'gesto') c.setAttribute('aria-hidden', 'true'); if (id === 'voz') { c.className = 'solo-voz'; c.setAttribute('aria-live', 'polite'); } if (id === 'sinopsis') { c.setAttribute('aria-labelledby', 'sn-t'); c.addEventListener('click', (x) => { if (x.target === c) c.close(); }); } } return c; };
  let gesto, sin, voz;
  // Mientras se arrastra, el ícono crece con el dedo
  const asomar = (x) => { clearTimeout(tGesto); gesto.style.animation = ''; if (Math.abs(x) < 12) { gesto.className = ''; gesto.style.cssText = ''; return; } const v = x > 0 ? 'si' : 'no', k = Math.min(1, Math.abs(x) / 130); if (gesto.className !== v) { gesto.className = v; gesto.innerHTML = ico(v, 74, 1.7); } gesto.style.opacity = k * .9; gesto.style.transform = `scale(${.4 + k * .5})`; };
  const estallar = (v) => {
    clearTimeout(tGesto); const de = gesto.className === v ? gesto.style.opacity || 0 : 0;
    gesto.className = ''; gesto.style.cssText = `--de:${de};--k:${.4 + de * .55}`; gesto.innerHTML = ico(v, 74, 1.7); if (v === 'si') gesto.firstChild.classList.add('lleno'); gesto.offsetWidth;
    gesto.className = v + (quieto.matches ? ' quieto' : ' pop'); tGesto = setTimeout(() => { gesto.className = ''; gesto.style.cssText = ''; }, quieto.matches ? 600 : 820);
  };
  const ir = (v) => { if (demo) { vista = v; dibujar(); return; } location.hash = N.href(e, v); }, cambiar = (v) => { if (demo) { vista = v; dibujar(); return; } history.replaceState(null, '', N.href(e, v)); vista = v; dibujar(); };
  const politica = () => (ctx.doc.paginas.some((p) => p.slug === 'politica-de-datos') ? ' <a class="enlace" href="#/politica-de-datos">Lee la política de datos</a>.' : '');
  const cierre = () => (e.cierra ? ` hasta el ${N.dia(e.cierra)}` : '');

  /* ---------- Antes de votar ---------- */
  const datos = () => {
    const d = e.datos || {}, yo = conCuenta(), campo = (id, t, at, nota) => `<div class="campo"><label for="eq-${id}">${t}</label><input id="eq-${id}" name="${id}" ${at}>${nota ? `<p class="nota">${nota}</p>` : ''}</div>`;
    main.innerHTML = `<div class="eq-hoja eq-angosta"><header class="eq-cab"><h1 class="t-seccion">${L.linea(e.titulo)}</h1>${e.texto ? `<p class="entrada">${L.linea(e.texto)}</p>` : ''}</header><form class="eq-f" novalidate><div class="eq-ft"><h2 class="t-tarjeta">${L.linea(d.titulo || 'Antes de votar, cuéntanos quién eres.')}</h2>${d.texto ? `<p>${L.linea(d.texto)}</p>` : ''}</div>
      ${d.nombre ? campo('nombre', 'Tu nombre y apellido', `autocomplete="name" maxlength="100" value="${esc(yo ? yo.nombre : '')}"`) : ''}${d.cedula ? campo('cedula', 'Número de cédula', 'inputmode="numeric" autocomplete="off" maxlength="14"', 'Sirve para que cada persona vote una sola vez.') : ''}${d.celular ? campo('celular', 'Tu celular', `type="tel" autocomplete="tel" maxlength="20" value="${esc(yo && yo.datos ? yo.datos.celular || '' : '')}"`) : ''}
      ${d.dia ? `<fieldset><legend>¿Qué día quieres reunirte?</legend><div class="chips">${(d.dias || []).map((x) => `<label class="chip"><input type="radio" name="dia" value="${esc(x)}">${esc(x)}</label>`).join('')}</div></fieldset>` : ''}
      <label class="autoriza"><input type="checkbox" name="autoriza"><span>${AUTORIZA}${politica()}</span></label><div class="trampa" aria-hidden="true"><label>No llenes esto<input name="web" tabindex="-1" autocomplete="off"></label></div><p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Empezar a votar</button></form></div>`;
    const f = $('form', main), err = $('.error', f), bt = $('button', f);
    f.addEventListener('submit', async (x) => {
      x.preventDefault(); err.hidden = true; const c = f.elements, falla = (m, i) => { err.textContent = m; err.hidden = false; f.querySelectorAll('[aria-invalid]').forEach((y) => y.removeAttribute('aria-invalid')); if (i) { if (i.type !== 'radio' && i.type !== 'checkbox') i.setAttribute('aria-invalid', 'true'); i.focus(); } };
      const v = { nombre: c.nombre ? c.nombre.value.trim() : '', cedula: c.cedula ? c.cedula.value.replace(/[\s.,-]/g, '') : '', celular: c.celular ? c.celular.value.trim() : '', dia: (f.querySelector('[name=dia]:checked') || {}).value || '' };
      if (c.nombre && v.nombre.length < 3) return falla('Escribe tu nombre.', c.nombre);
      if (c.cedula && !/^[1-9]\d{4,9}$/.test(v.cedula)) return falla('Revisa la cédula: escribe solo los números.', c.cedula);
      if (c.celular && v.celular.replace(/\D/g, '').length < 7) return falla('Revisa el celular: algo no está bien.', c.celular);
      if (d.dia && !v.dia) return falla('Elige el día en que quieres reunirte.', f.querySelector('[name=dia]'));
      if (!c.autoriza.checked) return falla('Marca la autorización para seguir.', c.autoriza);
      if (demo) { ir('votar'); return; }
      bt.disabled = true; bt.textContent = 'Un momento…'; const M = E;
      try { const r = await rpc('encuesta_empezar', { p_encuesta: e.id, p_llave: M.llave, p_datos: v, p_autorizacion: AUTORIZA, p_trampa: c.web.value }); M.empezo = true; M.votos = Object.assign({}, r && r.votos, M.votos); guardar(e.id); enviar(e.id); cambiar('votar'); window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
      catch (z) { falla(z.codigo === 'P0001' ? z.message : 'No pudimos guardar tus datos. Revisa tu conexión e inténtalo de nuevo.'); bt.disabled = false; bt.textContent = 'Empezar a votar'; }
    });
  };

  /* ---------- Cartas ---------- */
  const htmlCarta = (o) => `<div class="c-tapa">${tapa(o, 'halo')}${tapa(o, 'real')}</div><div class="c-txt${nombreDe(o).length > 30 ? ' larga' : ''}"><div class="c-tit"><h2>${esc(nombreDe(o))}</h2><p class="c-aut">${esc(o.autor || '')}</p></div><p class="c-sin">${L.linea(o.sinopsis || o.detalle || '')}</p>${o.sinopsis || o.detalle ? '<button type="button" class="c-mas">Leer sinopsis</button>' : ''}</div>`;
  const hacerCarta = (id, clase) => {
    const c = document.createElement('article'); c.className = 'carta ' + clase; c.dataset.id = id; c.inert = clase === 'detras'; c.innerHTML = htmlCarta(op(id));
    // Un archivo pequeño también llena el alto disponible
    const i = $('.real', c); if (i) { const ver = () => i.classList.toggle('chica', i.naturalHeight < 900); if (i.complete) ver(); else i.addEventListener('load', ver); }
    return c;
  };
  const cartas = () => {
    if (!faltan().length) { cambiar('listo'); return; }
    ocupada = false;
    main.innerHTML = `<div class="votar"><h1 class="solo-voz">${L.linea(e.titulo)}</h1><div class="v-cab"><div class="avance"><i></i></div><span class="v-n"></span><button type="button" class="bt-i con" id="deshacer" title="Deshacer">${UNDO}<span>Deshacer</span></button><a class="bt-i con" href="${N.href(e, 'lista')}" title="Ver todos en lista">${LISTA}<span>Ver todos en lista</span></a></div>
    <div class="mazo"></div><div class="botones"><button type="button" class="vt no" data-voto="no">${ico('no', 22)}No quiero</button><button type="button" class="vt si" data-voto="si">${ico('si', 22)}Quiero leerlo</button></div></div>`;
    encajar();
    const m = $('.mazo'); faltan().slice(0, 2).reverse().forEach((id, i, a) => m.append(hacerCarta(id, i === a.length - 1 ? 'arriba' : 'detras')));
    main.querySelectorAll('[data-voto]').forEach((b) => b.addEventListener('click', () => echar(b.dataset.voto)));
    $('#deshacer').addEventListener('click', deshacer);
    preparar(); contar(); if (!E.guiado) guiar();
  };
  // Ocupa justo lo que queda debajo del menú, sea cual sea su forma
  const encajar = () => { const v = $('.votar'); if (v) v.style.height = `calc(100dvh - ${Math.max(0, Math.round(v.getBoundingClientRect().top + scrollY))}px)`; };
  const contar = () => { const n = hechos(), t = e.opciones.length; $('.avance i', main).style.width = (n / t) * 100 + '%'; $('.v-n').textContent = `${n} de ${t}`; $('#deshacer').disabled = !E.pasos.length; faltan().slice(2, 4).forEach((id) => { const u = url(op(id)); if (u) new Image().src = u; }); };
  const medir = () => document.querySelectorAll('.carta').forEach((c) => { const s = $('.c-sin', c); c.classList.toggle('corta', s.scrollHeight > s.clientHeight + 4); });
  // La primera carta se mueve sola a los dos lados para enseñar el gesto
  function guiar() {
    const c = $('.carta.arriba'), g = document.createElement('p'); g.className = 'guia'; g.innerHTML = `${ico('no', 24)}<span>Desliza a la derecha si quieres leerlo, a la izquierda si no.<span class="pc"> También sirven las flechas del teclado.</span></span>${ico('si', 24)}`; $('.mazo').append(g);
    if (quieto.matches) return;
    const t0 = performance.now() + 900, dura = 3000; const paso = (t) => {
      if (!c.isConnected || !guiando) return; const p = (t - t0) / dura; if (p >= 1) { c.style.transform = ''; asomar(0); guiando = null; return; }
      if (p > 0) { const x = Math.sin(p * Math.PI * 2) * 84 * Math.min(1, Math.sin(p * Math.PI) * 1.6); c.style.transform = `translateX(${x}px) rotate(${x / 26}deg)`; asomar(x); }
      guiando = requestAnimationFrame(paso);
    }; guiando = requestAnimationFrame(paso);
  }
  const callar = () => { if (guiando) { cancelAnimationFrame(guiando); guiando = null; const c = $('.carta.arriba'); if (c) c.style.transform = ''; asomar(0); } };
  const abrirSinopsis = () => {
    const c = $('.carta.arriba'); if (!c || ocupada) return; callar(); const o = op(c.dataset.id); if (!o.sinopsis && !o.detalle) return;
    sin.innerHTML = `<button type="button" class="bt-i sn-x" aria-label="Cerrar">${L.ic('cerrar', 22)}</button><div class="sn-c">${tapa(o)}<div><h2 id="sn-t">${esc(nombreDe(o))}</h2><p>${esc(o.autor || '')}</p></div></div><div class="sn-t" tabindex="0">${L.linea(o.sinopsis || o.detalle)}</div><div class="botones"><button type="button" class="vt no">${ico('no', 22)}No quiero</button><button type="button" class="vt si">${ico('si', 22)}Quiero leerlo</button></div>`;
    $('.sn-x', sin).addEventListener('click', () => sin.close()); ['no', 'si'].forEach((v) => $('.vt.' + v, sin).addEventListener('click', () => { sin.close(); echar(v); })); sin.showModal();
  };
  function preparar() {
    const c = $('.carta.arriba'); if (!c) return; medir();
    const mas = $('.c-mas', c); if (mas) mas.addEventListener('click', abrirSinopsis);
    let id = null, x0 = 0, y0 = 0, x = 0, t0 = 0;
    c.addEventListener('pointerdown', (e) => { if (ocupada || id != null || e.button || e.target.closest('.c-mas')) return; callar(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; x = 0; t0 = performance.now(); c.classList.remove('vuelve', 'sube'); });
    c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; x = e.clientX - x0; if (Math.abs(x) < 6 && !c.classList.contains('arrastra')) return; if (!c.hasPointerCapture(id)) c.setPointerCapture(id); c.classList.add('arrastra'); c.style.transform = `translateX(${x}px) rotate(${x / 26}deg)`; asomar(x); });
    const fin = (e) => {
      if (e.pointerId !== id) return; id = null; const movio = c.classList.contains('arrastra'); c.classList.remove('arrastra'); const rapido = Math.abs(x) > 40 && Math.abs(x) / (performance.now() - t0) > .6;
      if (e.type === 'pointerup' && movio && (Math.abs(x) > Math.min(130, c.clientWidth * .28) || rapido)) { echar(x > 0 ? 'si' : 'no'); return; }
      c.classList.add('vuelve'); c.style.transform = ''; asomar(0);
      if (e.type === 'pointerup' && !movio && Math.abs(e.clientY - y0) < 8 && e.target.closest('.c-tapa')) abrirSinopsis();
    };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  }
  function echar(v) {
    const c = $('.carta.arriba'); if (!c || ocupada) return; if (guiando) { cancelAnimationFrame(guiando); guiando = null; } ocupada = true;
    const g = $('.guia'); if (g) { g.classList.add('fuera'); setTimeout(() => g.remove(), 260); }
    const id = c.dataset.id; E.pasos.push(id); E.guiado = true; responder(id, v); contar(); estallar(v);
    const lado = v === 'si' ? 1 : -1; c.classList.remove('vuelve'); c.classList.add('sale'); c.offsetWidth;
    c.style.transform = `translateX(${lado * (innerWidth * .6 + c.clientWidth * .7)}px) rotate(${lado * 16}deg)`;
    const sig = $('.carta.detras'); if (sig) { sig.inert = false; sig.classList.add('sube'); sig.classList.replace('detras', 'arriba'); } c.classList.remove('arriba');
    const ultima = !faltan().length;
    setTimeout(() => {
      if (!c.isConnected) return; c.remove(); ocupada = false;
      const q = faltan(); if (!q.length) { cambiar('listo'); window.scrollTo(0, 0); main.focus({ preventScroll: true }); return; }
      if (q[1]) $('.mazo').prepend(hacerCarta(q[1], 'detras'));
      preparar(); voz.textContent = `${nombreDe(op(q[0]))}${op(q[0]).autor ? ', de ' + op(q[0]).autor : ''}.`;
    }, ultima ? 760 : 420);
  }
  function deshacer() { if (ocupada || !E.pasos.length) return; const id = E.pasos.pop(), v = E.votos[id]; E.orden = [id, ...E.orden.filter((x) => x !== id)]; responder(id, null); cartas(); const c = $('.carta.arriba'); c.style.transform = `translateX(${v === 'si' ? 70 : -70}%) rotate(${v === 'si' ? 10 : -10}deg)`; c.offsetWidth; c.classList.add('vuelve'); c.style.transform = ''; $('#deshacer').disabled ? $('.vt.si').focus() : $('#deshacer').focus(); voz.textContent = `Otra vez: ${nombreDe(op(id))}`; }

  /* ---------- Lista y sondeos ---------- */
  const lista = () => {
    main.innerHTML = `<div class="eq-hoja"><header class="eq-cab"><a class="bt-i eq-volver" href="${N.href(e, 'votar')}">${L.ic('chevIzq', 20)}Volver a las cartas</a><h1 class="t-seccion">Todos los libros</h1><p class="entrada">Responde o cambia lo que quieras. Se guarda solo.</p></header><div class="filas">${E.orden.map((id) => { const o = op(id), v = E.votos[id]; return `<div class="fila-l"><div class="mini-p">${tapa(o)}</div><div><h2 class="t-libro">${esc(nombreDe(o))}</h2><p class="nota">${esc(o.autor || '')}</p>${o.sinopsis ? `<details><summary>Sinopsis</summary>${L.linea(o.sinopsis)}</details>` : ''}</div><div class="par" role="radiogroup" aria-label="${esc(nombreDe(o))}"><label class="n"><input type="radio" name="${esc(id)}" value="no"${v === 'no' ? ' checked' : ''}><span>${ico('no', 18)}No quiero</span></label><label><input type="radio" name="${esc(id)}" value="si"${v === 'si' ? ' checked' : ''}><span>${ico('si', 18)}Quiero</span></label></div></div>`; }).join('')}</div><div class="acciones"><a class="boton" href="${N.href(e, 'listo')}">Terminar</a></div></div>`;
    main.querySelectorAll('.par input').forEach((i) => i.addEventListener('change', () => { if (!E.votos[i.name]) E.pasos.push(i.name); responder(i.name, i.value); }));
  };
  const sondeo = () => {
    const una = e.tipo === 'una';
    main.innerHTML = `<div class="eq-hoja eq-angosta"><header class="eq-cab"><h1 class="t-seccion">${L.linea(e.titulo)}</h1>${e.texto ? `<p class="entrada">${L.linea(e.texto)}</p>` : ''}<p class="nota">${una ? 'Elige una respuesta.' : 'Puedes elegir varias.'}</p></header><form class="eq-f eq-son" novalidate><fieldset><legend class="solo-voz">${L.linea(e.titulo)}</legend>${e.opciones.map((o) => `<label class="son"><input type="${una ? 'radio' : 'checkbox'}" name="op" value="${esc(o.id)}"${E.votos[o.id] ? ' checked' : ''}>${o.libro ? `<span class="mini-p">${tapa(o)}</span>` : ''}<span class="son-t"><b>${esc(nombreDe(o))}</b>${o.autor || o.detalle ? `<small>${esc(o.autor || o.detalle)}</small>` : ''}</span><span class="son-m">${L.ic('check', 18, 2.4)}</span></label>`).join('')}</fieldset><p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Enviar mi voto</button></form></div>`;
    $('form', main).addEventListener('submit', (x) => {
      x.preventDefault(); const si = [...main.querySelectorAll('[name=op]:checked')].map((i) => i.value), er = $('.error', main); if (!si.length) { er.textContent = 'Elige por lo menos una respuesta.'; er.hidden = false; return; }
      if (!una) Object.keys(E.votos).filter((k) => !si.includes(k)).forEach((k) => responder(k, null)); si.forEach((k) => { if (!E.votos[k]) responder(k, 'si'); }); estallar('si'); ir('listo');
    });
  };

  /* ---------- Final y resultados ---------- */
  const listo = () => {
    const n = hechos(), abierta = demo || N.fase(e) === 'abierta', q = e.tipo === 'quiero'; if (!n && abierta) { cambiar('votar'); return; }
    const si = e.opciones.filter((o) => E.votos[o.id] === 'si'), f = q ? e.opciones.length - n : 0, yo = conCuenta(), reg = L.conRegistro(ctx.doc), otras = (ctx.encuestas || []).filter((o) => o.id !== e.id && N.fase(o) === 'abierta');
    const ver = e.resultados === 'equipo' ? '' : `<section class="eq-caja">${yo ? `<h2 class="t-seccion">Mira cómo va la votación</h2><a class="boton" href="${N.href(e, 'resultados')}">Ver resultados</a>` : `<h2 class="t-seccion">${q ? '¿Van ganando los tuyos?' : '¿Qué respondieron los demás?'}</h2><p class="entrada">${e.resultados === 'cierre' && abierta ? `Los resultados salen cuando cierre la votación${e.cierra ? `, el ${N.dia(e.cierra)}` : ''}. Crea tu cuenta gratis para verlos ese día.` : 'Crea tu cuenta gratis para ver cómo va la votación.'} Tu voto queda guardado en ella.</p><div class="acciones"><a class="boton" data-volver href="#/ingresar${reg ? '/crear' : ''}">${reg ? 'Crear mi cuenta' : 'Entrar'}</a>${reg ? '<a class="enlace" data-volver href="#/ingresar">Ya tengo cuenta</a>' : ''}</div>`}</section>`;
    main.innerHTML = `<div class="eq-hoja"><header class="eq-cab"><h1 class="t-portada">${!abierta ? 'La votación cerró.' : f ? 'Tus votos ya cuentan.' : 'Listo, votaste.'}</h1><p class="entrada">${!n ? `Cerró el ${N.dia(e.cierra)}.` : q ? `${si.length ? `Quieres leer ${cuantos(si.length)}.` : 'No marcaste ningún libro para leer.'}${f && abierta ? ` Te faltan ${cuantos(f)} por responder.` : ''}` : `Respondiste: ${esc(si.map(nombreDe).join(', '))}.`}${abierta ? ` Puedes cambiar ${q ? 'tus respuestas' : 'tu voto'}${cierre()}.` : ''}</p><p class="error eq-estado" role="status" hidden></p></header>
    ${q && si.length ? `<div class="tuyos" tabindex="0" role="group" aria-label="Los libros que quieres leer">${si.map((o) => `<div class="mini-p" role="img" aria-label="${esc(nombreDe(o))}">${tapa(o)}</div>`).join('')}</div>` : ''}${ver}
    <div class="acciones">${f && abierta ? `<a class="boton" href="${N.href(e, 'votar')}">Seguir votando</a>` : ''}${abierta ? `<a class="enlace" href="${N.href(e, q ? 'lista' : 'votar')}">${q ? 'Cambiar mis respuestas' : 'Cambiar mi voto'}</a>` : ''}${otras.map((o) => `<a class="enlace" href="${N.href(o)}">Vota también: ${esc(o.titulo)}</a>`).join('')}</div>${abierta && !yo ? '<p class="nota">¿Vota alguien más en este dispositivo? <button type="button" class="enlace eq-persona">Empezar con otra persona</button></p>' : ''}</div>`;
    main.querySelectorAll('[data-volver]').forEach((a) => a.addEventListener('click', () => { try { sessionStorage.setItem('lma:volver', JSON.stringify({ a: N.href(e, 'resultados'), t: Date.now() })); } catch (x) { /* bloqueado */ } }));
    const o = $('.eq-persona'); if (o) o.addEventListener('click', async () => { if (demo) return; await enviar(e.id); if (Object.keys(E.pend).length && !avisoCierre) { estado(); return; } memoria[e.id] = E = Object.assign(vacio(), { guiado: true }); ordenar(); guardar(e.id); ir(pide() ? 'datos' : 'votar'); });
    setTimeout(estado, 1500);
  };
  const resultados = async () => {
    const q = e.tipo === 'quiero', caja = (t, p, a = '') => { main.innerHTML = `<div class="eq-hoja"><header class="eq-cab"><h1 class="t-portada">${t}</h1><p class="entrada">${p}</p></header><div class="acciones">${a}</div></div>`; };
    if (!demo && !conCuenta()) { if (L.cuenta.abriendo()) { caja('Un momento…', ''); return; } cambiar('listo'); return; }
    if (demo) { // vista previa: cifras inventadas, para ver cómo queda
      const T = 48, ver = e.cifras === 'nunca' || e.cifras === 'cierre' ? e.cifras : 'si'; E.votos = Object.fromEntries(e.opciones.filter((o, i) => i % 3 === 0).map((o) => [o.id, 'si']));
      const dd = pide() && e.datos.dia ? e.datos.dias || [] : null, de = (t, k) => e.opciones.map((o, i) => e.opciones[(i * (k + 1) + k) % e.opciones.length]).filter((o, i, l) => l.indexOf(o) === i).map((o, i) => ({ id: o.id, lugar: i + 1, si: Math.max(1, Math.round(t * 0.9 * Math.pow(0.9, i))) }));
      verConteo({ cifras: ver, personas: T, minimo_dia: 5, por_dia: dd && dd.map((d, k) => ({ dia: d, personas: 12 - k, lista: de(12 - k, k) })), lista: e.opciones.map((o, i) => ({ id: o.id, lugar: i + 1, si: Math.max(1, Math.round(T * 0.88 * Math.pow(0.91, i))) })) }); return;
    }
    caja('Un momento…', 'Estamos contando.'); const M = E; let r;
    await enviar(e.id); if (E !== M || vista !== 'resultados') return;
    try { r = await rpc('encuesta_resultados', { p_encuesta: e.id, p_llave: M.llave }); } catch (x) { if (vista === 'resultados') { caja('No pudimos abrir los resultados.', x.codigo === 'P0001' ? esc(x.message) : 'Revisa tu conexión e inténtalo de nuevo.', '<button type="button" class="boton eq-rec">Intentar de nuevo</button>'); $('.eq-rec').addEventListener('click', resultados); } return; }
    if (E !== M || vista !== 'resultados') return;
    if (r.estado === 'vota') return caja('Primero, tu voto.', 'Vota y te mostramos cómo va la votación.', `<a class="boton" href="${N.href(e, pide() && !E.empezo ? 'datos' : 'votar')}">Votar</a>`);
    if (r.estado === 'cierre') return caja('Todavía no.', `Los resultados salen cuando cierre la votación${e.cierra ? `, el ${N.dia(e.cierra)}` : ''}.`, `<a class="boton" href="${N.href(e, 'listo')}">Ver mis respuestas</a>`);
    if (r.estado !== 'ok') return caja('Estos resultados los anuncia el equipo.', 'Gracias por votar.', '<a class="boton" href="#/">Ir al inicio</a>');
    verConteo(r);
  };
  // El corazón se llena por área, no por alto: a la mitad es la mitad del dibujo
  const CORAZON = 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z', NIVEL = [20, 16.6, 15.04, 13.76, 12.62, 11.54, 10.52, 9.5, 8.48, 7.38, 5.5];
  const corazon = (n, total, i) => {
    const p = Math.min(1, n / Math.max(1, total)) * 10, k = Math.min(9, Math.floor(p)), y = NIVEL[k] + (NIVEL[k + 1] - NIVEL[k]) * (p - k);
    return `<svg class="cz" viewBox="3.6 4.8 16.8 16" aria-hidden="true"><clipPath id="cz-${i}"><path d="${CORAZON}"/></clipPath><path class="cz-v" d="${CORAZON}"/><g clip-path="url(#cz-${i})"><rect class="cz-l" x="3" y="${y.toFixed(2)}" width="18" height="${(21 - y).toFixed(2)}"/></g><path class="cz-b" d="${CORAZON}"/></svg>`;
  };
  const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;
  const verConteo = (r) => {
    const q = e.tipo === 'quiero', abierta = demo || N.fase(e) === 'abierta', fila = r.lista.map((x) => Object.assign({ o: op(x.id) }, x)).filter((x) => x.o), corte = q && e.ganan < fila.length ? e.ganan : 0, hay = r.cifras === 'si';
    const mios = Object.values(E.votos).includes('si'), van = fila.slice(0, corte).filter((x) => E.votos[x.id] === 'si').length, dias = abierta && e.cierra ? Math.round((new Date(N.iso(e.cierra)) - new Date(N.iso(new Date()))) / 864e5) : -1;
    const datos = [hay && [r.personas, r.personas === 1 ? 'persona ha votado' : 'personas han votado'], corte && mios && [`${van} de ${corte}`, abierta ? 'libros que van ganando son tuyos' : 'libros ganadores son tuyos'], dias >= 0 && (dias ? [dias, dias === 1 ? 'día para que cierre' : 'días para que cierre'] : ['Hoy', 'cierra la votación'])].filter(Boolean);
    // Cuánto le falta al primero que quedó por fuera
    const ult = fila[corte - 1], sig = fila[corte], falta = hay && corte ? ult.si - sig.si : -1;
    const cerca = !abierta || falta < 0 ? '' : falta ? `A «${esc(nombreDe(sig.o))}» le ${falta === 1 ? 'falta' : 'faltan'} ${personas(falta)} para alcanzar el puesto ${corte}.` : `«${esc(nombreDe(sig.o))}» está empatado en votos con el puesto ${corte}.`;
    const nota = r.cifras === 'pocas' && abierta ? `Cuando hayan votado ${r.minimo} personas vas a ver cuántas quieren cada libro.` : r.cifras === 'cierre' ? 'Cuántas personas quieren cada libro se sabrá al cierre.' : '';
    // Libros por día: el mismo orden, contando solo a quienes eligieron ese día
    const D = r.por_dia, nombres = D ? [...new Set([...(e.datos.dias || []), ...D.map((x) => x.dia)])] : [];
    const chip = (d, t, si) => `<button type="button" class="chip" data-dia="${esc(d)}" aria-pressed="${d === ''}"${si ? '' : ' disabled'}>${esc(t)}</button>`;
    const filtro = !nombres.length ? '' : `<section class="ran-f" aria-labelledby="ran-f"><h2 id="ran-f">${q ? 'Libros' : 'Respuestas'} por día</h2><div class="chips">${chip('', 'Todos', true)}${nombres.map((d) => chip(d, d, D.some((x) => x.dia === d))).join('')}</div>${nombres.some((d) => !D.some((x) => x.dia === d)) ? `<p class="nota">Cada día se activa cuando ${r.minimo_dia} personas lo han elegido para reunirse.</p>` : ''}</section>`;
    const renglon = (x, i, bajo, total) => `<li class="${bajo ? 'bajo' : ''}${x.o.libro ? '' : ' sin-t'}"><span class="num">${x.lugar}</span>${x.o.libro ? `<div class="mini-p">${tapa(x.o)}</div>` : ''}<div class="ran-t"><h2 class="t-libro">${esc(nombreDe(x.o))}</h2><p class="nota">${esc(x.o.autor || x.o.detalle || '')}</p>${hay ? `<p class="ran-n"><b>${personas(x.si)}</b> de ${total}</p>` : ''}${E.votos[x.id] === 'si' ? `<span class="mio">${L.ic('corazon', 18)}${q ? 'Tú también lo quieres' : 'Tu voto'}</span>` : ''}</div>${hay ? corazon(x.si, total, i) : ''}</li>`;
    const ranking = (dia) => {
      const g = dia && D.find((x) => x.dia === dia), l = g ? g.lista.map((x) => Object.assign({ o: op(x.id) }, x)).filter((x) => x.o) : fila;
      const raya = !g ? `${abierta ? 'Hasta aquí entran. Estos todavía pueden subir.' : 'Hasta aquí entraron.'}${cerca ? ` <span>${cerca}</span>` : ''}` : `Hasta aquí, los ${corte} favoritos de este grupo.`;
      return `${g ? `<p class="ran-d" role="status">${q ? 'Los libros más votados' : 'Las respuestas más votadas'} por ${hay ? `las ${g.personas} personas` : 'las personas'} que eligieron «${esc(dia)}».${corte ? ` Los ganadores salen de la lista general, en «Todos».` : ''}</p>` : ''}<ol class="ran${hay ? ' con-cz' : ''}">${l.map((x, i) => `${corte && i === corte ? `<li class="corte" role="presentation">${raya}</li>` : ''}${renglon(x, i, corte && i >= corte, g ? g.personas : r.personas)}`).join('')}</ol>`;
    };
    main.innerHTML = `<div class="eq-hoja"><header class="eq-cab"><h1 class="t-portada">${abierta ? 'Así va la votación' : 'Así quedó la votación'}</h1><p class="entrada">${corte ? `${abierta ? 'Van entrando' : 'Entraron'} los ${corte} primeros.` : ''}${abierta ? ` Todo puede cambiar${cierre()}.` : ''}${demo ? ' Estas cifras son de ejemplo.' : ''}</p>${nota ? `<p class="nota">${q ? nota : nota.replace('quieren cada libro', 'eligieron cada respuesta')}</p>` : ''}</header>${datos.length ? `<ul class="eq-cifras">${datos.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul>` : ''}${filtro}<div class="ran-c">${ranking('')}</div><div class="acciones">${abierta ? `<a class="boton" href="${N.href(e, q ? 'lista' : 'votar')}">Cambiar ${q ? 'mis respuestas' : 'mi voto'}</a>` : ''}<a class="enlace" href="#/">Ir al inicio</a></div></div>`;
    llenar(hay);
    main.querySelectorAll('.ran-f .chip').forEach((b) => b.addEventListener('click', () => {
      main.querySelectorAll('.ran-f .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('.ran-c', main).innerHTML = ranking(b.dataset.dia); llenar(hay);
    }));
  };
  // Cada corazón se llena cuando aparece en la pantalla
  const llenar = (hay) => {
    if (!hay || quieto.matches || !('IntersectionObserver' in window)) return;
    const ran = $('.ran', main), ver = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('ya'); ver.unobserve(x.target); } }), { threshold: 0.3 });
    ran.classList.add('anima'); ran.querySelectorAll('li:not(.corte)').forEach((x) => ver.observe(x));
  };

  /* ---------- Decidir qué se ve ---------- */
  function dibujar() {
    callar(); if (sin && sin.open) sin.close(); if (!main || !main.isConnected) return;
    const f = demo ? 'abierta' : N.fase(e), q = e.tipo === 'quiero';
    if (f === 'antes') { main.innerHTML = `<div class="eq-hoja"><header class="eq-cab"><h1 class="t-portada">${L.linea(e.titulo)}</h1><p class="entrada">La votación abre el ${N.dia(e.abre)}.</p></header><div class="acciones"><a class="boton" href="#/">Ir al inicio</a></div></div>`; return clase(); }
    if (f === 'cerrada' && vista !== 'resultados') vista = conCuenta() || L.cuenta.abriendo() ? 'resultados' : 'listo';
    if (!['datos', 'votar', 'lista', 'listo', 'resultados'].includes(vista)) vista = hechos() && (!q || !faltan().length) ? 'listo' : 'votar';
    // Los datos van primero; quien ya los dio no los repite
    if (!demo && f === 'abierta' && vista !== 'resultados') { if (pide() && !E.empezo) vista = 'datos'; else if (vista === 'datos') vista = 'votar'; }
    if (vista === 'votar' && q && !demo && !faltan().length) vista = 'listo';
    if (demo && vista === 'votar' && q && !faltan().length) { E.votos = {}; E.pasos = []; }
    clase(); ({ datos, votar: q ? cartas : sondeo, lista: q ? lista : sondeo, listo, resultados })[vista]();
  }
  const clase = () => document.body.classList.toggle('en-voto', vista === 'votar' && !!e && e.tipo === 'quiero' && N.fase(e) !== 'antes');

  L.encuesta = {
    buscar: (lista, id) => (lista || []).find((x) => x.id === id),
    resumen: (x) => { const M = leer(x.id); return { hechos: x.opciones.filter((o) => M.votos[o.id]).length }; },
    abrir(nodo, cx, encuesta, cual) {
      const otra = !e || e.id !== encuesta.id || !main || demo !== !!cx.vista; main = nodo; ctx = cx; e = encuesta; demo = !!cx.vista; avisoCierre = otra ? '' : avisoCierre;
      gesto = capa('gesto', 'div'); sin = capa('sinopsis', 'dialog'); voz = capa('voz', 'div');
      if (demo) { if (otra) E = Object.assign(vacio(), { guiado: true }); } else E = leer(e.id);
      ordenar(); if (!demo) guardar(e.id); vista = cual || ''; dibujar(); if (otra) sincronizar();
    },
    cerrar() { if (!e) return; callar(); if (sin && sin.open) sin.close(); document.body.classList.remove('en-voto'); e = E = null; main = null; vista = ''; },
    // La sesión se reconoció después de abrir la página
    conSesion() { if (!e) return; if (['resultados', 'listo'].includes(vista)) dibujar(); sincronizar(); },
    // Votos que quedaron sin enviar en otra visita
    pendientes(l) { (l || []).forEach((x) => { leer(x.id); enviar(x.id); }); },
    volver() { let v = null; try { v = JSON.parse(sessionStorage.getItem('lma:volver')); sessionStorage.removeItem('lma:volver'); } catch (x) { /* bloqueado */ } return v && Date.now() - v.t < 72e5 && /^#\/encuesta\/[\w%-]+\/\w+$/.test(v.a) ? v.a : ''; }
  };
  window.addEventListener('resize', () => { if (e && vista === 'votar') { encajar(); medir(); } });
  document.addEventListener('keydown', (x) => { if (!e || !$('.votar') || sin.open || x.target.matches('input,textarea,select') || x.repeat || x.altKey || x.ctrlKey || x.metaKey) return; if (x.key === 'ArrowRight') { x.preventDefault(); echar('si'); } if (x.key === 'ArrowLeft') { x.preventDefault(); echar('no'); } });
  if (document.fonts) document.fonts.ready.then(medir);
})();
