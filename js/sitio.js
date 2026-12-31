/* Dibuja el sitio: menú, página actual, pie, pestañas y ficha de libro. */
(function () {
  const L = window.LMA, vista = new URLSearchParams(location.search).get('vista') === '1' && window.parent !== window;
  let D = null, ctx = null, claveMenu = 'lma:menu-cerrado';
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* bloqueado */ } }, leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  const ruta = () => {
    const [slug, ancla, sub] = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    return { slug: slug || 'inicio', ancla: ancla || '', sub: sub || '' };
  };

  const htmlBloque = (b) => {
    const def = L.bloques[b.tipo]; if (!def || (!b.visible && !vista)) return '';
    let dentro; try { dentro = def.dibujar(b, ctx); } catch (e) { console.error('Bloque', b.tipo, e); dentro = ''; }
    if (!dentro) return '';
    const d = b.diseno, x = L.estiloBloque(D.doc, b);
    const et = b.tipo === 'pie' ? 'footer' : 'section';
    return `<${et} class="bloque b-${b.tipo} fondo-${L.FONDOS.some(([k]) => k === d.fondo) ? d.fondo : 'fondo'} esp-${L.esc(d.espacio)} tit-${L.esc(d.titulo)} ali-${L.esc(d.alineacion)} ${x.clase}${b.visible ? '' : ' b-oculto'}" data-tipo="${b.tipo}" data-id="${L.esc(b.id)}"${x.esquinas ? ` data-esquinas="${x.esquinas}"` : ''}${x.css ? ` style="${L.esc(x.css)}"` : ''}>${dentro}</${et}>`;
  };

  const actual = (h) => {
    const r = ruta(), [s, a] = h.replace(/^#\/?/, '').split('?')[0].split('/');
    return (s || 'inicio') === encodeURIComponent(r.slug) && (a || '') === (L.biblioteca.libro(ctx, r) ? '' : r.ancla);
  };
  const enlaceMenu = (x, clase) => {
    const h = L.href(x.destino, ctx); if (!h) return '';
    return `<a class="${clase}" href="${L.esc(h)}"${/^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : ''}${actual(h) ? ' aria-current="page"' : ''} title="${L.esc(x.texto)}">${L.ic(x.icono, 22)}<span>${L.esc(x.texto)}</span></a>`;
  };
  // En una encuesta el fondo es el de ella, y el logo se acomoda a ese color
  const enEnc = () => { const e = ruta().slug === 'encuesta' && !D.doc.menu.estilo.fondo && L.encuesta.buscar(ctx.encuestas, ruta().ancla); return e ? L.encuestas.colores(e).fondo : ''; };
  const htmlMenu = () => {
    const m = D.doc.menu, marca = D.doc.marca, modo = marca.logos.principal.modo, est = L.estiloMenu(D.doc);
    const items = m.items.filter((x) => x.menu).map((x) => enlaceMenu(x, 'mn-e')).join('');
    const boton = m.boton && m.boton.texto ? L.enlace(m.boton.texto, m.boton.destino, ctx, 'boton chico') : '';
    const g = m.ingresar || {}, yo = L.cuenta.yo(), tx = yo ? (yo.nombre ? yo.nombre.split(' ')[0] : 'Mi perfil') : g.texto || 'Ingresar';
    const ingresar = g.visible === false && !yo ? '' : `<a class="mn-e mn-in" href="#/ingresar" title="${L.esc(tx)}"${ruta().slug === 'ingresar' ? ' aria-current="page"' : ''}>${L.ic('perfil', 22)}<span>${L.esc(tx)}</span></a>`;
    const logo = `<a class="mn-logo" href="#/" aria-label="${L.esc(marca.nombre)}, inicio" data-modo="${L.esc(modo)}">${modo === 'texto' ? '' : L.logo(D.doc, 'principal', enEnc() || est.fondo)}${modo !== 'logo' ? `<span>${L.esc(marca.nombre)}</span>` : ''}</a>`;
    return `<div class="mn-barra">${logo}<nav class="mn-nav" id="mn-nav" aria-label="Principal">${items}</nav><div class="mn-acc">${ingresar}${boton}<button type="button" class="mn-bt mn-abrir" aria-expanded="false" aria-controls="mn-nav" aria-label="Menú">${L.ic('menu', 24)}</button>${m.tipo === 'lateral' ? `<button type="button" class="mn-bt mn-plegar" aria-expanded="true" aria-controls="mn-nav" aria-label="Ocultar menú">${L.ic('chevIzq', 22)}</button>` : ''}</div></div>`;
  };
  const pintarPestanas = () => {
    const m = D.doc.menu, t = $('#pestanas'), yo = L.cuenta.yo();
    // Quien ya entró ve «Mi perfil» en lugar de «Haz parte»
    const mia = `<a class="ps-e" href="#/ingresar"${['ingresar', 'mis-libros'].includes(ruta().slug) ? ' aria-current="page"' : ''}>${L.ic('perfil', 22)}<span>Mi perfil</span></a>`;
    const items = m.pestanas ? m.items.filter((x) => x.pestana).slice(0, 5).map((x) => (yo && x.destino === 'pagina:haz-parte' ? mia : enlaceMenu(x, 'ps-e'))).join('') : '';
    t.innerHTML = items; t.hidden = !items; document.body.classList.toggle('con-pestanas', !!items);
  };

  function pintar(ir) {
    // El álbum se llama ahora Biblioteca: los enlaces viejos siguen sirviendo
    if (ruta().slug === 'album' && !D.doc.paginas.some((p) => p.slug === 'album')) { const p = L.biblioteca.pagina(D.doc); if (p) history.replaceState(null, '', location.hash.replace(/^#\/?album/, '#/' + p.slug)); }
    const r = ruta(), doc = D.doc, pagina = doc.paginas.find((p) => p.slug === r.slug);
    const base = { doc, clubes: D.clubes, libros: D.libros, lecturas: D.lecturas, encuestas: D.encuestas || [], categorias: D.categorias || [], estantes: D.estantes || [], promedios: D.promedios || null, vista, ancla: r.ancla };
    ctx = Object.assign(base, { pagina: pagina || { slug: '', bloques: [] } });
    const raiz = document.documentElement, enc = r.slug === 'encuesta' ? L.encuesta.buscar(ctx.encuestas, r.ancla) : null;
    raiz.style.cssText = L.varsPaleta(L.paleta(doc, doc.apariencia.paleta)) + (enc ? ';' + L.encuestas.vars(enc) : '');
    raiz.dataset.titulares = doc.apariencia.titulares; raiz.dataset.esquinas = doc.apariencia.esquinas;
    $('meta[name=theme-color]').content = enc ? L.encuestas.colores(enc).fondo : L.paleta(doc, doc.apariencia.paleta).colores.fondo;
    const b = document.body; b.dataset.menu = doc.menu.tipo; b.dataset.barra = doc.menu.comportamiento; b.classList.toggle('en-encuesta', !!enc); if (!enc) L.encuesta.cerrar();
    const cab = $('#menu'), est = L.estiloMenu(doc); cab.style.cssText = est.css; Object.assign(cab.dataset, est.datos); $('#pestanas').style.cssText = est.pest; cab.innerHTML = htmlMenu(); pintarPestanas();
    const main = $('#contenido');
    const cuenta = r.slug === 'ingresar', correos = r.slug === 'correos', libro = L.biblioteca.libro(ctx, r), mis = r.slug === 'mis-libros' || (r.slug === 'persona' && !!r.ancla); L.mis.alCambiar(null); L.mis.contexto(ctx);
    main.innerHTML = enc ? '' : cuenta ? L.cuenta.dibujar(ctx, r.ancla) : correos ? L.correos.dibujar() : mis ? L.mis.dibujar(ctx, r.slug === 'persona' ? r.ancla : '') : libro ? L.biblioteca.dibujar(ctx, libro) : pagina ? pagina.bloques.map(htmlBloque).join('') : `<section class="bloque fondo-fondo esp-amplio ali-centro"><div class="dentro"><h1 class="t-seccion">Esta página no existe.</h1><p class="entrada">Puede que haya cambiado de lugar.</p><div class="acciones"><a class="boton" href="#/">Volver al inicio</a></div></div></section>`;
    $('#pie').innerHTML = htmlBloque(doc.pie);
    if (cuenta) L.cuenta.activar(main, (foco) => {
      // Quien venía de una encuesta vuelve a ella con su cuenta lista
      const yo = L.cuenta.yo(), listo = yo && !yo.nueva && !yo.pendiente && !yo.autorizar, a = listo ? L.encuesta.volver() || L.mis.volver() : ''; if (listo) L.mis.conSesion(); if (a) { location.hash = a; return; }
      pintar(false); if (foco) main.focus();
    });
    if (correos) L.correos.activar(main, r.ancla);
    if (libro) L.biblioteca.activar(main, libro, ctx);
    if (mis) L.mis.activar(main, ctx, r.slug === 'persona' ? r.ancla : '');
    // El primer bloque da el título de la página si no lo trae
    if (!$('h1', main)) { const h = $('h2', main); if (h) { const h1 = document.createElement('h1'); h1.className = h.className; h1.innerHTML = h.innerHTML; h.replaceWith(h1); } }
    [...(pagina && !libro ? pagina.bloques : []), doc.pie].forEach((x) => { const def = L.bloques[x.tipo], el = $(`[data-id="${CSS.escape(x.id)}"]`); if (el && def.activar) def.activar(el, x, ctx); });
    document.title = enc ? `${enc.titulo} · ${doc.marca.nombre}` : cuenta ? `${L.cuenta.yo() ? 'Mi perfil' : 'Ingresar'} · ${doc.marca.nombre}` : mis ? `${r.slug === 'persona' ? 'Biblioteca de un lector' : 'Mis libros'} · ${doc.marca.nombre}` : correos ? `Qué correos recibo · ${doc.marca.nombre}` : libro ? `${libro.titulo}${libro.autor ? ', de ' + libro.autor : ''} · ${doc.marca.nombre}` : !pagina || pagina.slug === 'inicio' ? `${doc.marca.nombre} · Clubes de lectura en Medellín` : `${pagina.titulo} · ${doc.marca.nombre}`;
    const ico = L.iconoUrl(doc); $$('link[rel~=icon]').forEach((l) => { if (l.getAttribute('href') !== ico) { l.removeAttribute('type'); l.href = ico; } }); if (!ico.startsWith('data:')) $$('link[rel=apple-touch-icon]').forEach((l) => { l.href = ico; });
    activarMenu();
    raiz.classList.add('listo');
    if (enc) L.encuesta.abrir(main, ctx, enc, r.sub);
    if (ir) mover(cuenta || correos || enc || libro || mis ? '' : r.ancla);
  }
  const mover = (ancla) => {
    const el = ancla && $(`#contenido [data-tipo="${CSS.escape(ancla)}"]`);
    if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); else window.scrollTo(0, 0);
  };

  function activarMenu() {
    document.body.classList.toggle('con-cuenta', !!L.cuenta.yo());
    const cab = $('#menu'), abrir = $('.mn-abrir', cab), plegar = $('.mn-plegar', cab);
    const cajon = (si) => { cab.classList.toggle('abierto', si); abrir.setAttribute('aria-expanded', String(si)); abrir.innerHTML = L.ic(si ? 'cerrar' : 'menu', 24); };
    abrir.addEventListener('click', () => cajon(!cab.classList.contains('abierto')));
    $$('a', cab).forEach((a) => a.addEventListener('click', () => cajon(false)));
    cab.onkeydown = (e) => { if (e.key === 'Escape' && cab.classList.contains('abierto')) { cajon(false); abrir.focus(); } };
    if (plegar) {
      const poner = (si) => { document.body.classList.toggle('menu-cerrado', si); plegar.setAttribute('aria-expanded', String(!si)); plegar.setAttribute('aria-label', si ? 'Mostrar menú' : 'Ocultar menú'); plegar.innerHTML = L.ic(si ? 'chev' : 'chevIzq', 22); };
      poner(leer(claveMenu) === '1');
      plegar.addEventListener('click', () => { const si = !document.body.classList.contains('menu-cerrado'); poner(si); guardar(claveMenu, si ? '1' : '0'); });
    } else document.body.classList.remove('menu-cerrado');
  }

  function ficha(id) {
    const l = D.libros.find((x) => x.id === id); if (!l) return;
    const en = D.lecturas.filter((x) => x.libro === id).map((x) => ({ x, c: D.clubes.find((c) => c.id === x.club) })).filter((y) => y.c);
    const que = { leyendo: 'Lo estamos leyendo en', leido: 'Lo leímos en', proximo: 'Lo vamos a leer en' };
    const dl = $('#ficha');
    dl.innerHTML = `<button type="button" class="mn-bt fi-x" aria-label="Cerrar">${L.ic('cerrar', 24)}</button><div class="fi">${L.portada(l, { pronto: true })}<div class="fi-t"><h2 class="t-seccion" id="fi-t"><em>${L.esc(l.titulo)}</em></h2><p class="fi-a">${L.esc(l.autor)}</p>${l.sinopsis ? `<p>${L.linea(l.sinopsis)}</p>` : ''}${l.dato ? `<p class="fi-d">${L.linea(l.dato)}</p>` : ''}<ul class="fi-c">${en.map((y) => `<li><span class="punto" style="background:var(--${L.esc(y.c.color)})"></span>${que[y.x.estado] || ''} <b>${L.esc((y.c.largo || y.c.nombre).toLowerCase())}</b>${L.cuandoLeido(y.x) ? `, ${L.esc(L.cuandoLeido(y.x))}` : ''}</li>`).join('')}</ul>${L.biblioteca.href(ctx, id) ? `<a class="enlace fi-ver" href="${L.esc(L.biblioteca.href(ctx, id))}">Ver la ficha completa</a>` : ''}</div></div>`;
    $('.fi-x', dl).addEventListener('click', () => dl.close());
    if (!dl.open) dl.showModal();
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-saltar]')) { e.preventDefault(); $('#contenido').focus(); return; }
    const a = e.target.closest('a[href^="#"]');
    // Volver a tocar un enlace a la misma sección también debe moverse
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); mover(ruta().ancla); }
    if (vista && a) e.preventDefault(); // en la vista previa los enlaces no navegan: eligen el bloque
    const bloque = vista && e.target.closest('.bloque');
    if (vista && e.target.closest('#menu a,#menu .mn-barra,#pestanas') && !e.target.closest('.mn-bt')) parent.postMessage({ tipo: 'lma-tocar', id: 'menu' }, location.origin);
    if (bloque) parent.postMessage({ tipo: 'lma-tocar', id: bloque.dataset.id }, location.origin);
    const lb = e.target.closest('[data-libro]'); if (lb && !vista) ficha(lb.dataset.libro);
    if (e.target.id === 'ficha') e.target.close();
  });
  // Si una portada de internet no carga, queda el dibujo
  document.addEventListener('error', (e) => {
    const p = e.target.tagName === 'IMG' && e.target.closest('.portada'), id = p && (p.dataset.l || p.dataset.libro), l = id && D && D.libros.find((x) => x.id === id); if (!l) return;
    const t = document.createElement('div'); t.innerHTML = L.portada(Object.assign({}, l, { portada: '', portada_web: '' })); p.innerHTML = t.firstChild.innerHTML;
  }, true);
  // Al volver de una ficha a la Biblioteca, la página queda donde estaba
  window.addEventListener('hashchange', (e) => {
    if (!D) return; const dl = $('#ficha'); if (dl.open) dl.close();
    const B = L.biblioteca, p = B.pagina(D.doc), antes = new URL(e.oldURL).hash, de = antes.split('?')[0], a = location.hash.split('?')[0], base = p && '#/' + encodeURIComponent(p.slug);
    if (de === base && a !== base) { B.antes = antes; B.alto = scrollY; }
    const vuelve = a === base && de.startsWith(base + '/') && location.hash === B.antes;
    pintar(!vuelve); if (vuelve) window.scrollTo(0, B.alto);
    if (vista) parent.postMessage({ tipo: 'lma-pagina', slug: ruta().slug }, location.origin);
  });

  if (vista) {
    document.documentElement.classList.add('vista');
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== parent || !e.data) return;
      if (e.data.tipo === 'lma-vista') {
        const y = scrollY, otra = e.data.slug !== [ruta().slug, ruta().ancla, ruta().sub].filter(Boolean).join('/'); D = e.data.datos;
        if (otra) history.replaceState(null, '', '#/' + e.data.slug);
        pintar(false); if (!otra) window.scrollTo(0, y); else window.scrollTo(0, 0);
        marcar(e.data.bloque, e.data.mover); if (e.data.mover && !e.data.bloque) window.scrollTo(0, 0);
      }
    });
    const marcar = (id, ir) => $$('.bloque').forEach((x) => { const si = x.dataset.id === id; x.classList.toggle('b-elegido', si); if (si && ir) x.scrollIntoView({ block: 'center' }); });
    parent.postMessage({ tipo: 'lma-lista' }, location.origin);
  } else {
    let primera = true;
    L.datos.cargar((d) => {
      // Si alguien está llenando el formulario, el cambio espera a la próxima visita
      if (!primera && ruta().slug === 'ingresar' && (L.cuenta.yo() || $$('.in-caja input').some((i) => (i.type === 'checkbox' ? i.checked : i.value)))) { D = d; return; }
      // Quien está votando sigue en lo suyo, salvo que el equipo haya cambiado la encuesta
      if (!primera && ruta().slug === 'encuesta' && L.encuesta.buscar(d.encuestas, ruta().ancla) && (JSON.stringify(L.encuesta.buscar(D.encuestas, ruta().ancla)) === JSON.stringify(L.encuesta.buscar(d.encuestas, ruta().ancla)) || $$('.eq-f input').some((i) => (/checkbox|radio/.test(i.type) ? i.checked : i.value)))) { D = d; return; }
      if (!primera && ruta().slug === 'correos') { D = d; return; }
      // Quien está escribiendo una reseña no la pierde
      if (!primera && $$('.rs-f textarea,.ml-re textarea').some((x) => x.value !== x.defaultValue)) { D = d; return; }
      if (!primera && $('.un-f form') && $$('.un-f input').some((i) => (i.type === 'checkbox' ? i.checked : i.value))) return;
      D = d; pintar(primera && !!ruta().ancla); if (!vista) L.encuesta.pendientes(d.encuestas); primera = false;
    });
    // Si ya había entrado, el menú muestra su nombre
    L.cuenta.revisar().then((si) => { if (D && ruta().slug === 'encuesta') L.encuesta.conSesion(); if (D && (D.promedios || si)) L.mis.conSesion(); if (si && D) { if (ruta().slug === 'ingresar' || $('#contenido .b-haz-parte')) pintar(false); else { $('#menu').innerHTML = htmlMenu(); pintarPestanas(); activarMenu(); } } });
  }
})();
