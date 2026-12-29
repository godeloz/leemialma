/* Prototipo: guarda en este navegador, no habla con la base de datos. */
(function () {
  const L = window.LMA, LB = window.LIBROS_ENCUESTA, K = 'lma:proto-encuesta:1', GANAN = 6, CIERRE = 'viernes 15 de enero';
  const app = document.getElementById('app'), voz = document.getElementById('voz'), esc = L.esc, $ = (s, e = document) => e.querySelector(s);
  document.documentElement.style.cssText = L.varsPaleta(L.PALETAS[0]);
  const barajar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nuevo = () => ({ orden: barajar(LB.map((b) => b.id)), votos: {}, pasos: [], cuenta: false });
  let E; try { E = JSON.parse(localStorage.getItem(K)); } catch (e) { /* bloqueado */ }
  if (!E || !Array.isArray(E.orden) || E.orden.length !== LB.length) E = nuevo();
  const guardar = () => { try { localStorage.setItem(K, JSON.stringify(E)); } catch (e) { /* bloqueado */ } };
  const libro = (id) => LB.find((b) => b.id === id), faltan = () => E.orden.filter((id) => !E.votos[id]), hechos = () => LB.length - faltan().length;
  const cuantos = (n) => `${n} ${n === 1 ? 'libro' : 'libros'}`;
  const tapa = (b) => `<img src="${esc(b.portada)}" alt="" data-tapa="${esc(b.id)}" draggable="false">`;
  const tono = (id) => { let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return L.tonosPortada[n % L.tonosPortada.length][0]; };
  // Si una portada no carga, sale la dibujada del sitio
  document.addEventListener('error', (e) => { const i = e.target; if (i.dataset && i.dataset.tapa) { const c = document.createElement('div'); const b = libro(i.dataset.tapa), k = LB.indexOf(b); c.innerHTML = L.portada(Object.assign({}, b, { portada: '', arte: { tono: (k + 3) % 8, forma: L.formasPortada[k % L.formasPortada.length] } })); i.replaceWith(c.firstChild); } }, true);

  const inicio = () => {
    const n = hechos(), va = n && n < LB.length;
    app.innerHTML = `<div class="hoja"><header class="cab"><h1 class="t-portada">¿Qué leemos este año?</h1><p class="entrada">Cuéntanos qué libros quieres leer y cuáles no. Los ${GANAN} con más votos entran al club. Vota todo el que quiera, sin cuenta y aunque no estés en un grupo.</p></header>
    <div class="encs"><section class="enc enc-l"><div class="enc-t"><h2 class="t-seccion">Literatura</h2><p>${LB.length} libros. Cierra el ${CIERRE}.</p></div><div class="abanico" aria-hidden="true">${['cosamala', 'almendra', 'yo-tituba-la-bruja-negra-de-salem'].map((i) => tapa(libro(i))).join('')}</div>${va ? `<div><p>Vas en ${n} de ${LB.length}.</p><div class="avance"><i style="width:${n / LB.length * 100}%"></i></div></div>` : ''}<a class="boton ancho" href="#/${n === LB.length ? 'listo' : 'votar'}">${n === LB.length ? 'Ver mis respuestas' : va ? 'Seguir votando' : 'Votar'}</a></section>
    <section class="enc enc-e"><div class="enc-t"><h2 class="t-seccion">Ecológico</h2><p>Estamos armando la lista. La votación abre pronto, y puedes votar en las dos.</p></div></section></div></div>`;
  };

  /* ---------- Cartas ---------- */
  const htmlCarta = (b) => `<div class="c-tapa" style="--tono:${tono(b.id)}">${tapa(b)}</div><div class="c-txt"><h2>${esc(b.titulo)}</h2><p class="c-aut">${esc(b.autor)}</p><p class="c-sin">${esc(b.sinopsis)}</p><button type="button" class="c-mas" aria-expanded="false">Leer completa</button></div><span class="sello si" aria-hidden="true">Quiero leerlo</span><span class="sello no" aria-hidden="true">No quiero</span>`;
  const hacerCarta = (id, clase) => { const c = document.createElement('article'); c.className = 'carta ' + clase; c.dataset.id = id; c.inert = clase === 'detras'; c.innerHTML = htmlCarta(libro(id)); return c; };
  let ocupada = false;
  const votar = () => {
    if (!faltan().length) { location.replace('#/listo'); return; }
    ocupada = false;
    app.innerHTML = `<div class="votar"><h1 class="oculto-v">Votación de literatura</h1><div class="v-cab"><a class="bt-i" href="#/" aria-label="Volver al inicio">${L.ic('chevIzq', 22)}</a><div class="avance"><i></i></div><span class="v-n"></span></div>
    <div class="mazo"></div><div class="botones"><button type="button" class="vt no" data-voto="no">${L.ic('cerrar', 20)}No quiero</button><button type="button" class="vt si" data-voto="si">${L.ic('corazon', 20)}Quiero leerlo</button></div>
    <div class="v-pie"><button type="button" class="bt-i" id="deshacer">Deshacer</button><a class="bt-i" href="#/lista">Ver todos en lista</a></div></div>`;
    const m = $('.mazo'); faltan().slice(0, 2).reverse().forEach((id, i, a) => m.append(hacerCarta(id, i === a.length - 1 ? 'arriba' : 'detras')));
    app.querySelectorAll('[data-voto]').forEach((b) => b.addEventListener('click', () => echar(b.dataset.voto)));
    $('#deshacer').addEventListener('click', deshacer);
    preparar(); contar();
  };
  const contar = () => { const n = hechos(); $('.votar .avance i').style.width = n / LB.length * 100 + '%'; $('.v-n').textContent = `${n} de ${LB.length}`; $('#deshacer').disabled = !E.pasos.length; faltan().slice(2, 4).forEach((id) => { new Image().src = libro(id).portada; }); };
  const medir = () => document.querySelectorAll('.carta').forEach((c) => { if (c.classList.contains('abierta')) return; const s = $('.c-sin', c); c.classList.remove('corta'); if (s.scrollHeight > s.clientHeight + 4) c.classList.add('corta'); });
  const sellos = (c, x) => { const k = Math.min(1, Math.abs(x) / 90); $('.sello.si', c).style.opacity = x > 0 ? k : 0; $('.sello.no', c).style.opacity = x < 0 ? k : 0; };
  function preparar() {
    const c = $('.carta.arriba'); if (!c) return; medir();
    $('.c-mas', c).addEventListener('click', () => { const si = c.classList.toggle('abierta'), b = $('.c-mas', c); b.textContent = si ? 'Leer menos' : 'Leer completa'; b.setAttribute('aria-expanded', String(si)); $('.c-sin', c).scrollTop = 0; if (!si) medir(); });
    let id = null, x0 = 0, x = 0, t0 = 0;
    c.addEventListener('pointerdown', (e) => { if (ocupada || id != null || e.button || e.target.closest('.c-mas')) return; id = e.pointerId; x0 = e.clientX; x = 0; t0 = performance.now(); c.classList.remove('vuelve', 'sube'); });
    c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; x = e.clientX - x0; if (Math.abs(x) > 6 && !c.hasPointerCapture(id)) { c.setPointerCapture(id); c.classList.add('arrastra'); } c.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`; sellos(c, x); });
    const fin = (e) => {
      if (e.pointerId !== id) return; id = null; c.classList.remove('arrastra'); const rapido = Math.abs(x) > 40 && Math.abs(x) / (performance.now() - t0) > .6;
      if (e.type === 'pointerup' && (Math.abs(x) > Math.min(120, c.clientWidth * .28) || rapido)) echar(x > 0 ? 'si' : 'no');
      else { c.classList.add('vuelve'); c.style.transform = ''; sellos(c, 0); }
    };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  }
  function echar(v) {
    const c = $('.carta.arriba'); if (!c || ocupada) return; ocupada = true;
    const id = c.dataset.id; E.votos[id] = v; E.pasos.push(id); guardar(); contar();
    const lado = v === 'si' ? 1 : -1; sellos(c, lado * 90); c.classList.remove('vuelve'); c.classList.add('sale'); c.offsetWidth;
    c.style.transform = `translateX(${lado * (innerWidth * .6 + c.clientWidth)}px) rotate(${lado * 18}deg)`;
    const sig = $('.carta.detras'); if (sig) { sig.inert = false; sig.classList.add('sube'); sig.classList.replace('detras', 'arriba'); c.classList.remove('arriba'); }
    setTimeout(() => {
      if (!c.isConnected) return; c.remove(); ocupada = false;
      const q = faltan(); if (!q.length) { ir('#/listo'); return; }
      if (q[1]) $('.mazo').prepend(hacerCarta(q[1], 'detras'));
      preparar(); const b = libro(q[0]); voz.textContent = `${b.titulo}, de ${b.autor}. ${b.sinopsis}`;
    }, 300);
  }
  function deshacer() { if (ocupada || !E.pasos.length) return; const id = E.pasos.pop(); delete E.votos[id]; E.orden = [id, ...E.orden.filter((x) => x !== id)]; guardar(); votar(); const c = $('.carta.arriba'); c.style.transform = 'translateY(-30px)'; c.offsetWidth; c.classList.add('vuelve'); c.style.transform = ''; $('#deshacer').disabled ? $('.vt.si').focus() : $('#deshacer').focus(); voz.textContent = `Otra vez: ${libro(id).titulo}`; }

  /* ---------- Lista, final y resultados ---------- */
  const lista = () => {
    app.innerHTML = `<div class="hoja"><header class="cab"><a class="bt-i" href="#/votar" style="align-self:flex-start;margin-left:-10px">${L.ic('chevIzq', 20)}Volver a las cartas</a><h1 class="t-seccion">Todos los libros</h1><p class="entrada">Responde o cambia lo que quieras. Se guarda solo.</p></header><div class="filas">${E.orden.map((id) => { const b = libro(id), v = E.votos[id]; return `<div class="fila-l"><div class="mini-p">${tapa(b)}</div><div><h2 class="t-libro">${esc(b.titulo)}</h2><p class="nota">${esc(b.autor)}</p><details><summary>Sinopsis</summary>${esc(b.sinopsis)}</details></div><div class="par" role="radiogroup" aria-label="${esc(b.titulo)}"><label class="n"><input type="radio" name="${id}" value="no"${v === 'no' ? ' checked' : ''}><span>No quiero</span></label><label><input type="radio" name="${id}" value="si"${v === 'si' ? ' checked' : ''}><span>Quiero</span></label></div></div>`; }).join('')}</div><div class="acciones"><a class="boton" href="#/listo">Terminar</a></div></div>`;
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
  const pintar = (foco) => { document.documentElement.style.setProperty('--alto-aviso', $('.aviso-p').offsetHeight + 'px'); (V[location.hash.replace(/^#\/?/, '')] || inicio)(); if (foco) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); } };
  window.addEventListener('hashchange', () => pintar(true));
  window.addEventListener('resize', () => { document.documentElement.style.setProperty('--alto-aviso', $('.aviso-p').offsetHeight + 'px'); medir(); });
  document.addEventListener('keydown', (e) => { if (!$('.votar') || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') { e.preventDefault(); echar('si'); } if (e.key === 'ArrowLeft') { e.preventDefault(); echar('no'); } });
  $('#reiniciar').addEventListener('click', () => { E = nuevo(); guardar(); if (location.hash.replace(/^#\/?/, '')) ir('#/'); else pintar(true); });
  pintar(false); if (document.fonts) document.fonts.ready.then(medir);
})();
