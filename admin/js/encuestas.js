/* Encuestas: crear, configurar, llenar de libros y ver resultados. Como los
   clubes y los libros, lo que se cambia aquí se guarda de una. */
(function () {
  const L = window.LMA, U = L.ui, N = L.encuestas, S = L.secciones, { h, ic, bt, ib } = U;
  const cabeza = (t, p, ...mas) => h('header', { class: 'pn-cab' }, h('div', {}, h('h1', {}, t), p && h('p', {}, p)), ...mas);
  const dialogo = (nombre, ancho, ...hijos) => { const d = h('dialog', { class: 'dialogo' + (ancho ? ' ancho' : ''), 'aria-label': nombre }, ...hijos); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; };
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const estado = (e) => { const f = N.fase(e); return !e.visible ? 'Oculta' : f === 'antes' ? `Abre el ${N.dia(e.abre)}` : f === 'cerrada' ? `Cerró el ${N.dia(e.cierra)}` : e.cierra ? `Abierta hasta el ${N.dia(e.cierra)}` : 'Abierta, sin fecha de cierre'; };
  const direccion = (e) => new URL('../' + N.href(e), location.href).href.replace('/index.html', '/');

  /* ---------- Portadas de internet ---------- */
  const elegirPortada = (x, listo) => {
    const caja = h('div', { class: 'tapas' }, h('p', { class: 'ayuda' }, 'Buscando…')), t = h('input', { type: 'url', placeholder: 'https://…', 'aria-label': 'Dirección de una imagen' });
    const poner = async (u) => { caja.replaceChildren(h('p', { class: 'ayuda' }, 'Guardando…')); try { x.portada_web = await L.adm.copiarPortada(u); } catch (e) { x.portada_web = u; } d.close(); listo(); };
    const d = dialogo('Buscar portada', true, h('div', { class: 'fila entre' }, h('h2', {}, 'Portada de «' + x.titulo + '»'), ib('Cerrar', 'cerrar', () => d.close())), caja,
      h('div', { class: 'aparte' }, h('p', { class: 'ayuda' }, '¿La encontraste en otra página? Pega la dirección de la imagen.'), h('div', { class: 'fila' }, h('div', { class: 'crece' }, t), bt('Usar', null, () => { const u = t.value.trim(); if (/^https:\/\//i.test(u)) poner(u); else t.focus(); }))));
    L.adm.buscarPortadas(x.titulo, x.autor).then((l) => caja.replaceChildren(...(l.length ? l.map((u) => h('button', { type: 'button', 'aria-label': 'Usar esta portada', onclick: () => poner(u) }, h('img', { src: u, alt: '', loading: 'lazy' }))) : [h('p', { class: 'ayuda' }, 'Open Library no tiene portada para este libro. Puedes pegar una dirección o subir la imagen.')]))).catch((e) => caja.replaceChildren(h('p', { class: 'avisos' }, e.message)));
  };
  S.portadaWeb = (x, listo) => h('div', { class: 'fila' }, bt(x.portada_web ? 'Cambiar la de internet' : 'Buscar portada en internet', 'globo', () => elegirPortada(x, listo)), x.portada_web && ib('Quitar la portada de internet', 'basura', () => { x.portada_web = ''; listo(); }));
  Object.defineProperty(S, 'portadaWeb', { enumerable: false }); // no es una sección del menú

  /* ---------- Agregar libros ---------- */
  const opcionLibro = (l) => ({ id: l.id, libro: l.id });
  const elegirLibros = (E, e, listo) => {
    const lista = h('ul', { class: 'libs' }), pintar = (q = '') => { const f = L.slug(q); lista.replaceChildren(...E.libros.filter((l) => !e.opciones.some((o) => o.libro === l.id) && (!f || L.slug(l.titulo + ' ' + l.autor).includes(f))).slice(0, 80).map((l) => h('li', {}, h('button', { type: 'button', onclick: (ev) => { e.opciones.push(opcionLibro(l)); listo(); ev.currentTarget.parentNode.remove(); } }, h('span', { class: 'mini', html: L.portada(l) }), h('span', {}, h('b', {}, l.titulo), h('small', {}, l.autor)))))); }; pintar();
    const d = dialogo('Agregar libros', true, h('div', { class: 'fila entre' }, h('h2', {}, 'Agregar libros'), bt('Listo', null, () => d.close(), 'fuerte')), U.texto('Buscar en tus libros', '', pintar, { tipo: 'search' }), lista);
  };
  // Lee CSV con comillas y saltos de línea adentro, separado por coma o punto y coma
  const leerCSV = (t) => {
    t = t.replace(/^\ufeff/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ','; const filas = [[]]; let c = '', dentro = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (dentro) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else dentro = false; } else c += x; } else if (x === '"') dentro = true; else if (x === sep) { filas[filas.length - 1].push(c); c = ''; } else if (x === '\n') { filas[filas.length - 1].push(c.replace(/\r$/, '')); c = ''; filas.push([]); } else c += x; }
    filas[filas.length - 1].push(c); return filas.filter((f) => f.some((x) => x.trim()));
  };
  const librosDeCSV = (texto) => {
    const [cab, ...filas] = leerCSV(texto), col = (r) => (cab || []).findIndex((x) => r.test(L.slug(x))), t = col(/^titulo/), a = col(/^(autor|autora)/), s = col(/sinopsis|resumen|descripcion/), p = col(/portada|imagen/);
    if (t < 0) throw new Error('El archivo necesita una columna que se llame «Título».');
    return filas.map((f) => {
      const titulo = (f[t] || '').trim().slice(0, 300); let sinopsis = s < 0 ? '' : (f[s] || '').split(/Comentario positivo/i)[0].replace(/\s+/g, ' ').trim(); const cortada = !!sinopsis && !/[.!?…»")]$/.test(sinopsis);
      return { id: L.slug(titulo), titulo, autor: a < 0 ? '' : (f[a] || '').trim(), sinopsis, portada_web: p >= 0 && /^https:\/\//.test((f[p] || '').trim()) ? f[p].trim() : '', aviso: !sinopsis ? 'Sin sinopsis' : cortada ? 'La sinopsis parece cortada' : '' };
    }).filter((x) => x.id);
  };
  const importar = (E, A, e, archivo) => archivo.text().then((texto) => {
    const l = librosDeCSV(texto).filter((x, i, t) => t.findIndex((y) => y.id === x.id) === i); if (!l.length) throw new Error('No encontramos libros en ese archivo.');
    l.forEach((x) => { x.ya = E.libros.find((y) => y.id === x.id); x.puesto = e.opciones.some((o) => o.libro === x.id); x.si = !x.puesto; });
    const si = bt('Agregar', 'check', async () => {
      si.disabled = true; const va = l.filter((x) => x.si && !x.puesto);
      try {
        for (const x of va.filter((y) => !y.ya)) { const n = { id: x.id, titulo: x.titulo, autor: x.autor, sinopsis: x.sinopsis, dato: '', portada: '', portada_web: x.portada_web, arte: { tono: E.libros.length % 8, forma: L.formasPortada[E.libros.length % L.formasPortada.length] } }; await L.adm.poner('libros', n); E.libros.unshift(n); }
        va.forEach((x) => e.opciones.push({ id: x.id, libro: x.id })); A.tabla('encuestas', e); d.close(); A.pintar(); U.aviso(va.length === 1 ? 'Un libro agregado.' : `${va.length} libros agregados.`);
      } catch (x) { U.aviso(x.message, true); si.disabled = false; }
    }, 'fuerte');
    const d = dialogo('Revisar los libros', true, h('h2', {}, `Encontramos ${l.length} libros`), h('p', { class: 'ayuda' }, 'Quita los que no van. Después puedes corregir cada uno.'), h('ul', { class: 'imp' }, l.map((x) => h('li', {}, U.si(x.titulo, x.si, (v) => { x.si = v; }, [x.autor, x.puesto ? 'Ya está en la encuesta' : x.ya ? 'Ya está en Libros: se usa ese' : x.aviso].filter(Boolean).join(' · '))))), h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), si));
  }).catch((x) => U.aviso(x.message, true));

  /* ---------- Pestañas ---------- */
  const general = (E, A, e) => {
    const g = () => A.tabla('encuestas', e), q = e.tipo === 'quiero', av = h('div', { class: 'avisos' }), revisar = () => { av.textContent = e.cierra && new Date(e.cierra) < new Date(e.abre) ? 'La fecha de cierre es anterior a la de apertura.' : ''; }; revisar();
    return [
      U.si('Sale en el sitio', e.visible, (v) => { e.visible = v; g(); A.pintar(); }, estado(e)),
      h('div', { class: 'campo' }, h('span', { class: 'rotulo' }, 'Dirección para compartir'), h('div', { class: 'fila entre' }, h('code', { class: 'dir' }, direccion(e)), bt('Copiar', 'duplicar', async () => { try { await navigator.clipboard.writeText(direccion(e)); U.aviso('Dirección copiada.'); } catch (x) { U.aviso('No se pudo copiar. Selecciónala a mano.', true); } }, 'chico'))),
      U.texto('Título', e.titulo, (v) => { e.titulo = v; g(); }, { max: 140 }), U.largo('Texto', e.texto, (v) => { e.texto = v; g(); }, { alto: 3 }),
      U.lista('Club', e.club || '', [['', 'Ninguno: es para todos'], ...E.clubes.map((c) => [c.id, c.nombre])], (v) => { e.club = v || null; g(); }),
      h('div', { class: 'fila dos' }, U.texto('Abre', N.iso(e.abre), (v) => { if (v) { e.abre = v + 'T00:00:00-05:00'; revisar(); g(); } }, { tipo: 'date' }), U.texto('Cierra', N.iso(e.cierra), (v) => { e.cierra = v ? v + 'T23:59:59-05:00' : null; revisar(); g(); }, { tipo: 'date' })), av,
      h('p', { class: 'ayuda' }, 'Abre al empezar el primer día y cierra al terminar el último, hora de Colombia. Sin fecha de cierre, queda abierta.'),
      q && U.texto('¿Cuántos libros ganan?', String(e.ganan), (v) => { const n = parseInt(v, 10); if (n >= 1 && n <= 100) { e.ganan = n; g(); } }, { tipo: 'number' }),
      U.segmentos('¿Cuándo ve los resultados la comunidad?', e.resultados, [['durante', 'Mientras se vota'], ['cierre', 'Al cerrar'], ['equipo', 'Nunca: solo el equipo']], (v) => { e.resultados = v; g(); A.pintar(); }), h('p', { class: 'ayuda' }, 'Siempre con cuenta y después de votar.'),
      ...(e.resultados === 'equipo' ? [] : e.cifras ? [U.segmentos('¿Ve cuántas personas quieren cada libro?', e.cifras, [['durante', 'Mientras se vota'], ['cierre', 'Al cerrar'], ['nunca', 'No, solo el orden']], (v) => { e.cifras = v; g(); }), h('p', { class: 'ayuda' }, 'Las cifras salen cuando hayan votado 10 personas; antes se ve solo el orden. Los «No quiero» nunca se muestran: están en la pestaña Resultados.')] : [h('p', { class: 'avisos' }, 'Para mostrar cifras y corazones falta correr 09-resultados.sql en Supabase.')]),
      h('div', { class: 'aparte fila' }, bt('Duplicar', 'duplicar', () => { const y = L.copiar(e); y.id = idLibre(E, e.titulo); y.titulo += ' (copia)'; y.visible = false; delete y.creado; E.encuestas.unshift(y); E.encuesta = y.id; A.tabla('encuestas', y); A.pintar(); A.vista(); }),
        bt('Borrar', 'basura', async () => { if (await U.confirmar('¿Borrar esta encuesta?', `«${e.titulo}», todos sus votos y los datos de quienes votaron. No se puede deshacer. Los libros se quedan en la sección Libros.`, 'Borrar') && await A.borrar('encuestas', { id: e.id })) { E.encuestas = E.encuestas.filter((y) => y !== e); E.encuesta = null; A.pintar(); A.vista(); } }))
    ];
  };
  const datos = (E, A, e) => {
    const d = e.datos, g = () => A.tabla('encuestas', e), r = () => { g(); A.pintar(); };
    return [U.si('Pedir datos antes de votar', d.activo, (v) => { d.activo = v; if (v && !d.nombre && !d.cedula && !d.celular && !d.dia) Object.assign(d, { nombre: true, cedula: true, dia: true }); if (v && !(d.dias || []).length) d.dias = DIAS.slice(); r(); }, 'Sirve para conocer a quienes llegan por primera vez. No crea una cuenta.'),
      ...(d.activo ? [U.texto('Título del formulario', d.titulo || 'Antes de votar, cuéntanos quién eres.', (v) => { d.titulo = v; g(); }, { max: 120 }), U.largo('Texto', d.texto, (v) => { d.texto = v; g(); }, { alto: 2 }),
        h('div', { class: 'aparte' }, h('h2', {}, '¿Qué se pide?'), U.si('Nombre', d.nombre, (v) => { d.nombre = v; g(); }), U.si('Cédula', d.cedula, (v) => { d.cedula = v; g(); }, 'Cada cédula vota una sola vez.'), U.si('Celular', d.celular, (v) => { d.celular = v; g(); }, 'Para poder escribirles después. Sin él, solo podrás contactar a quien cree su cuenta.'), U.si('Día para reunirse', d.dia, (v) => { d.dia = v; if (v && !(d.dias || []).length) d.dias = DIAS.slice(); r(); }),
          d.dia && U.largo('Días para elegir', (d.dias || []).join('\n'), (v) => { d.dias = [...new Set(v.split('\n').map((x) => x.trim()).filter(Boolean))]; g(); }, { alto: 7, ayuda: 'Uno por línea. Puedes escribir la hora: «Jueves, 7 p. m.».' })),
        h('p', { class: 'ayuda' }, 'El formulario siempre pide autorización para guardar los datos y enlaza la política. Solo el equipo ve las cédulas.')] : [])];
  };
  const opciones = (E, A, e) => {
    const g = () => A.tabla('encuestas', e), r = () => { g(); A.pintar(); }, archivo = h('input', { type: 'file', accept: '.csv,text/csv', class: 'oculto', tabindex: -1, 'aria-hidden': 'true', onchange: () => { const f = archivo.files[0]; archivo.value = ''; if (f) importar(E, A, e, f); } });
    const libros = e.opciones.map((o) => E.libros.find((l) => l.id === o.libro)).filter(Boolean), sin = libros.filter((l) => !l.portada && !l.portada_web), fuera = libros.filter((l) => !l.portada && l.portada_web && !L.adm.esNuestra(l.portada_web));
    const copiar = bt(`Copiar ${fuera.length} portadas a nuestro sitio`, 'descarga', async () => {
      copiar.disabled = true; let n = 0, no = 0;
      for (const l of fuera) { U.aviso(`Copiando ${n + no + 1} de ${fuera.length}…`); try { const u = await L.adm.copiarPortada(l.portada_web); await L.adm.poner('libros', { id: l.id, titulo: l.titulo, portada_web: u }); l.portada_web = u; n++; } catch (x) { no++; } }
      A.pintar(); A.vista(); U.aviso(no ? `${n} copiadas. ${no} no se dejan copiar: siguen viéndose desde su página, o súbelas a mano.` : `${n} portadas copiadas.`);
    });
    if (e.tipo !== 'quiero' && !libros.length) return [U.repetir({ nombre: 'Respuestas', uno: 'respuesta', max: 40, nuevo: () => ({ id: L.id('o'), texto: '', detalle: '' }) }, e.opciones, g, (x, av) => [U.texto('Respuesta', x.texto, (v) => { x.texto = v; av(); }, { max: 140 }), U.texto('Detalle (opcional)', x.detalle, (v) => { x.detalle = v; av(); }, { max: 200 })]), h('p', { class: 'ayuda' }, 'Si ya hay votos, no cambies el sentido de una respuesta: agrega otra.'), !e.opciones.length && h('div', { class: 'aparte' }, bt('Usar libros en lugar de textos', 'album', () => elegirLibros(E, e, r)))];
    return [h('div', { class: 'fila' }, bt('Agregar libros', 'mas', () => elegirLibros(E, e, r)), bt('Importar CSV', 'subir', () => archivo.click()), archivo), h('p', { class: 'ayuda' }, 'El CSV necesita las columnas Título, Autor y Sinopsis. Cada persona ve los libros en un orden distinto.'),
      sin.length > 0 && h('p', { class: 'avisos' }, sin.length === 1 ? 'Un libro no tiene portada: sale un dibujo.' : `${sin.length} libros no tienen portada: sale un dibujo.`),
      fuera.length > 0 && h('div', { class: 'aparte' }, h('p', { class: 'ayuda' }, `${fuera.length} portadas se están viendo desde otras páginas. Si las copias, no dependes de que sigan ahí.`), copiar),
      h('ul', { class: 'libs' }, e.opciones.map((o) => { const l = E.libros.find((x) => x.id === o.libro); return l && h('li', { class: 'fila' }, h('button', { type: 'button', onclick: () => { E.libro = l.id; E.deEncuesta = true; A.ir('libros'); } }, h('span', { class: 'mini', html: L.portada(l) }), h('span', {}, h('b', {}, l.titulo), h('small', {}, l.autor))), ib('Quitar ' + l.titulo, 'basura', async () => { if (await U.confirmar('¿Quitar este libro de la encuesta?', `«${l.titulo}» deja de salir y sus votos no se cuentan. El libro se queda en la sección Libros.`, 'Quitar')) { e.opciones = e.opciones.filter((y) => y !== o); r(); } })); }))];
  };
  const colores = (E, A, e) => {
    const g = () => A.tabla('encuestas', e), c = N.colores(e), av = h('div', { class: 'avisos' });
    const revisar = () => av.replaceChildren(...[['tinta', 'fondo', 'El texto sobre el fondo'], ['suave', 'fondo', 'El texto secundario sobre el fondo'], ['tinta', 'superficie', 'El texto sobre las tarjetas'], ['e-si-t', 'e-si', '«Quiero leerlo»'], ['e-no-t', 'e-no', '«No quiero»']].filter(([x, y]) => L.contraste(c[x], c[y]) < 4.5).map(([, , t]) => h('p', {}, `${t} se lee mal. Separa más los dos colores.`)), ...(L.contraste(c['e-cor'], c.fondo) < 3 ? [h('p', {}, 'El corazón de los resultados casi no se ve sobre el fondo.')] : [])); revisar();
    return [h('p', { class: 'ayuda' }, 'Solo cambian la página de esta encuesta, con el menú incluido. Míralos en la vista previa; el corazón se ve en la pestaña Resultados.'), h('div', { class: 'seg' }, N.JUEGOS.map((j) => bt(j.nombre, null, () => { e.colores = L.copiar(j.colores); g(); A.pintar(); }))),
      h('div', { class: 'cols' }, N.CAMPOS.map(([k, t]) => h('label', {}, h('input', { type: 'color', value: c[k], oninput: (ev) => { c[k] = ev.target.value; e.colores = Object.assign({}, c); revisar(); g(); } }), t))), av];
  };
  const verPersonas = (e, t, despues) => {
    const d = e.datos || {}, cols = [['nombre', 'Nombre'], ...(d.cedula ? [['cedula', 'Cédula']] : []), ['celular', 'Celular'], ...(d.dia ? [['dia', 'Día']] : []), ['correo', 'Cuenta'], ['votos', 'Respuestas']]; let q = '';
    const tabla = h('div', { class: 'tabla-c' }), filtro = () => t.personas.filter((p) => !q || L.slug([p.nombre, p.cedula, p.correo].join(' ')).includes(L.slug(q)));
    const pintar = () => { const f = filtro(); tabla.replaceChildren(f.length ? h('table', {}, h('thead', {}, h('tr', {}, [...cols.map((c) => c[1]), ''].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, f.slice(0, 300).map((p) => h('tr', {}, cols.map(([k]) => h('td', {}, k === 'correo' ? p.correo || 'Sin cuenta' : String(p[k] === '' ? '—' : p[k]))), h('td', {}, ib('Borrar a ' + (p.nombre || 'esta persona'), 'basura', async () => { if (await U.confirmar('¿Borrar esta participación?', `${p.nombre || 'Esta persona'}: salen sus datos y sus votos de esta encuesta. No se puede deshacer.`, 'Borrar')) { try { await L.adm.quitar('encuesta_participantes', { id: p.id }); t.personas = t.personas.filter((x) => x !== p); pintar(); despues(); } catch (x) { U.aviso(x.message, true); } } })))))) : h('p', { class: 'nada' }, t.personas.length ? 'Nadie coincide con esa búsqueda.' : 'Todavía no ha votado nadie.'), f.length > 300 ? h('p', { class: 'ayuda' }, `Se ven 300 de ${f.length}. Descarga la lista para verlas todas.`) : ''); };
    const csv = () => { const cel = (x) => { x = String(x ?? ''); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }, u = URL.createObjectURL(new Blob(['\ufeff' + [[...cols.map((c) => c[1]), 'Fecha'], ...filtro().map((p) => [...cols.map(([k]) => p[k]), p.creado.slice(0, 10)])].map((f) => f.map(cel).join(',')).join('\r\n')], { type: 'text/csv' })); h('a', { href: u, download: `votantes-${e.id}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
    pintar(); const dl = dialogo('Personas que votaron', true, h('div', { class: 'fila entre' }, h('h2', {}, 'Personas que votaron'), ib('Cerrar', 'cerrar', () => dl.close())), h('p', { class: 'ayuda' }, 'Son datos personales: no compartas esta lista fuera del equipo.'), h('div', { class: 'fila filtros' }, h('div', { class: 'crece' }, U.texto('Buscar', '', (v) => { q = v; pintar(); }, { tipo: 'search' })), bt('Descargar CSV', 'descarga', csv)), tabla);
  };
  const resultados = (E, A, e) => {
    const caja = h('div', { class: 'cuerpo' }, h('p', { class: 'ayuda' }, 'Contando…')); let solo = false, dia = '', t = null; const q = e.tipo === 'quiero';
    const nombre = (o) => { const l = o.libro && E.libros.find((x) => x.id === o.libro); return l ? l.titulo : o.texto || ''; };
    const orden = (cuenta) => t.opciones.map((x) => ({ id: x.id, si: cuenta ? x.si_cuenta : x.si, no: cuenta ? x.no_cuenta : x.no })).sort((a, b) => b.si - a.si || a.no - b.no);
    const pintar = () => {
      const f = orden(solo).map((x) => Object.assign({ o: e.opciones.find((y) => y.id === x.id) }, x)).filter((x) => x.o), con = t.personas.filter((p) => p.cuenta).length, hay = f.some((x) => x.si), gana = q ? Math.min(e.ganan, f.length) : 0;
      const g1 = orden(false).slice(0, gana).map((x) => x.id).sort().join(), g2 = orden(true).slice(0, gana).map((x) => x.id).sort().join(), empate = gana && f[gana] && hay && f[gana].si === f[gana - 1].si && f[gana].no === f[gana - 1].no;
      const divide = f.filter((x) => Math.min(x.si, x.no) > 1).sort((a, b) => Math.min(b.si, b.no) - Math.min(a.si, a.no) || Math.abs(a.si - a.no) - Math.abs(b.si - b.no))[0];
      // Por libro ganador, qué días prefieren quienes lo quieren leer
      const porLibro = !q || !hay ? [] : f.slice(0, gana).map((x) => { const m = {}; t.personas.forEach((p) => { if (p.dia && (!solo || p.cuenta) && (p.si || []).includes(x.id)) m[p.dia] = (m[p.dia] || 0) + 1; }); return [nombre(x.o), Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 3)]; }).filter((x) => x[1].length);
      const fechas = {}, fs = []; t.personas.forEach((p) => { const k = N.iso(p.creado); fechas[k] = (fechas[k] || 0) + 1; });
      if (t.personas.length) { const k = Object.keys(fechas).sort(), fin = [k[k.length - 1], N.iso(N.fase(e) === 'cerrada' ? e.cierra : new Date())].sort()[1]; for (let d = new Date(k[0] + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= fin; d.setUTCDate(d.getUTCDate() + 1)) { const x = d.toISOString().slice(0, 10); fs.push([x, fechas[x] || 0]); } }
      const uf = fs.slice(-21), mf = Math.max(1, ...uf.map((x) => x[1]));
      const dias = {}; t.personas.forEach((p) => { if (p.dia) dias[p.dia] = (dias[p.dia] || 0) + 1; }); const od = Object.entries(dias).sort((a, b) => b[1] - a[1]);
      // Libros por día: la misma cuenta, solo con quienes eligieron ese día
      const conDia = od.length > 0 && t.personas.every((p) => p.no); if (!conDia || !dias[dia]) dia = '';
      const grupo = dia ? t.personas.filter((p) => p.dia === dia && (!solo || p.cuenta)) : [], orDia = [...new Set([...((e.datos || {}).dias || []), ...od.map((x) => x[0])])];
      const fl = !dia ? f : f.map((x) => ({ o: x.o, si: grupo.filter((p) => p.si.includes(x.o.id)).length, no: grupo.filter((p) => p.no.includes(x.o.id)).length })).sort((a, b) => b.si - a.si || a.no - b.no), ml = Math.max(1, ...fl.map((x) => x.si + x.no));
      caja.replaceChildren(...[h('div', { class: 'cifras-e' }, h('div', {}, h('b', {}, String(t.personas.length)), t.personas.length === 1 ? 'persona' : 'personas'), h('div', {}, h('b', {}, String(con)), 'con cuenta'), h('div', {}, h('b', {}, String(t.personas.length - con)), 'sin cuenta')),
        h('div', { class: 'fila' }, bt('Ver personas', 'gente', () => verPersonas(e, t, cargar)), bt('Actualizar', 'reloj', cargar)),
        od.length > 0 && h('div', { class: 'aparte' }, h('h2', {}, 'Día para reunirse'), h('div', { class: 'barras' }, od.map(([d, n]) => h('div', { class: 'barra corta-b' }, h('span', {}, d), h('i', { style: `width:${(n / od[0][1]) * 100}%` }), h('em', {}, String(n)))))),
        porLibro.length > 0 && h('div', { class: 'aparte' }, h('h2', {}, 'Qué día prefieren para cada ganador'), h('ul', { class: 'dias-g' }, porLibro.map(([l, d]) => h('li', {}, h('b', {}, l), h('span', {}, d.map(([k, n]) => `${k} (${n})`).join(', ')))))),
        uf.length > 1 && h('div', { class: 'aparte' }, h('h2', {}, 'Personas por día'), h('ol', { class: 'por-dia' }, uf.map(([k, n]) => h('li', { title: `${N.dia(k + 'T12:00:00-05:00')}: ${n}` }, h('em', {}, String(n)), h('i', { style: `height:${(n / mf) * 90}px` }), h('small', {}, String(+k.slice(8))))))),
        h('div', { class: 'aparte' }, h('h2', {}, q ? 'Libros' : 'Respuestas'), q && divide && h('p', { class: 'ayuda' }, `El que más divide: «${nombre(divide.o)}». ${divide.si} lo quieren y ${divide.no} no. Puede dar buena conversación.`), U.si('Contar solo los votos con cuenta', solo, (v) => { solo = v; pintar(); }), q && hay && con > 0 && g1 !== g2 && h('p', { class: 'avisos' }, 'Ojo: los ganadores cambian si solo cuentas los votos con cuenta. Revísalo antes de anunciar.'), empate && h('p', { class: 'avisos' }, `Hay un empate en el puesto ${gana}. Decidan ustedes cuál entra.`),
          conDia && U.segmentos(q ? 'Libros por día' : 'Respuestas por día', dia, [['', 'Todos'], ...orDia.map((d) => [d, `${d} (${dias[d] || 0})`])], (v) => { dia = v; const y = caja.closest('.panel'), s = y && y.scrollTop; pintar(); if (y) y.scrollTop = s; const m = caja.querySelector('.seg input:checked'); if (m) m.focus({ preventScroll: true }); }),
          dia && h('p', { class: 'ayuda' }, grupo.length ? `Solo cuentan ${grupo.length === 1 ? 'la persona que eligió' : `las ${grupo.length} personas que eligieron`} «${dia}»${solo ? ' y tienen cuenta' : ''}. Los ganadores salen de «Todos».` : `Nadie${solo ? ' con cuenta' : ''} ha elegido «${dia}».`),
          h('ol', { class: 'res' }, fl.map((x, i) => h('li', { class: gana && i === gana ? 'corte' : '' }, h('span', { class: 'res-n' }, String(i + 1)), h('div', {}, h('b', {}, nombre(x.o)), h('div', { class: 'res-b', 'aria-hidden': 'true' }, h('i', { style: `width:${(x.si / ml) * 100}%` }), q && h('i', { class: 'no', style: `width:${(x.no / ml) * 100}%` })), h('small', {}, q ? `${x.si} quieren, ${x.no} no` : `${x.si} ${x.si === 1 ? 'voto' : 'votos'}`)))))),
        q && hay && h('div', { class: 'aparte' }, h('h2', {}, 'Cuando cierre'), h('p', { class: 'ayuda' }, e.club ? `Los ${gana} ganadores pasan al club como «Lo vamos a leer».` : 'Elige un club en la pestaña General para poder pasarle los ganadores.'), e.club && bt(`Pasar los ${gana} ganadores al club`, 'album', async () => {
          const v = f.slice(0, gana), abierta = N.fase(e) === 'abierta'; if (!await U.confirmar('¿Pasar los ganadores al club?', `${abierta ? 'La votación sigue abierta y esto puede cambiar. ' : ''}Van a salir como próximas lecturas: ${v.map((x) => nombre(x.o)).join(', ')}.`, 'Pasar')) return;
          v.forEach((x, i) => { if (!E.lecturas.some((y) => y.libro === x.o.libro && y.club === e.club && y.estado !== 'leido')) { const r = L.nuevaLectura(E, { libro: x.o.libro, club: e.club, estado: 'proximo', orden: i }); E.lecturas.push(r); A.tabla('lecturas', r); } }); U.aviso('Listo. El orden y las fechas se ponen en cada libro.');
        }))].filter(Boolean));
    };
    const cargar = async () => { try { t = await L.adm.tablero(e.id); pintar(); } catch (x) { caja.replaceChildren(h('p', { class: 'avisos' }, x.message)); } };
    cargar(); return [caja];
  };

  /* ---------- La sección ---------- */
  const idLibre = (E, t) => { const b = (L.slug(t) || 'encuesta').slice(0, 50); let id = b, n = 2; while (E.encuestas.some((x) => x.id === id)) id = `${b}-${n++}`; return id; };
  const nueva = (E, A) => {
    const t = h('input', { type: 'text', maxlength: 140, id: 'ne' }); let tipo = 'quiero';
    const d = dialogo('Encuesta nueva', false, h('form', { class: 'cuerpo', novalidate: true, onsubmit: (ev) => {
      ev.preventDefault(); const titulo = t.value.trim(); if (!titulo) { t.focus(); return; }
      const hoy = N.iso(new Date()), e = { id: idLibre(E, titulo), tipo, titulo, texto: '', club: null, abre: hoy + 'T00:00:00-05:00', cierra: null, ganan: tipo === 'quiero' ? 6 : 1, resultados: 'durante', datos: { activo: false, nombre: true, cedula: true, celular: false, dia: true, dias: DIAS.slice() }, colores: {}, opciones: [], visible: false };
      E.encuestas.unshift(e); E.encuesta = e.id; E.pestE = 'opciones'; A.tabla('encuestas', e); d.close(); A.pintar(); A.vista();
    } }, h('h2', {}, 'Encuesta nueva'), h('div', { class: 'campo' }, h('label', { for: 'ne' }, 'Pregunta o título'), t), h('fieldset', { class: 'campo tipos' }, h('legend', {}, 'Tipo'), Object.entries(N.TIPOS).map(([k, [n, q]]) => h('label', {}, h('input', { type: 'radio', name: 'te', checked: k === tipo, onchange: () => { tipo = k; } }), h('span', {}, h('b', {}, n), h('small', {}, q))))), h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), h('button', { class: 'bt fuerte' }, 'Crear'))));
  };
  S.encuestas = { nombre: 'Encuestas', icono: 'voto', dibujar(E, A) {
    if (E.sinEncuestas) return [cabeza('Encuestas'), h('p', { class: 'avisos' }, 'Falta correr 07-encuestas.sql en Supabase. Los pasos están en GUIA-ENCUESTAS.md.')];
    const e = E.encuestas.find((x) => x.id === E.encuesta);
    if (!e) return [cabeza('Encuestas', 'Lo que cambies aquí sale en el sitio de una, sin publicar.', bt('Nueva', 'mas', () => nueva(E, A), 'fuerte')),
      h('ul', { class: 'libs' }, E.encuestas.map((x) => h('li', {}, h('button', { type: 'button', onclick: () => { E.encuesta = x.id; E.pestE = 'general'; A.pintar(); A.vista(); } }, ic('voto', 24), h('span', {}, h('b', {}, x.titulo), h('small', {}, estado(x)), h('small', {}, `${N.TIPOS[x.tipo][0]}, ${x.opciones.length} opciones`)))))), !E.encuestas.length && h('p', { class: 'nada' }, 'Todavía no hay encuestas. Crea la primera.'), h('p', { class: 'ayuda' }, 'La invitación del inicio es el bloque «Encuestas abiertas»: se ordena u oculta en Páginas.')];
    const pest = [['general', 'General'], ['datos', 'Datos'], ['opciones', e.tipo === 'quiero' ? 'Libros' : 'Respuestas'], ['colores', 'Colores'], ['resultados', 'Resultados']];
    return [h('div', { class: 'volver' }, bt('Todas las encuestas', 'chevIzq', () => { E.encuesta = null; A.pintar(); A.vista(); }, 'plano')), cabeza(e.titulo || 'Encuesta', estado(e)),
      h('div', { class: 'pest pest-e', role: 'tablist' }, pest.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(E.pestE === k), onclick: () => { E.pestE = k; A.pintar(); A.vista(); } }, t))),
      h('div', { class: 'cuerpo' }, ...({ general, datos, opciones, colores, resultados })[E.pestE](E, A, e))];
  } };
  // En el menú va después de Libros y Biblioteca
  const o = Object.entries(S), i = o.findIndex(([k]) => k === 'encuestas'), [x] = o.splice(i, 1); o.splice(o.findIndex(([k]) => k === 'biblioteca') + 1, 0, x); o.forEach(([k]) => delete S[k]); o.forEach(([k, v]) => { S[k] = v; });
})();
