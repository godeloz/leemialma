/* Prototipo: guarda en este navegador, no habla con la base de datos. */
(function () {
  const L = window.LMA, LB = window.LIBROS_ENCUESTA, K = 'lma:proto-encuesta:1', GANAN = 6, CIERRE = 'viernes 15 de enero';
  const app = document.getElementById('app'), voz = document.getElementById('voz'), esc = L.esc, $ = (s, e = document) => e.querySelector(s);
  /* Colores de la encuesta: en el sitio se guardarán con ella desde el administrador */
  const KC = 'lma:proto-encuesta:colores', CAMPOS = [['fondo', 'Fondo'], ['superficie', 'Tarjetas y botones suaves'], ['linea', 'Líneas'], ['tinta', 'Texto'], ['suave', 'Texto secundario'], ['e-si', 'Botón «Quiero leerlo»'], ['e-si-t', 'Texto de «Quiero leerlo»'], ['e-no', 'Botón «No quiero»'], ['e-no-t', 'Texto de «No quiero»'], ['e-barra', 'Barra de avance']];
  const juego = (n, v) => ({ n, c: Object.fromEntries(CAMPOS.map(([k], i) => [k, v[i]])) });
  const JUEGOS = [juego('Blanco', ['#FFFFFF', '#F5F5F7', '#E3E3E8', '#1D1D1F', '#66666C', '#C93A24', '#FFFFFF', '#EDEDF0', '#1D1D1F', '#C93A24']), juego('Crema', ['#FBF3EC', '#FFFAF6', '#E9CFC4', '#3B1F16', '#6B4A40', '#3B1F16', '#FFF5EF', '#F6C1CC', '#3B1F16', '#3B1F16']), juego('Noche', ['#121214', '#232327', '#38383E', '#F5F5F7', '#ACACB4', '#F6C1CC', '#3B1F16', '#2E2E34', '#F5F5F7', '#F6C1CC'])];
  let COL = Object.assign({}, JUEGOS[0].c); try { Object.assign(COL, JSON.parse(localStorage.getItem(KC))); } catch (e) { /* bloqueado */ }
  const vestir = () => { const r = document.documentElement.style; CAMPOS.forEach(([k]) => r.setProperty('--' + k, COL[k])); $('meta[name=theme-color]').content = COL.fondo; };
  vestir();
  const barajar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nuevo = () => ({ orden: barajar(LB.map((b) => b.id)), votos: {}, pasos: [], cuenta: false, guiado: false });
  let E; try { E = JSON.parse(localStorage.getItem(K)); } catch (e) { /* bloqueado */ }
  if (!E || !Array.isArray(E.orden) || E.orden.length !== LB.length) E = nuevo();
  const guardar = () => { try { localStorage.setItem(K, JSON.stringify(E)); } catch (e) { /* bloqueado */ } };
  const libro = (id) => LB.find((b) => b.id === id), faltan = () => E.orden.filter((id) => !E.votos[id]), hechos = () => LB.length - faltan().length;
  const cuantos = (n) => `${n} ${n === 1 ? 'libro' : 'libros'}`;
  // La portada que suba el equipo manda sobre la encontrada en internet
  const dir = (b) => b.portadaPropia || b.portada;
  const tapa = (b, clase = '') => `<img${clase ? ` class="${clase}"` : ''} src="${esc(dir(b))}" alt="" data-tapa="${esc(b.id)}" draggable="false">`;
  const PULGAR = '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>'; // Lucide, licencia ISC
  const ico = (v, t, g = 1.9) => v === 'si' ? L.ic('corazon', t, g) : `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PULGAR}</svg>`;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  // Si una portada no carga, sale la dibujada del sitio
  document.addEventListener('error', (e) => { const i = e.target; if (i.dataset && i.dataset.tapa) { const c = document.createElement('div'), b = libro(i.dataset.tapa), k = LB.indexOf(b); c.innerHTML = L.portada(Object.assign({}, b, { portada: '', arte: { tono: (k + 3) % 8, forma: L.formasPortada[k % L.formasPortada.length] } })); if (i.classList.contains('halo')) i.remove(); else i.replaceWith(c.firstChild); } }, true);

  const inicio = () => {
    const n = hechos(), va = n && n < LB.length;
    app.innerHTML = `<div class="hoja"><header class="cab"><h1 class="t-portada">¿Qué leemos este año?</h1><p class="entrada">Cuéntanos qué libros quieres leer y cuáles no. Los ${GANAN} con más votos entran al club. Vota todo el que quiera, sin cuenta y aunque no estés en un grupo.</p></header>
    <div class="encs"><section class="enc enc-l"><div class="enc-t"><h2 class="t-seccion">Literatura</h2><p>${LB.length} libros. Cierra el ${CIERRE}.</p></div><div class="abanico" aria-hidden="true">${['cosamala', 'almendra', 'yo-tituba-la-bruja-negra-de-salem'].map((i) => tapa(libro(i))).join('')}</div>${va ? `<div><p>Vas en ${n} de ${LB.length}.</p><div class="avance"><i style="width:${n / LB.length * 100}%"></i></div></div>` : ''}<a class="boton ancho" href="#/${n === LB.length ? 'listo' : 'votar'}">${n === LB.length ? 'Ver mis respuestas' : va ? 'Seguir votando' : 'Votar'}</a></section>
    <section class="enc enc-e"><div class="enc-t"><h2 class="t-seccion">Ecológico</h2><p>Estamos armando la lista. La votación abre pronto, y puedes votar en las dos.</p></div></section></div></div>`;
  };

  /* ---------- Cartas ---------- */
  const htmlCarta = (b) => `<div class="c-tapa"><img class="halo" src="${esc(dir(b))}" alt="" data-tapa="${esc(b.id)}" draggable="false">${tapa(b, 'real')}</div><div class="c-txt${b.titulo.length > 30 ? ' larga' : ''}"><div class="c-tit"><h2>${esc(b.titulo)}</h2><p class="c-aut">${esc(b.autor)}</p></div><p class="c-sin">${esc(b.sinopsis)}</p><button type="button" class="c-mas">Leer sinopsis</button></div>`;
  const hacerCarta = (id, clase) => {
    const c = document.createElement('article'); c.className = 'carta ' + clase; c.dataset.id = id; c.inert = clase === 'detras'; c.innerHTML = htmlCarta(libro(id));
    // Un archivo pequeño también llena el alto disponible
    const i = $('.real', c), ver = () => i.classList.toggle('chica', i.naturalHeight < 900); if (i.complete) ver(); else i.addEventListener('load', ver);
    return c;
  };
  const gesto = document.getElementById('gesto'), sin = document.getElementById('sinopsis');
  let ocupada = false, tGesto = 0, guiando = null;
  // Mientras se arrastra, el ícono crece con el dedo
  const asomar = (x) => { clearTimeout(tGesto); gesto.style.animation = ''; if (Math.abs(x) < 12) { gesto.className = ''; gesto.style.cssText = ''; return; } const v = x > 0 ? 'si' : 'no', k = Math.min(1, Math.abs(x) / 130); if (gesto.className !== v) { gesto.className = v; gesto.innerHTML = ico(v, 74, 1.7); } gesto.style.opacity = k * .9; gesto.style.transform = `scale(${.4 + k * .5})`; };
  const estallar = (v) => {
    clearTimeout(tGesto); const de = gesto.className === v ? gesto.style.opacity || 0 : 0;
    gesto.className = ''; gesto.style.cssText = `--de:${de};--k:${.4 + de * .55}`; gesto.innerHTML = ico(v, 74, 1.7); if (v === 'si') gesto.firstChild.classList.add('lleno'); gesto.offsetWidth;
    gesto.className = v + (quieto.matches ? ' quieto' : ' pop'); tGesto = setTimeout(() => { gesto.className = ''; gesto.style.cssText = ''; }, quieto.matches ? 600 : 820);
  };
  const votar = () => {
    if (!faltan().length) { location.replace('#/listo'); return; }
    ocupada = false;
    app.innerHTML = `<div class="votar"><h1 class="oculto-v">Votación de literatura</h1><div class="v-cab"><a class="bt-i" href="#/" aria-label="Volver al inicio">${L.ic('chevIzq', 22)}</a><div class="avance"><i></i></div><span class="v-n"></span><button type="button" class="bt-i con" id="deshacer" title="Deshacer"><svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 5 4.5 9l4 4M4.5 9H14a5 5 0 0 1 0 10H9"/></svg><span>Deshacer</span></button><a class="bt-i con" href="#/lista" title="Ver todos en lista"><svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg><span>Ver todos en lista</span></a></div>
    <div class="mazo"></div><div class="botones"><button type="button" class="vt no" data-voto="no">${ico('no', 22)}No quiero</button><button type="button" class="vt si" data-voto="si">${ico('si', 22)}Quiero leerlo</button></div></div>`;
    const m = $('.mazo'); faltan().slice(0, 2).reverse().forEach((id, i, a) => m.append(hacerCarta(id, i === a.length - 1 ? 'arriba' : 'detras')));
    app.querySelectorAll('[data-voto]').forEach((b) => b.addEventListener('click', () => echar(b.dataset.voto)));
    $('#deshacer').addEventListener('click', deshacer);
    preparar(); contar(); if (!E.guiado) guiar();
  };
  const contar = () => { const n = hechos(); $('.votar .avance i').style.width = n / LB.length * 100 + '%'; $('.v-n').textContent = `${n} de ${LB.length}`; $('#deshacer').disabled = !E.pasos.length; faltan().slice(2, 4).forEach((id) => { new Image().src = dir(libro(id)); }); };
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
    const c = $('.carta.arriba'); if (!c || ocupada) return; callar(); const b = libro(c.dataset.id);
    sin.innerHTML = `<button type="button" class="bt-i sn-x" aria-label="Cerrar">${L.ic('cerrar', 22)}</button><div class="sn-c">${tapa(b)}<div><h2 id="sn-t">${esc(b.titulo)}</h2><p>${esc(b.autor)}</p></div></div><div class="sn-t" tabindex="0">${esc(b.sinopsis)}</div><div class="botones"><button type="button" class="vt no">${ico('no', 22)}No quiero</button><button type="button" class="vt si">${ico('si', 22)}Quiero leerlo</button></div>`;
    $('.sn-x', sin).addEventListener('click', () => sin.close()); ['no', 'si'].forEach((v) => $('.vt.' + v, sin).addEventListener('click', () => { sin.close(); echar(v); })); sin.showModal();
  };
  sin.addEventListener('click', (e) => { if (e.target === sin) sin.close(); });
  function preparar() {
    const c = $('.carta.arriba'); if (!c) return; medir();
    $('.c-mas', c).addEventListener('click', abrirSinopsis);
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
    const id = c.dataset.id; E.votos[id] = v; E.pasos.push(id); E.guiado = true; guardar(); contar(); estallar(v);
    const lado = v === 'si' ? 1 : -1; c.classList.remove('vuelve'); c.classList.add('sale'); c.offsetWidth;
    c.style.transform = `translateX(${lado * (innerWidth * .6 + c.clientWidth * .7)}px) rotate(${lado * 16}deg)`;
    const sig = $('.carta.detras'); if (sig) { sig.inert = false; sig.classList.add('sube'); sig.classList.replace('detras', 'arriba'); } c.classList.remove('arriba');
    const ultima = !faltan().length;
    setTimeout(() => {
      if (!c.isConnected) return; c.remove(); ocupada = false;
      const q = faltan(); if (!q.length) { ir('#/listo'); return; }
      if (q[1]) $('.mazo').prepend(hacerCarta(q[1], 'detras'));
      preparar(); const b = libro(q[0]); voz.textContent = `${b.titulo}, de ${b.autor}.`;
    }, ultima ? 760 : 420);
  }
  function deshacer() { if (ocupada || !E.pasos.length) return; const id = E.pasos.pop(), v = E.votos[id]; delete E.votos[id]; E.orden = [id, ...E.orden.filter((x) => x !== id)]; guardar(); votar(); const c = $('.carta.arriba'); c.style.transform = `translateX(${v === 'si' ? 70 : -70}%) rotate(${v === 'si' ? 10 : -10}deg)`; c.offsetWidth; c.classList.add('vuelve'); c.style.transform = ''; $('#deshacer').disabled ? $('.vt.si').focus() : $('#deshacer').focus(); voz.textContent = `Otra vez: ${libro(id).titulo}`; }

  /* ---------- Lista, final y resultados ---------- */
  const lista = () => {
    app.innerHTML = `<div class="hoja"><header class="cab"><a class="bt-i" href="#/votar" style="align-self:flex-start;margin-left:-10px">${L.ic('chevIzq', 20)}Volver a las cartas</a><h1 class="t-seccion">Todos los libros</h1><p class="entrada">Responde o cambia lo que quieras. Se guarda solo.</p></header><div class="filas">${E.orden.map((id) => { const b = libro(id), v = E.votos[id]; return `<div class="fila-l"><div class="mini-p">${tapa(b)}</div><div><h2 class="t-libro">${esc(b.titulo)}</h2><p class="nota">${esc(b.autor)}</p><details><summary>Sinopsis</summary>${esc(b.sinopsis)}</details></div><div class="par" role="radiogroup" aria-label="${esc(b.titulo)}"><label class="n"><input type="radio" name="${id}" value="no"${v === 'no' ? ' checked' : ''}><span>${ico('no', 18)}No quiero</span></label><label><input type="radio" name="${id}" value="si"${v === 'si' ? ' checked' : ''}><span>${ico('si', 18)}Quiero</span></label></div></div>`; }).join('')}</div><div class="acciones"><a class="boton" href="#/listo">Terminar</a></div></div>`;
    app.querySelectorAll('.par input').forEach((i) => i.addEventListener('change', () => { if (!E.votos[i.name]) E.pasos.push(i.name); E.votos[i.name] = i.value; guardar(); }));
  };
  const listo = () => {
    const n = hechos(); if (!n) { location.replace('#/votar'); return; }
    const si = LB.filter((b) => E.votos[b.id] === 'si'), f = LB.length - n;
    app.innerHTML = `<div class="hoja"><header class="cab"><h1 class="t-portada">${f ? 'Tus votos ya cuentan.' : 'Listo, votaste.'}</h1><p class="entrada">${si.length ? `Quieres leer ${cuantos(si.length)}.` : 'No marcaste ningún libro para leer.'} ${f ? `Te faltan ${cuantos(f)} por responder.` : ''} Puedes cambiar tus respuestas hasta el ${CIERRE}.</p></header>
    ${si.length ? `<div class="tuyos" tabindex="0" role="group" aria-label="Los libros que quieres leer">${si.map((b) => `<div class="mini-p" role="img" aria-label="${esc(b.titulo)}">${tapa(b)}</div>`).join('')}</div>` : ''}
    <section class="caja">${E.cuenta ? `<h2 class="t-seccion">Mira cómo va la votación</h2><a class="boton" href="#/resultados">Ver resultados</a>` : `<h2 class="t-seccion">¿Van ganando los tuyos?</h2><p class="entrada">Crea tu cuenta gratis para ver cómo va la votación. Tus votos quedan guardados en ella.</p><div class="acciones"><button type="button" class="boton" id="crear">Crear mi cuenta</button></div><p class="nota">En el prototipo, este botón salta el registro y te muestra los resultados.</p>`}</section>
    <div class="acciones">${f ? '<a class="enlace" href="#/votar">Seguir votando</a>' : ''}<a class="enlace" href="#/lista">Cambiar mis respuestas</a><a class="enlace" href="#/">Ver las otras encuestas</a></div></div>`;
    const c = $('#crear'); if (c) c.addEventListener('click', () => { E.cuenta = true; guardar(); ir('#/resultados'); });
  };
  const resultados = () => {
    if (!E.cuenta || !hechos()) { location.replace(hechos() ? '#/listo' : '#/votar'); return; }
    const base = (id) => { let n = 7; for (const c of id) n = (n * 33 + c.charCodeAt(0)) >>> 0; return n % 60; };
    const r = LB.map((b) => ({ b, p: base(b.id) + (E.votos[b.id] === 'si' ? 1 : 0) })).sort((x, y) => y.p - x.p || x.b.titulo.localeCompare(y.b.titulo, 'es'));
    app.innerHTML = `<div class="hoja"><header class="cab"><h1 class="t-portada">Así va la votación</h1><p class="entrada">Los ${GANAN} primeros entran al club de literatura. Todo puede cambiar hasta el ${CIERRE}.</p><p class="nota"><strong>Orden de ejemplo:</strong> en el prototipo todavía no hay votos reales.</p></header><ol class="ran">${r.map((x, i) => `${i === GANAN ? '<li class="corte" role="presentation">Hasta aquí entran. Estos todavía pueden subir:</li>' : ''}<li class="${i < GANAN ? '' : 'bajo'}"><span class="num">${i + 1}</span><div class="mini-p">${tapa(x.b)}</div><div><h2 class="t-libro">${esc(x.b.titulo)}</h2><p class="nota">${esc(x.b.autor)}</p></div>${E.votos[x.b.id] === 'si' ? `<span class="mio">${L.ic('corazon', 18)}Lo quieres leer</span>` : ''}</li>`).join('')}</ol><div class="acciones"><a class="boton" href="#/lista">Cambiar mis respuestas</a><a class="enlace" href="#/">Volver al inicio</a></div></div>`;
  };

  const V = { '': inicio, votar, lista, listo, resultados }, ir = (h) => { location.hash = h; };
  const pintar = (foco) => { callar(); if (sin.open) sin.close(); document.body.classList.toggle('en-voto', location.hash === '#/votar'); document.documentElement.style.setProperty('--alto-aviso', $('.aviso-p').offsetHeight + 'px'); (V[location.hash.replace(/^#\/?/, '')] || inicio)(); if (foco) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); } };
  window.addEventListener('hashchange', () => pintar(true));
  window.addEventListener('resize', () => { document.documentElement.style.setProperty('--alto-aviso', $('.aviso-p').offsetHeight + 'px'); medir(); });
  document.addEventListener('keydown', (e) => { if (!$('.votar') || sin.open || e.target.matches('input') || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') { e.preventDefault(); echar('si'); } if (e.key === 'ArrowLeft') { e.preventDefault(); echar('no'); } });
  $('#reiniciar').addEventListener('click', () => { E = nuevo(); guardar(); if (location.hash.replace(/^#\/?/, '')) ir('#/'); else pintar(true); });
  const panel = document.getElementById('panel'), btC = $('#colores');
  const abrirPanel = (si) => { panel.hidden = !si; btC.setAttribute('aria-expanded', String(si)); if (si) dibujarPanel(); };
  const dibujarPanel = () => {
    panel.innerHTML = `<div class="pn-c"><h2>Colores</h2><button type="button" class="bt-i" data-x aria-label="Cerrar">${L.ic('cerrar', 20)}</button></div><div class="pre">${JUEGOS.map((j, i) => `<button type="button" data-j="${i}"><i style="background:${j.c.fondo}"></i><i style="background:${j.c['e-si']}"></i>${j.n}</button>`).join('')}</div>${CAMPOS.map(([k, t]) => `<label class="col">${t}<input type="color" data-c="${k}" value="${COL[k]}"></label>`).join('')}<div class="mal" role="status"></div>`;
    const revisar = () => { $('.mal', panel).innerHTML = [['tinta', 'fondo', 'El texto sobre el fondo'], ['suave', 'fondo', 'El texto secundario sobre el fondo'], ['tinta', 'superficie', 'El texto sobre las tarjetas'], ['e-si-t', 'e-si', '«Quiero leerlo»'], ['e-no-t', 'e-no', '«No quiero»']].filter(([a, b]) => L.contraste(COL[a], COL[b]) < 4.5).map(([, , t]) => `<p>${t} se lee mal. Separa más los dos colores.</p>`).join(''); };
    const poner = () => { vestir(); revisar(); try { localStorage.setItem(KC, JSON.stringify(COL)); } catch (e) { /* bloqueado */ } };
    $('[data-x]', panel).addEventListener('click', () => { abrirPanel(false); btC.focus(); });
    panel.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => { COL = Object.assign({}, JUEGOS[b.dataset.j].c); poner(); dibujarPanel(); $(`[data-j="${b.dataset.j}"]`, panel).focus(); }));
    panel.querySelectorAll('[data-c]').forEach((i) => i.addEventListener('input', () => { COL[i.dataset.c] = i.value; poner(); })); revisar();
  };
  btC.addEventListener('click', () => abrirPanel(panel.hidden));
  pintar(false); if (document.fonts) document.fonts.ready.then(medir);
})();
