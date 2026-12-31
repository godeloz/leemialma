/* Mis libros: lo que cada persona guarda de cada libro, su biblioteca
   (#/mis-libros), la de otras personas (#/persona/<enlace>) y, en la ficha,
   los estados, las estrellas y las reseñas. Todo se guarda de una. */
(function () {
  const L = window.LMA, e = L.esc, K = 'lma:libro-pendiente', DOS_HORAS = 72e5;
  const ESTADOS = [['quiero', 'Quiero leer'], ['leyendo', 'Leyendo'], ['leido', 'Leído'], ['pausa', 'En pausa'], ['deje', 'Lo dejé']];
  const ANIMOS = [['conmueve', 'Conmueve'], ['incomoda', 'Incomoda'], ['abriga', 'Abriga'], ['da-rabia', 'Da rabia'], ['hace-reir', 'Hace reír'], ['deja-pensando', 'Deja pensando'], ['atrapa', 'Atrapa'], ['pide-calma', 'Pide calma']];
  const MARCAS = [['favorito', 'Favorito', 'corazon'], ['tengo', 'Lo tengo', 'libro'], ['con_club', 'Lo leí con el club', 'gente']];
  const MOTIVOS = [['ofensa', 'Ofende o maltrata a alguien'], ['final', 'Cuenta el final sin avisar'], ['publicidad', 'Es publicidad'], ['otro', 'Otro motivo']];
  const n1 = (n, uno, dos) => `${n} ${n === 1 ? uno : dos}`, coma = (n) => String(n).replace('.', ','), nomA = (k) => (ANIMOS.find((x) => x[0] === k) || [])[1] || '';
  const conCuenta = () => { const y = L.cuenta.yo(); return y && !y.nueva && !y.pendiente && !y.autorizar ? y : null; };
  const B = () => L.biblioteca;

  /* ---------- Estrellas ---------- */
  const FORMA = [0, 1, 2, 3, 4].map((i) => { let d = ''; for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 19, a = -Math.PI / 2 + (k * Math.PI) / 5; d += (k ? 'L' : 'M') + (22 + i * 44 + r * Math.cos(a)).toFixed(1) + ' ' + (23 + r * Math.sin(a)).toFixed(1); } return d + 'Z'; }).join('');
  const estrellas = (n) => `<svg class="es" viewBox="0 0 220 44" role="img" aria-label="${coma(+n)} de 5 estrellas"><path class="es-v" d="${FORMA}"/><path class="es-l" d="${FORMA}" style="clip-path:inset(0 ${100 - n * 20}% 0 0)"/></svg>`;
  const calificador = (n, k) => `<div class="es-c" data-es><svg viewBox="0 0 220 44" aria-hidden="true"><path class="es-v" d="${FORMA}"/><path class="es-l" d="${FORMA}" style="clip-path:inset(0 ${100 - (n || 0) * 20}% 0 0)"/></svg><input type="range" min="0" max="5" step="0.5" value="${n || 0}" data-k="${k}" aria-label="Tu calificación" aria-valuetext="${n ? coma(n) + ' de 5 estrellas' : 'Sin calificar'}"></div>`;
  /* Tocar la mitad izquierda de una estrella deja media; la derecha, entera.
     Con el teclado se mueve de media en media. */
  const activarEstrellas = (raiz, listo) => raiz.querySelectorAll('[data-es]').forEach((c) => {
    const r = c.querySelector('input'), l = c.querySelector('.es-l'); let bajo = false, t, ini = r.value;
    const ver = (v) => { r.value = v; l.style.clipPath = `inset(0 ${100 - v * 20}% 0 0)`; r.setAttribute('aria-valuetext', v ? coma(v) + ' de 5 estrellas' : 'Sin calificar'); };
    const de = (ev) => { const b = c.getBoundingClientRect(), x = Math.max(0, Math.min(4.999, ((ev.clientX - b.left) / b.width) * 5)), f = x % 1; return Math.floor(x) + (f < 0.42 ? 0.5 : 1); };
    c.addEventListener('pointerdown', (ev) => { ev.preventDefault(); bajo = true; ini = r.value; try { c.setPointerCapture(ev.pointerId); } catch (x) { /* sin captura */ } ver(de(ev)); r.focus({ preventScroll: true }); });
    c.addEventListener('pointermove', (ev) => { if (bajo) ver(de(ev)); });
    c.addEventListener('pointerup', () => { if (bajo) { bajo = false; listo(+r.value); } }); c.addEventListener('pointercancel', () => { bajo = false; ver(+ini); });
    r.addEventListener('input', () => { ver(+r.value); clearTimeout(t); t = setTimeout(() => listo(+r.value), 500); });
  });

  /* ---------- Los datos ---------- */
  let D = null, de = '', cargando = null, falla = '', ctxA = null; const oyentes = new Set();
  const avisarCambio = () => oyentes.forEach((f) => { try { f(); } catch (x) { console.error(x); } });
  const M = (L.mis = {
    // La base ya sabe de Mis libros
    hay: (ctx) => !!ctx.promedios,
    estrellas, conCuenta,
    libro: (id) => (D && conCuenta() && D.libros.find((x) => x.libro === id)) || null,
    listo: () => !!D && !!conCuenta(),
    alCambiar(f) { oyentes.clear(); if (!f) return; oyentes.add(f); if (!D && conCuenta()) M.cargar().then(aplicar).then(avisarCambio, () => {}); },
    async cargar(otra) {
      const y = conCuenta(); if (!y) { D = null; de = ''; return null; }
      if (D && de === y.correo && !otra) return D;
      if (!cargando) cargando = L.cuenta.rpc('mis_libros_ver', {}).then((r) => { D = r; de = y.correo; falla = ''; }).catch((x) => { falla = 'No pudimos abrir tus libros. Revisa tu conexión.'; throw x; }).finally(() => { cargando = null; });
      await cargando; return D;
    },
    /* Se ve de una y se guarda después. Si no se pudo, vuelve a como estaba. */
    async guardar(id, c, callado) {
      if (!D) await M.cargar();
      const i = D.libros.findIndex((x) => x.libro === id), antes = i < 0 ? null : D.libros[i], n = Object.assign({ libro: id, estado: null, favorito: false, tengo: false, con_club: false, nota: null, animos: [], resena: '', cuenta_final: false }, antes, c);
      if ((c.nota || c.resena) && !('estado' in c) && n.estado !== 'deje') n.estado = 'leido';
      const poner = (x) => { const j = D.libros.findIndex((y) => y.libro === id); if (j >= 0) D.libros.splice(j, 1); if (x) D.libros.splice(antes && i <= D.libros.length ? i : 0, 0, x); };
      poner(n); avisarCambio();
      cola = cola.then(async () => { try { const r = await L.cuenta.rpc('mi_libro_guardar', { p_libro: id, p_cambios: c }); return { r }; } catch (x) { return { x }; } });
      const { r, x } = await cola;
      if (x) { poner(antes); avisarCambio(); if (x.codigo === 'LM002') D = null; const m = ['P0001', 'LM002'].includes(x.codigo) ? x.message : 'No pudimos guardar el cambio. Revisa tu conexión e inténtalo de nuevo.'; if (!callado) M.aviso(m, true); throw new Error(m); }
      if (D && D.libros.includes(n)) { poner(r); avisarCambio(); } return r;
    },
    aviso(t, mal) { let a = document.getElementById('ml-aviso'); if (!a) { a = document.createElement('div'); a.id = 'ml-aviso'; a.setAttribute('role', 'status'); document.body.append(a); } a.textContent = t; a.className = 'on' + (mal ? ' mal' : ''); clearTimeout(M.tA); M.tA = setTimeout(() => { a.className = ''; }, mal ? 6000 : 2800); },
    // Quien venía a guardar un libro vuelve a él después de entrar
    volver() { const p = leerP(); return p ? p.a : ''; },
    async conSesion() { avisarCambio(); if (!conCuenta()) return; try { await M.cargar(); } catch (x) { avisarCambio(); return; } await aplicar(); avisarCambio(); },
    invitar: (que, id, c) => invitar(que, id, c)
  });
  let cola = Promise.resolve();
  const leerP = () => { try { const p = JSON.parse(sessionStorage.getItem(K)); return p && Date.now() - p.t < DOS_HORAS && /^#\/[\w%-]+(\/[\w%-]+)?$/.test(p.a) ? p : null; } catch (x) { return null; } };
  const ponerP = (p) => { try { if (p) sessionStorage.setItem(K, JSON.stringify(p)); else sessionStorage.removeItem(K); } catch (x) { /* bloqueado */ } };
  const aplicar = async () => { const p = leerP(); if (!p || !conCuenta()) return; ponerP(null); if (!p.libro || !p.c) return; try { await M.guardar(p.libro, p.c); M.aviso('Quedó guardado en tus libros.'); } catch (x) { /* ya se avisó */ } };

  /* ---------- La invitación a quien no tiene cuenta ---------- */
  const TEXTOS = { guardar: ['Guárdalo en tus libros.', 'Con una cuenta llevas la historia de lo que has leído. Al entrar vuelves aquí y el libro ya está guardado.'], calificar: ['Guarda tu calificación.', 'Para calificar necesitas una cuenta. Al entrar vuelves aquí y tus estrellas quedan puestas.'], resena: ['Publica tu reseña.', 'Para publicar necesitas una cuenta. Al entrar vuelves aquí, con lo que escribiste ya publicado.'], reportar: ['Entra para avisarnos.', 'Con tu cuenta puedes reportar una reseña. El equipo la revisa.'], persona: ['Entra para ver esta biblioteca.', 'Las bibliotecas de los lectores solo las ven quienes tienen cuenta.'], mis: ['Aquí va lo que has leído.', 'Guarda los libros que leíste, los que quieres leer y lo que pensaste de cada uno.'] };
  const botones = (ctx) => `<div class="acciones">${(ctx.doc.menu.ingresar || {}).registro ? '<a class="boton" href="#/ingresar/crear" data-ir>Crear mi cuenta gratis</a><a class="boton bi-hueco" href="#/ingresar" data-ir>Ya tengo cuenta</a>' : '<a class="boton" href="#/ingresar" data-ir>Ingresar</a>'}</div>`;
  const invitar = (que, id, c) => {
    const dl = document.getElementById('ficha'), [t, x] = TEXTOS[que], a = location.hash.split('?')[0], p = { a, libro: id || '', c: c || null, t: Date.now() };
    dl.innerHTML = `<button type="button" class="mn-bt fi-x" aria-label="Cerrar">${L.ic('cerrar', 24)}</button><div class="ml-inv"><h2 class="t-seccion" id="fi-t">${t}</h2><p>${x}</p>${botones(ctxA)}<button type="button" class="enlace" data-no>Seguir mirando</button></div>`;
    dl.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => ponerP(p))); dl.querySelectorAll('.fi-x,[data-no]').forEach((b) => b.addEventListener('click', () => dl.close()));
    if (!dl.open) dl.showModal();
  };
  const seguro = (que, id, c) => { if (L.cuenta.abriendo()) return false; if (!conCuenta()) { invitar(que, id, c); return false; } return true; };
  const hacer = (que, id, c) => { if (seguro(que, id, c)) M.guardar(id, c).catch(() => {}); };

  /* ---------- «Quiero leer» en las tarjetas de la Biblioteca ---------- */
  M.boton = (l) => { const m = M.libro(l.id), q = m && m.estado === 'quiero'; return m && m.estado && !q ? `<span class="ml-ya">${ESTADOS.find((x) => x[0] === m.estado)[1]}</span>` : `<button type="button" class="ml-q" data-quiero="${e(l.id)}" data-k="q-${e(l.id)}" aria-pressed="${!!q}" aria-label="Quiero leer ${e(l.titulo)}" title="Quiero leer"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg></button>`; };
  M.promedio = (ctx, l) => { const p = (ctx.promedios || {})[l.id]; return p ? `<p class="bi-prom" aria-label="${coma(p[0])} de 5, según ${p[1]} lectores"><svg width="15" height="15" viewBox="0 0 44 44" aria-hidden="true"><path d="${FORMA.split('Z')[0]}Z"/></svg>${coma(p[0])}</p>` : ''; };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-quiero]'); if (!b || (ctxA && ctxA.vista)) return; ev.preventDefault();
    const id = b.dataset.quiero, m = M.libro(id); hacer('guardar', id, { estado: m && m.estado === 'quiero' ? null : 'quiero' });
  });
  M.contexto = (ctx) => { ctxA = ctx; };

  /* ---------- En la ficha: mi lectura ---------- */
  const foco = (el, pintar) => { const a = document.activeElement, k = el.contains(a) && a.dataset.k; pintar(); const f = k && el.querySelector(`[data-k="${CSS.escape(k)}"]`); if (f && f !== document.activeElement) f.focus({ preventScroll: true }); };
  const animos = (m, k = 'a') => `<div class="ml-an"><p id="ml-${k}">¿Cómo se siente este libro? Elige hasta tres.</p><div class="chips" role="group" aria-labelledby="ml-${k}">${ANIMOS.map(([v, t]) => `<button type="button" class="chip" data-animo="${v}" data-k="${k}-${v}" aria-pressed="${m.animos.includes(v)}">${t}</button>`).join('')}</div></div>`;
  const otroAnimo = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : l.length < 3 ? [...l, v] : null);
  const VACIO = { estado: null, nota: null, animos: [], resena: '' };
  M.caja = (l) => {
    const m = M.libro(l.id), x = m || VACIO;
    return `<div class="chips" role="group" aria-label="Tu estado con este libro">${ESTADOS.map(([k, t]) => `<button type="button" class="ml-e" data-estado="${k}" data-k="e-${k}" aria-pressed="${x.estado === k}">${t}</button>`).join('')}</div>
      <div class="ml-n">${calificador(x.nota, 'nota')}<p class="nota">${x.nota ? `Tu calificación: ${coma(+x.nota)}${x.resena ? '' : ' <button type="button" class="enlace" data-sin-nota data-k="sin-nota">Quitarla</button>'}` : 'Califícalo. Puedes usar medias estrellas.'}</p></div>
      <div class="ml-m">${MARCAS.map(([k, t, i]) => `<button type="button" data-marca="${k}" data-k="m-${k}" aria-pressed="${!!x[k]}">${L.ic(i, 21)}${t}</button>`).join('')}</div>
      ${x.estado === 'leido' || x.estado === 'deje' ? animos(x) : ''}${m ? '<p class="ml-pie"><a class="enlace" href="#/mis-libros">Ver mis libros</a><button type="button" class="enlace" data-quitar-mio data-k="quitar">Quitarlo de mis libros</button></p>' : ''}`;
  };
  const quitarMio = async (l) => {
    const m = M.libro(l.id); if (!m) return;
    if ((m.nota || m.resena) && !await confirmar('¿Quitarlo de tus libros?', `Se borran ${m.resena ? 'tu calificación y tu reseña' : 'tu calificación'} de «${e(l.titulo)}».`, 'Quitar')) return;
    try { await L.cuenta.rpc('mi_libro_quitar', { p_libro: l.id }); D.libros = D.libros.filter((x) => x.libro !== l.id); avisarCambio(); M.aviso('Ya no está en tus libros.'); if (m.resena) comunidad(l.id); } catch (x) { M.aviso('No pudimos quitarlo. Inténtalo de nuevo.', true); }
  };
  const confirmar = (t, x, si) => new Promise((fin) => {
    const d = document.createElement('dialog'); d.className = 'ml-dl'; d.setAttribute('aria-label', t); d.innerHTML = `<h2 class="t-tarjeta">${t}</h2><p>${x}</p><div class="acciones"><button type="button" class="boton" data-si>${si}</button><button type="button" class="enlace" data-no>Cancelar</button></div>`;
    d.addEventListener('click', (ev) => { if (ev.target.closest('[data-si]')) d.close('si'); else if (ev.target.closest('[data-no]') || ev.target === d) d.close(); }); d.addEventListener('close', () => { d.remove(); fin(d.returnValue === 'si'); }); document.body.append(d); d.showModal();
  });

  /* ---------- En la ficha: lo que dice la comunidad ---------- */
  let com = null, comDe = '', borrador = {}, abiertas = new Set(), pintarCom = null;
  const comunidad = async (id) => { try { const r = await L.cuenta.rpc('libro_comunidad', { p_libro: id }); if (comDe !== id) return; com = r; } catch (x) { if (comDe !== id) return; com = com || { error: true, resenas: [], animos: [] }; } if (pintarCom) pintarCom(); };
  const fecha = (t) => new Date(t).toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'America/Bogota' });
  const parrafos = (t) => e(t).split(/\n\s*\n/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  const resena = (r) => {
    const tapada = r.final && !r.mia && !abiertas.has(r.clave), larga = r.texto.length > 480 && !abiertas.has('l' + r.clave);
    return `<li><p class="rs-q">${r.enlace ? `<a href="#/persona/${e(r.enlace)}">${e(r.firma)}</a>` : `<b>${e(r.firma)}</b>`}${estrellas(+r.nota)}<span class="nota">${fecha(r.fecha)}</span></p>${tapada ? `<button type="button" class="rs-t" data-abrir="${e(r.clave)}">Esta reseña cuenta el final. Leerla</button>` : `<div class="rs-x${larga ? ' corta' : ''}">${parrafos(r.texto)}</div>${larga ? `<button type="button" class="enlace" data-abrir="l${e(r.clave)}">Seguir leyendo</button>` : ''}`}${r.animos.length ? `<p class="nota">${r.animos.map(nomA).join(' · ')}</p>` : ''}${r.mia ? '<p class="nota">Es la tuya. La puedes cambiar aquí mismo.</p>' : `<button type="button" class="rs-r" data-reportar="${e(r.clave)}">Reportar</button>`}</li>`;
  };
  const htmlCom = () => {
    if (!com) return '<p class="nota">Abriendo las reseñas…</p>'; if (com.error) return '<p class="nota">No pudimos abrir las reseñas. Recarga la página para intentarlo de nuevo.</p>';
    return `${com.promedio ? `<p class="rs-p"><span>${coma(+com.promedio)}</span>${estrellas(+com.promedio)}<span class="nota">según ${com.lectores} lectores</span></p>` : ''}${com.animos.length ? `<p class="rs-a">Lo que más se siente: ${com.animos.slice(0, 3).map(([k, n]) => `${nomA(k).toLowerCase()} (${n})`).join(', ')}.</p>` : ''}${com.resenas.length ? `<ul class="rs">${com.resenas.map(resena).join('')}</ul>` : '<p>Todavía no hay reseñas. La tuya puede ser la primera.</p>'}`;
  };
  const htmlForm = (l) => {
    const m = M.libro(l.id) || VACIO, b = borrador[l.id] || {}, hay = !!m.resena;
    return `<form class="rs-f" novalidate><h3 class="t-tarjeta" id="rs-l">${hay ? 'Tu reseña' : '¿Qué te dejó este libro?'}</h3>${m.oculta && hay ? '<p>Tu reseña está oculta mientras el equipo la revisa, porque varias personas la reportaron.</p>' : ''}${calificador(b.nota || m.nota, 'nota-f')}<textarea name="texto" rows="5" maxlength="4000" aria-labelledby="rs-l" placeholder="Cuéntalo como se lo contarías a alguien del club.">${e(b.texto != null ? b.texto : m.resena)}</textarea><label class="rs-fin"><input type="checkbox" name="final"${(b.final != null ? b.final : m.cuenta_final) ? ' checked' : ''}>Cuenta el final</label><p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">${hay ? 'Guardar los cambios' : 'Publicar mi reseña'}</button>${hay ? '<button type="button" class="enlace" data-borrar-resena>Borrar mi reseña</button>' : ''}<p class="nota">Sale con tu nombre y la inicial de tu apellido${D && conCuenta() ? `: ${e(D.firma)}` : ''}</p></form>`;
  };
  M.secciones = () => '<section class="rs-s"><div><h2 class="t-seccion">Lo que dice la comunidad</h2><div data-com></div></div><div data-form></div></section>';
  M.activarFicha = (main, l, ctx) => {
    ctxA = ctx; if (ctx.vista) return; const caja = main.querySelector('[data-mio]'), cm = main.querySelector('[data-com]'), fm = main.querySelector('[data-form]'); if (!caja) return;
    if (comDe !== l.id) { com = null; comDe = l.id; abiertas = new Set(); }
    const recoger = () => { const f = fm.querySelector('form'); if (f) { const m = M.libro(l.id) || VACIO, t = f.elements.texto.value, r = f.querySelector('input[type=range]'); borrador[l.id] = { texto: t !== m.resena ? t : undefined, final: t !== m.resena || f.elements.final.checked !== !!m.cuenta_final ? f.elements.final.checked : undefined, nota: !m.nota && +r.value ? +r.value : undefined }; } };
    const pintar = () => { if (!caja.isConnected) return; foco(caja, () => { caja.innerHTML = M.caja(l); activarEstrellas(caja, (n) => poner(n)); }); recoger(); foco(fm, () => { const t = fm.querySelector('textarea'), s = t && document.activeElement === t && [t.selectionStart, t.selectionEnd]; fm.innerHTML = htmlForm(l); activarEstrellas(fm, (n) => (conCuenta() ? poner(n) : 0)); if (s) { const t2 = fm.querySelector('textarea'); t2.focus({ preventScroll: true }); t2.setSelectionRange(...s); } }); };
    pintarCom = () => { if (cm.isConnected) cm.innerHTML = htmlCom(); };
    const poner = (n) => { const m = M.libro(l.id); if (!n && m && m.resena) { M.aviso('Tu reseña va con calificación. Si quieres quitarla, borra primero la reseña.', true); return pintar(); } if (!conCuenta()) { hacer('calificar', l.id, { nota: n || null }); return pintar(); } M.guardar(l.id, { nota: n || null }).then(() => { const x = M.libro(l.id); if (x && x.resena) comunidad(l.id); }).catch(() => {}); };
    M.alCambiar(pintar); pintar(); pintarCom(); comunidad(l.id);
    caja.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, m = M.libro(l.id) || VACIO;
      if (d.estado) hacer('guardar', l.id, { estado: m.estado === d.estado ? null : d.estado }); else if (d.marca) hacer('guardar', l.id, { [d.marca]: !m[d.marca] });
      else if (d.animo) { const x = otroAnimo(m.animos, d.animo); if (x) hacer('guardar', l.id, { animos: x }); else M.aviso('Son máximo tres. Quita uno para cambiarlo.'); }
      else if (d.sinNota != null) poner(0); else if (d.quitarMio != null) quitarMio(l);
    });
    cm.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.abrir) { abiertas.add(b.dataset.abrir); pintarCom(); } else if (b.dataset.reportar && seguro('reportar')) reportar(b.dataset.reportar, l.id); });
    fm.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const f = ev.target, er = f.querySelector('.error'), t = f.elements.texto.value.trim(), n = +f.querySelector('input[type=range]').value, no = (x, c) => { er.textContent = x; er.hidden = false; if (c) c.focus(); }; er.hidden = true;
      if (!n) return no('Ponle estrellas antes de publicar.', f.querySelector('input[type=range]')); if (t.length < 3) return no('Escribe tu reseña.', f.elements.texto);
      const c = { nota: n, resena: t, cuenta_final: f.elements.final.checked }; if (!seguro('resena', l.id, c)) return;
      const bt = f.querySelector('[type=submit]'); bt.disabled = true; delete borrador[l.id];
      try { await M.guardar(l.id, c, true); M.aviso('Tu reseña ya está publicada.'); comunidad(l.id); } catch (x) { borrador[l.id] = { texto: t, final: c.cuenta_final, nota: n }; fm.innerHTML = htmlForm(l); activarEstrellas(fm, (k) => (conCuenta() ? poner(k) : 0)); const e2 = fm.querySelector('.error'); e2.textContent = x.message; e2.hidden = false; }
    });
    fm.addEventListener('click', async (ev) => { if (ev.target.closest('[data-borrar-resena]') && await confirmar('¿Borrar tu reseña?', 'Tus estrellas se quedan.', 'Borrar')) { fm.innerHTML = ''; delete borrador[l.id]; M.guardar(l.id, { resena: '' }).then(() => comunidad(l.id)).catch(() => {}); } });
  };
  const reportar = (clave, id) => {
    const d = document.createElement('dialog'); d.className = 'ml-dl'; d.setAttribute('aria-label', 'Reportar una reseña'); d.innerHTML = `<form><h2 class="t-tarjeta">¿Qué pasa con esta reseña?</h2><div class="ml-mo">${MOTIVOS.map(([k, t]) => `<label><input type="radio" name="m" value="${k}">${t}</label>`).join('')}</div><p class="error" role="alert" hidden></p><div class="acciones"><button type="submit" class="boton">Enviar al equipo</button><button type="button" class="enlace" data-no>Cancelar</button></div></form>`;
    d.addEventListener('click', (ev) => { if (ev.target.closest('[data-no]') || ev.target === d) d.close(); }); d.addEventListener('close', () => d.remove());
    d.querySelector('form').addEventListener('submit', async (ev) => { ev.preventDefault(); const er = d.querySelector('.error'), v = ev.target.elements.m.value; er.hidden = true; if (!v) { er.textContent = 'Elige un motivo.'; er.hidden = false; return; } try { await L.cuenta.rpc('resena_reportar', { p_clave: clave, p_motivo: v }); d.close(); M.aviso('Gracias. El equipo la va a revisar.'); comunidad(id); } catch (x) { er.textContent = x.codigo === 'P0001' ? x.message : 'No pudimos enviarlo. Inténtalo de nuevo.'; er.hidden = false; } });
    document.body.append(d); d.showModal();
  };

  /* ---------- La página: mis libros, o los de otra persona ---------- */
  let V = null, otra = null, otraDe = '';
  const limpio = () => ({ f: '', vista: 'portadas', hoja: 'libros', priv: false, cierra: '', nota: 0, animos: [], texto: '', si: new Set(), empezo: false });
  const lista = (ctx, ls) => { const c = B().catalogo(ctx); return ls.map((m) => { const l = c.find((x) => x.id === m.libro); return l ? { l, m } : null; }).filter(Boolean); };
  const F = { '': () => true, club: (m) => m.con_club, fav: (m) => m.favorito, tengo: (m) => m.tengo }; ESTADOS.forEach(([k]) => { F[k] = (m) => m.estado === k; });
  const hrefB = (ctx) => { const p = B().pagina(ctx.doc); return p ? '#/' + encodeURIComponent(p.slug) : '#/'; };
  const envolver = (d) => `<section class="bloque fondo-fondo esp-compacto ml"><div class="dentro">${d}</div></section>`;
  const vacia = (ctx) => {
    const c = B().catalogo(ctx).filter((l) => !l.leyendo), por = ctx.clubes.map((k) => c.filter((l) => l.clubes[0].id === k.id)), t = []; for (let i = 0; t.length < 12 && i < 12; i++) por.forEach((x) => { if (x[i] && t.length < 12) t.push(x[i]); });
    return `<h1 class="bi-nom">Mis libros</h1><p class="bi-frase">¿Cuáles de estos ya leíste?</p><p class="entrada">Toca los que reconozcas y así empieza tu biblioteca. Son libros que han pasado por los clubes.</p><ul class="bi-cu ml-su">${t.map((l) => `<li><button type="button" data-si="${e(l.id)}" data-k="si-${e(l.id)}" aria-pressed="${V.si.has(l.id)}" aria-label="Ya leí ${e(l.titulo)}, de ${e(l.autor)}">${L.portada(l)}<span class="ml-ok">${L.ic('check', 15, 3)}</span>Ya lo leí</button></li>`).join('')}</ul><div class="acciones ml-go"><button type="button" class="boton" data-empezar data-k="empezar">${V.si.size ? `Guardar ${n1(V.si.size, 'libro', 'libros')}` : 'No he leído ninguno'}</button><a class="enlace" href="${hrefB(ctx)}">Buscar en toda la Biblioteca</a></div>`;
  };
  const enCurso = (ctx, x) => {
    const { l, m } = x, k = l.lecturas.find((y) => y.estado === 'leyendo'), con = k ? `, con el ${(k.club.largo || k.club.nombre).toLowerCase()}` : '';
    return `<section class="ml-ya-l" aria-label="${e(l.titulo)}"><a class="bi-tapa" href="${e(B().href(ctx, l.id))}" aria-label="Ver la ficha de ${e(l.titulo)}">${L.portada(l)}</a><div>${V.cierra === l.id ? `<h2 class="t-seccion">¿Cómo te fue con este libro?</h2><div class="ml-n">${calificador(V.nota, 'c-nota')}<p class="nota">${V.nota ? coma(V.nota) + ' de 5' : 'Puedes usar medias estrellas.'}</p></div>${animos({ animos: V.animos }, 'c')}<label class="ml-re">Tu reseña, si quieres dejar una<textarea rows="3" maxlength="4000" data-k="c-texto">${e(V.texto)}</textarea></label><p class="error" role="alert" hidden></p><div class="acciones"><button type="button" class="boton" data-cerrar data-k="cerrar">Guardar en leídos</button><button type="button" class="enlace" data-todavia data-k="todavia">Todavía no</button></div>` : `<p>Estás leyendo</p><h2 class="fl-h largo">${e(l.titulo)}</h2><p>${e(l.autor)}${e(con)}</p><div class="acciones"><button type="button" class="boton" data-termine="${e(l.id)}" data-k="t-${e(l.id)}">Ya lo terminé</button><button type="button" class="enlace" data-pausa="${e(l.id)}">Ponerlo en pausa</button></div>`}</div></section>`;
  };
  const tarjeta = (ctx, { l, m }, mia) => `<li><a class="bi-tapa" href="${e(B().href(ctx, l.id))}" aria-label="Ver la ficha de ${e(l.titulo)}, de ${e(l.autor)}">${L.portada(l)}</a><div class="${mia ? 'bi-dos' : ''}"><div><p class="t-libro">${e(l.titulo)}</p>${m.nota ? estrellas(+m.nota) : ''}${mia ? `<select data-cambia="${e(l.id)}" data-k="s-${e(l.id)}" aria-label="Estado de ${e(l.titulo)}">${m.estado ? '' : '<option value="">Sin estado</option>'}${ESTADOS.map(([k, t]) => `<option value="${k}"${m.estado === k ? ' selected' : ''}>${t}</option>`).join('')}<option value="quitar">Quitarlo…</option></select>` : ''}</div>${mia ? `<button type="button" class="ml-q ml-f" data-fav="${e(l.id)}" data-k="f-${e(l.id)}" aria-pressed="${m.favorito}" aria-label="${e(l.titulo)}, favorito" title="Favorito">${L.ic('corazon', 22)}</button>` : ''}</div></li>`;
  const pagina = (ctx, mia) => {
    const T = lista(ctx, mia ? D.libros : otra.libros), n = (k) => T.filter((x) => F[k](x.m)).length, nom = mia ? '' : otra.firma.replace(/ \S\.$/, ''), leidos = n('leido'), va = n('leyendo'), q = n('quiero');
    const p = (k, antes, t, sigue) => `${antes}<span class="ml-nb"><button type="button" data-f="${k}" data-k="p-${k}" class="${V.f === k ? 'si' : ''}" aria-pressed="${V.f === k}">${t}</button>${sigue}</span>`;
    const ver = T.filter((x) => F[V.f](x.m)), rs = T.filter((x) => x.m.resena), chip = (k, t) => (n(k) || k === '' || V.f === k ? `<button type="button" class="chip" data-f="${k}" data-k="h-${k}" aria-pressed="${V.f === k}">${t} <small>${n(k)}</small></button>` : '');
    const curso = mia ? T.filter((x) => x.m.estado === 'leyendo' || x.l.id === V.cierra).slice(0, 3) : [];
    return `<header class="bi-cab"><h1 class="bi-nom">${mia ? 'Mis libros' : `La biblioteca de ${e(otra.firma)}`}</h1>${mia ? `<button type="button" class="enlace ml-pv" data-priv data-k="priv" aria-expanded="${V.priv}">${L.ic(D.abierta ? 'gente' : 'ojoNo', 19)}${D.abierta ? 'La comunidad puede verla' : 'Solo tú ves esta página'}</button>` : ''}</header>
      ${mia && V.priv ? `<div class="bi-panel ml-pp"><label><input type="checkbox" data-abierta data-k="ab"${D.abierta ? ' checked' : ''}>Que otras personas con cuenta puedan ver mis libros</label><label><input type="checkbox" data-deje data-k="de"${D.deje ? ' checked' : ''}${D.abierta ? '' : ' disabled'}>Mostrar también los que dejé</label><p class="nota">Tus reseñas se ven siempre en la ficha de cada libro, con tu nombre y la inicial de tu apellido.${D.abierta ? ` <a class="enlace" href="#/persona/${e(D.enlace)}">Mira cómo la ven los demás</a>` : ''}</p></div>` : ''}
      <p class="bi-frase">${mia ? p('leido', 'He leído ', leidos ? n1(leidos, 'libro', 'libros') : 'ningún libro', ',') + p('leyendo', ' estoy leyendo ', va || 'ninguno', '') + p('quiero', ' y quiero leer ', q || 'ninguno', '.') : p('leido', `${e(nom)} ha leído `, leidos ? n1(leidos, 'libro', 'libros') : 'ningún libro', ',') + p('leyendo', ' está leyendo ', va || 'ninguno', '') + p('quiero', ' y quiere leer ', q || 'ninguno', '.')}</p>
      ${curso.map((x) => enCurso(ctx, x)).join('')}
      <div class="ml-ho" role="group" aria-label="Qué ver"><button type="button" data-hoja="libros" data-k="ho-l" aria-pressed="${V.hoja === 'libros'}">Libros</button><button type="button" data-hoja="resenas" data-k="ho-r" aria-pressed="${V.hoja === 'resenas'}">Reseñas</button></div>
      ${V.hoja === 'libros' ? `<div class="ml-ba"><div class="chips" role="group" aria-label="Filtrar">${chip('', 'Todos')}${chip('club', 'Con el club')}${chip('fav', 'Favoritos')}${mia ? chip('tengo', 'Los tengo') : ''}${chip('pausa', 'En pausa')}${chip('deje', mia ? 'Los dejé' : 'Los dejó')}</div><div class="bi-vistas ml-vi" role="group" aria-label="Cómo ver los libros">${[['portadas', 'Portadas'], ['estante', 'Estante']].map(([k, t]) => `<button type="button" data-vista="${k}" data-k="v-${k}" aria-pressed="${V.vista === k}"><span>${t}</span></button>`).join('')}</div></div>${!ver.length ? '<p class="t-tarjeta ml-na">Aquí todavía no hay libros.</p>' : V.vista === 'estante' ? B().enEstante(ctx, ver.map((x) => x.l)) : `<ul class="bi-cu">${ver.map((x) => tarjeta(ctx, x, mia)).join('')}</ul>`}${mia ? `<p class="ml-mas"><a class="enlace" href="${hrefB(ctx)}">Agregar libros desde la Biblioteca</a></p>` : ''}`
      : rs.length ? `<ul class="ml-rs">${rs.map(({ l, m }) => `<li><a class="bi-tapa" href="${e(B().href(ctx, l.id))}" tabindex="-1" aria-hidden="true">${L.portada(l)}</a><div><p><a class="t-libro" href="${e(B().href(ctx, l.id))}">${e(l.titulo)}</a></p>${estrellas(+m.nota)}${mia && m.oculta ? '<p class="nota">Oculta mientras el equipo la revisa.</p>' : ''}${m.cuenta_final && !mia && !abiertas.has(l.id) ? `<button type="button" class="rs-t" data-abrir="${e(l.id)}">Esta reseña cuenta el final. Leerla</button>` : `<div class="rs-x">${parrafos(m.resena)}</div>`}${mia ? `<p class="ml-pie"><a class="enlace" href="${e(B().href(ctx, l.id))}">Editar</a><button type="button" class="enlace" data-borra="${e(l.id)}">Borrar</button></p>` : ''}</div></li>`).join('')}</ul>` : `<p class="t-tarjeta ml-na">${mia ? 'Todavía no has escrito reseñas.' : 'Todavía no hay reseñas.'}</p>`}`;
  };
  M.dibujar = (ctx, quien) => { ctxA = ctx; if (!V || V.quien !== quien) V = Object.assign(limpio(), { quien }); return envolver(`<div data-ml>${cuerpo(ctx, quien)}</div>`); };
  const cuerpo = (ctx, quien) => {
    const inv = (k) => `<div class="ml-inv ml-solo"><h1 class="t-seccion">${TEXTOS[k][0]}</h1><p>${TEXTOS[k][1]}</p>${botones(ctx)}${k === 'mis' ? `<p><a class="enlace" href="${hrefB(ctx)}">Mirar la Biblioteca</a></p>` : ''}</div>`, espera = '<h1 class="bi-nom">Mis libros</h1><p>Abriendo…</p>';
    if (!M.hay(ctx)) return '<h1 class="t-seccion">Muy pronto.</h1><p>Aquí vas a guardar lo que has leído.</p>';
    if (L.cuenta.abriendo()) return espera; if (!conCuenta()) return inv(quien ? 'persona' : 'mis');
    if (quien) return otraDe !== quien ? espera.replace('Mis libros', 'Biblioteca') : otra && !otra.error ? pagina(ctx, false) : `<h1 class="t-seccion">${otra ? 'No pudimos abrirla.' : 'Esta biblioteca es privada.'}</h1><p>${otra ? 'Revisa tu conexión y recarga la página.' : 'Quien la lleva no la ha abierto a la comunidad.'}</p><div class="acciones"><a class="boton" href="${hrefB(ctx)}">Ir a la Biblioteca</a></div>`;
    if (falla) return `<h1 class="bi-nom">Mis libros</h1><p>${falla}</p><button type="button" class="boton" data-otra-vez>Intentar de nuevo</button>`; if (!D) return espera;
    return D.libros.length || V.empezo ? pagina(ctx, true) : vacia(ctx);
  };
  M.activar = (main, ctx, quien) => {
    if (ctx.vista) return; const el = main.querySelector('[data-ml]');
    const pintar = () => { if (!el.isConnected) return; const tx = el.querySelector('.ml-re textarea'); if (tx) V.texto = tx.value; foco(el, () => { const s = tx && document.activeElement === tx && [tx.selectionStart, tx.selectionEnd]; el.innerHTML = cuerpo(ctx, quien); activarEstrellas(el, (n) => { V.nota = n; pintar(); }); const t2 = s && el.querySelector('.ml-re textarea'); if (t2) { t2.focus({ preventScroll: true }); t2.setSelectionRange(...s); } }); };
    M.alCambiar(pintar);
    const traer = async () => { if (!M.hay(ctx) || L.cuenta.abriendo() || !conCuenta()) return; if (quien) { if (otraDe === quien && otra && !otra.error) return; try { otra = await L.cuenta.rpc('biblioteca_de', { p_enlace: quien }); } catch (x) { otra = x.codigo === '22P02' ? null : { error: true }; } otraDe = quien; } else { try { await M.cargar(); } catch (x) { /* se dice en la página */ } } pintar(); };
    M.traer = traer; otraDe = ''; activarEstrellas(el, (n) => { V.nota = n; pintar(); }); traer();
    const de2 = (id) => B().catalogo(ctx).find((x) => x.id === id) || { id, titulo: '' };
    el.addEventListener('click', async (ev) => {
      if (ev.target.closest('[data-ir]')) { ponerP({ a: location.hash.split('?')[0], libro: '', c: null, t: Date.now() }); return; }
      const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.f != null) { V.f = V.f === d.f ? '' : d.f; V.hoja = 'libros'; pintar(); } else if (d.hoja) { V.hoja = d.hoja; pintar(); } else if (d.vista) { V.vista = d.vista; pintar(); } else if (d.priv != null) { V.priv = !V.priv; pintar(); }
      else if (d.abrir) { abiertas.add(d.abrir); pintar(); } else if (d.otraVez != null) { falla = ''; pintar(); traer(); }
      else if (d.fav) { const m = M.libro(d.fav); M.guardar(d.fav, { favorito: !(m && m.favorito) }).catch(() => {}); } else if (d.pausa) M.guardar(d.pausa, { estado: 'pausa' }).catch(() => {});
      else if (d.termine) { const m = M.libro(d.termine); Object.assign(V, { cierra: d.termine, nota: +(m.nota || 0), animos: m.animos.slice(), texto: m.resena }); pintar(); const h = el.querySelector('.ml-ya-l input[type=range]'); if (h) h.focus({ preventScroll: true }); }
      else if (d.todavia != null) { const id = V.cierra; V.cierra = ''; V.texto = ''; pintar(); const x = el.querySelector(`[data-termine="${CSS.escape(id)}"]`); if (x) x.focus({ preventScroll: true }); }
      else if (d.animo) { const x = otroAnimo(V.animos, d.animo); if (x) { V.animos = x; pintar(); } else M.aviso('Son máximo tres. Quita uno para cambiarlo.'); }
      else if (d.cerrar != null) {
        const er = el.querySelector('.ml-ya-l .error'), t = el.querySelector('.ml-re textarea').value.trim(), id = V.cierra; if (t && !V.nota) { er.textContent = 'La reseña va con calificación. Ponle estrellas.'; er.hidden = false; return; }
        b.disabled = true; V.texto = t; try { await M.guardar(id, Object.assign({ estado: 'leido', animos: V.animos }, V.nota ? { nota: V.nota } : {}, t ? { resena: t } : {})); V.cierra = ''; V.texto = ''; V.f = ''; pintar(); M.aviso('Quedó en tus leídos.'); const h = el.querySelector('[data-k="p-leido"]'); if (h) h.focus({ preventScroll: true }); } catch (x) { pintar(); }
      } else if (d.borra) { if (await confirmar('¿Borrar tu reseña?', 'Tus estrellas se quedan.', 'Borrar')) M.guardar(d.borra, { resena: '' }).catch(() => {}); }
      else if (d.si) { if (V.si.has(d.si)) V.si.delete(d.si); else V.si.add(d.si); pintar(); }
      else if (d.empezar != null) { if (!V.si.size) { V.empezo = true; pintar(); return; } b.disabled = true; try { await L.cuenta.rpc('mis_libros_leidos', { p_libros: [...V.si] }); await M.cargar(true); V.empezo = true; V.si.clear(); pintar(); M.aviso('Así empieza tu biblioteca.'); } catch (x) { b.disabled = false; M.aviso('No pudimos guardarlos. Inténtalo de nuevo.', true); } }
    });
    el.addEventListener('change', async (ev) => {
      const s = ev.target, d = s.dataset; if (d.cambia) { if (s.value === 'quitar') { s.value = (M.libro(d.cambia) || {}).estado || ''; await quitarMio(de2(d.cambia)); pintar(); } else M.guardar(d.cambia, { estado: s.value }).catch(() => {}); }
      else if (d.abierta != null || d.deje != null) { const a = el.querySelector('[data-abierta]').checked, j = a && el.querySelector('[data-deje]').checked, antes = [D.abierta, D.deje]; D.abierta = a; D.deje = j; pintar(); try { await L.cuenta.rpc('mis_libros_abrir', { p_abierta: a, p_deje: j }); M.aviso(a ? 'Otras personas con cuenta pueden ver tus libros.' : 'Solo tú ves tus libros.'); } catch (x) { [D.abierta, D.deje] = antes; pintar(); M.aviso('No pudimos guardar el cambio. Inténtalo de nuevo.', true); } }
    });
  };
  // La sesión se abrió, o se cerró, después de dibujar la página
  const anterior = M.conSesion; M.conSesion = async () => { if (!conCuenta()) { D = null; de = ''; } await anterior(); if (comDe && pintarCom && document.querySelector('[data-com]')) comunidad(comDe); if (M.traer && document.querySelector('[data-ml]')) M.traer(); };
  M.salir = () => { D = null; de = ''; V = null; otra = null; otraDe = ''; comDe = ''; borrador = {}; };
})();
