/* Libros (el catálogo único) y Biblioteca (géneros, temas y estantes).
   Lo que se cambia aquí se guarda de una, sin publicar. */
(function () {
  const L = window.LMA, U = L.ui, S = L.secciones, { h, ic, bt, ib } = U;
  const cabeza = (t, p, ...mas) => h('header', { class: 'pn-cab' }, h('div', {}, h('h1', {}, t), p && h('p', {}, p)), ...mas);
  const ESTADO = { proximo: 'Lo vamos a leer', leyendo: 'Lo estamos leyendo', leido: 'Ya lo leímos' };
  const CORTO = { proximo: 'próximo', leyendo: 'leyendo', leido: 'leído' };
  const falta = () => h('p', { class: 'avisos' }, 'Falta correr 13-biblioteca.sql en Supabase. Mientras tanto no se guardan fechas, géneros ni datos de la edición. Los pasos están en GUIA-BIBLIOTECA.md.');
  const clave = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  L.nuevaLectura = (E, o) => Object.assign(E.sinBiblioteca ? { cuando: '', orden: 0 } : { id: clave('lec'), cuando: '', orden: 0, mes: '', grupo: null }, o);
  const orden = (a, b) => (b.mes || '').localeCompare(a.mes || '');
  const dialogo = (nombre, ...hijos) => { const d = h('dialog', { class: 'dialogo ancho', 'aria-label': nombre }, ...hijos); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; };
  const fila = (l, detalle, fn) => h('button', { type: 'button', onclick: fn }, h('span', { class: 'mini', html: L.portada(l) }), h('span', {}, h('b', {}, l.titulo), h('small', {}, l.autor), detalle && h('small', {}, detalle)));

  /* ---------- Escoger varios libros, en orden ---------- */
  const varios = (E, titulo, ids, guardar, candidatos) => {
    const caja = h('div', { class: 'campo' }), pintar = () => {
      const l = ids.map((id) => E.libros.find((x) => x.id === id)).filter(Boolean), mover = (i, d) => { const id = ids.indexOf(l[i].id), o = ids.indexOf(l[i + d].id); [ids[id], ids[o]] = [ids[o], ids[id]]; guardar(); pintar(); };
      caja.replaceChildren(h('span', { class: 'rotulo' }, titulo), h('ul', { class: 'libs' }, l.map((x, i) => h('li', { class: 'fila' }, h('span', { class: 'crece' }, x.titulo), ib('Subir ' + x.titulo, 'arriba', () => mover(i, -1), { disabled: i === 0 }), ib('Bajar ' + x.titulo, 'abajo', () => mover(i, 1), { disabled: i === l.length - 1 }), ib('Quitar ' + x.titulo, 'cerrar', () => { ids.splice(ids.indexOf(x.id), 1); guardar(); pintar(); })))), bt('Agregar libros', 'mas', abrir));
    };
    const abrir = () => {
      const lista = h('ul', { class: 'libs' }), ver = (q = '') => { const f = L.slug(q); lista.replaceChildren(...candidatos().filter((x) => !ids.includes(x.id) && (!f || L.slug(x.titulo + ' ' + x.autor).includes(f))).map((x) => h('li', {}, fila(x, '', (ev) => { ids.push(x.id); guardar(); pintar(); ev.currentTarget.parentNode.remove(); })))); }; ver();
      const d = dialogo(titulo, h('div', { class: 'fila entre' }, h('h2', {}, titulo), bt('Listo', null, () => d.close(), 'fuerte')), U.texto('Buscar', '', ver, { tipo: 'search' }), lista);
    };
    pintar(); return caja;
  };
  const publicos = (E) => E.libros.filter((l) => E.lecturas.some((x) => x.libro === l.id && x.estado !== 'proximo')).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));

  /* ---------- Las lecturas de un libro ---------- */
  const lecturas = (E, A, x) => {
    const mias = E.lecturas.filter((r) => r.libro === x.id).sort(orden), hoy = new Date().getFullYear();
    const agregar = (o) => { const c = o.club || (E.clubes.find((y) => !mias.some((r) => r.club === y.id)) || E.clubes[0] || {}).id; if (!c) return; const r = L.nuevaLectura(E, Object.assign({ libro: x.id, club: c, estado: 'leido' }, o)); E.lecturas.unshift(r); A.tabla('lecturas', r); E.lecturaN = r.id; A.pintar(); };
    return h('div', { class: 'aparte' }, h('h2', {}, 'Lecturas'), h('p', { class: 'ayuda' }, mias.length ? 'Si el libro se vuelve a leer, agrega otra lectura: el libro no se repite y en su ficha salen todas las fechas.' : 'Sin lecturas, este libro no sale en el sitio. Puede estar en una encuesta.'),
      mias.map((r) => {
        const g = () => A.tabla('lecturas', r), c = E.clubes.find((y) => y.id === r.club) || {}, [anio, mes] = (r.mes || '').split('-'), poner = (a, m) => { r.mes = a ? a + (m ? '-' + m : '') : ''; g(); A.pintar(); };
        const anios = []; for (let i = hoy + 1; i >= Math.min(2015, +anio || 9999); i--) anios.push([String(i), String(i)]); const grupos = E.gruposClub.filter((y) => y.club === r.club && (y.activo || y.id === r.grupo));
        const resumen = `${c.nombre || 'Club'}, ${CORTO[r.estado]}${L.cuandoLeido(r) ? ': ' + L.cuandoLeido(r) : r.estado === 'leido' ? ', sin fecha' : ''}`;
        return h('details', { class: 'lect', open: mias.length === 1 || E.lecturaN === r.id, ontoggle: (ev) => { if (ev.target.open) E.lecturaN = r.id; } }, h('summary', {}, resumen), h('div', { class: 'cuerpo' },
          h('div', { class: 'fila dos' }, U.lista('Club', r.club, E.clubes.map((y) => [y.id, y.nombre]), (v) => { r.club = v; r.grupo = null; g(); A.pintar(); }), U.lista('Estado', r.estado, Object.entries(ESTADO), (v) => { r.estado = v; g(); A.pintar(); })),
          !E.sinBiblioteca && h('div', { class: 'fila dos' }, U.lista('Mes', mes || '', [['', 'Sin mes'], ...Array.from({ length: 12 }, (_, i) => { const m = String(i + 1).padStart(2, '0'); return [m, L.mesLargo('2000-' + m).split(' ')[0]]; })], (v) => poner(anio || (v ? String(hoy) : ''), v)), U.lista('Año', anio || '', [['', 'Sin año'], ...anios], (v) => poner(v, mes))),
          !E.sinBiblioteca && grupos.length > 0 && U.lista('Grupo', r.grupo || '', [['', 'Todo el club'], ...grupos.map((y) => [y.id, y.nombre])], (v) => { r.grupo = v || null; g(); }),
          U.texto('Nota', r.cuando, (v) => { r.cuando = v; g(); }, { max: 60, ejemplo: 'con la autora invitada', ayuda: 'Sale junto a la fecha. Puede quedar vacía.' }),
          h('div', { class: 'fila fin' }, bt('Quitar esta lectura', 'basura', async () => { if (await U.confirmar('¿Quitar esta lectura?', `${resumen}. El libro y sus otras lecturas se conservan.`, 'Quitar') && await A.borrar('lecturas', E.sinBiblioteca ? { libro: r.libro, club: r.club } : { id: r.id })) { E.lecturas = E.lecturas.filter((y) => y !== r); A.pintar(); A.vista(); } }))));
      }),
      h('div', { class: 'fila envuelve' }, (!E.sinBiblioteca || E.clubes.some((c) => !mias.some((r) => r.club === c.id))) && bt(mias.length ? 'Agregar otra lectura' : 'Agregar una lectura', 'mas', () => agregar({}))));
  };

  /* ---------- Libros ---------- */
  const FILTROS = [['', 'Todos'], ['bib', 'En la Biblioteca'], ['prox', 'Por leer'], ['enc', 'Candidatos de encuesta'], ['sin', 'Sin usar'], ['fecha', 'Leídos sin fecha'], ['falta', 'Con datos por completar']];
  const pasa = (E, l, f) => {
    const r = E.lecturas.filter((x) => x.libro === l.id), en = r.some((x) => x.estado !== 'proximo'), enc = E.encuestas.some((e) => e.opciones.some((o) => o.libro === l.id));
    return !f || (f === 'bib' ? en : f === 'prox' ? r.some((x) => x.estado === 'proximo') : f === 'enc' ? enc : f === 'sin' ? !r.length && !enc : f === 'fecha' ? r.some((x) => x.estado === 'leido' && !x.mes) : en && faltan(l).length > 0);
  };
  const faltan = (l) => [!l.portada && !l.portada_web && 'portada', !l.sinopsis && 'sinopsis', !l.editorial && 'editorial', !l.anio && 'año', !l.paginas && 'páginas', !l.isbn && 'ISBN', !l.pais && 'país', !(l.categorias || []).length && 'géneros y temas'].filter(Boolean);

  S.libros.dibujar = (E, A) => {
    const x = E.libros.find((y) => y.id === E.libro);
    if (x) {
      const g = () => A.tabla('libros', x), mu = h('div', { class: 'mu-port' }), ver = () => { mu.innerHTML = L.portada(x); }; ver();
      const t = (k, nombre, o) => U.texto(nombre, x[k], (v) => { x[k] = v; g(); }, o), num = (k, nombre, min, max) => U.texto(nombre, x[k] == null ? '' : String(x[k]), (v) => { const n = parseInt(v, 10); if (!v.trim()) x[k] = null; else if (n >= min && n <= max) x[k] = n; else return; g(); }, { tipo: 'number', max: 6 });
      const chips = (tipo, nombre) => { const c = E.categorias.filter((y) => y.tipo === tipo); return c.length > 0 && h('fieldset', { class: 'campo' }, h('legend', {}, nombre), h('div', { class: 'cats' }, c.map((y) => h('label', {}, h('input', { type: 'checkbox', checked: x.categorias.includes(y.id), onchange: (ev) => { x.categorias = ev.target.checked ? [...x.categorias, y.id] : x.categorias.filter((z) => z !== y.id); g(); } }), h('span', {}, y.nombre))))); };
      const f = E.sinBiblioteca ? [] : faltan(x), volver = () => { E.libro = null; E.lecturaN = null; };
      return [h('div', { class: 'volver' }, E.deEncuesta ? bt('Volver a la encuesta', 'chevIzq', () => { volver(); E.deEncuesta = false; A.ir('encuestas'); }, 'plano') : bt('Todos los libros', 'chevIzq', () => { volver(); A.pintar(); A.vista(); }, 'plano')), cabeza(x.titulo, 'Los cambios salen en el sitio de una, sin publicar.'), E.sinBiblioteca && falta(), f.length > 0 && h('p', { class: 'ayuda' }, `Por completar: ${f.join(', ')}. Lo que esté vacío no sale en la ficha.`), mu,
        U.texto('Título', x.titulo, (v) => { if (v.trim()) { x.titulo = v; ver(); g(); } }), U.texto('Autor o autora', x.autor, (v) => { x.autor = v; ver(); g(); }),
        lecturas(E, A, x),
        h('div', { class: 'aparte' }, h('h2', {}, 'Portada'), U.imagen('Portada', x.portada, (v) => { x.portada = v; ver(); g(); }, { carpeta: 'portadas', maximo: 1100, ayuda: 'Vertical. La que subas aquí siempre manda sobre la de internet.' }), S.portadaWeb(x, () => { ver(); g(); A.pintar(); }),
          !x.portada && !x.portada_web && h('div', { class: 'fila' }, U.lista('Color del dibujo', String((x.arte || {}).tono ?? 0), L.tonosPortada.map((z, i) => [String(i), ['Rosa', 'Verde', 'Amarillo', 'Azul', 'Coral', 'Lila', 'Arena', 'Menta'][i]]), (v) => { x.arte = Object.assign({}, x.arte, { tono: +v }); ver(); g(); }), U.lista('Dibujo', (x.arte || {}).forma || 'sol', L.formasPortada.map((z) => [z, { sol: 'Sol', luna: 'Luna', ojo: 'Ojo', hoja: 'Hoja', rombo: 'Rombo', aves: 'Aves', dos: 'Dos círculos', rayas: 'Rayas' }[z]]), (v) => { x.arte = Object.assign({}, x.arte, { forma: v }); ver(); g(); }))),
        h('div', { class: 'aparte' }, h('h2', {}, 'De qué se trata'), U.largo('Sinopsis', x.sinopsis, (v) => { x.sinopsis = v; g(); }, { alto: 6 }), U.largo('Un dato del libro o de quien lo escribió', x.dato, (v) => { x.dato = v; g(); }, { alto: 2 }), !E.sinBiblioteca && U.largo('Avisos de contenido', x.avisos, (v) => { x.avisos = v; g(); }, { alto: 2, ayuda: 'Por ejemplo, violencia o suicidio. En la ficha salen plegados.' }), !E.sinBiblioteca && chips('genero', 'Géneros'), !E.sinBiblioteca && chips('tema', 'Temas')),
        !E.sinBiblioteca && h('details', { class: 'aparte' }, h('summary', {}, 'La edición'), t('editorial', 'Editorial', { max: 120 }), h('div', { class: 'fila dos' }, num('anio', 'Año', 1400, 2200), num('paginas', 'Páginas', 1, 20000)), t('isbn', 'ISBN', { max: 20 }), t('pais', 'País del autor o la autora', { max: 60 }), t('primera', 'Primera publicación', { max: 20 }), t('original', 'Título original', { max: 200 }), t('traduccion', 'Traducción', { max: 120 })),
        !E.sinBiblioteca && h('details', { class: 'aparte' }, h('summary', {}, 'Si te gustó este'), h('p', { class: 'ayuda' }, 'Si no escoges ninguno, el sitio muestra los que comparten más temas con este.'), varios(E, 'Libros parecidos', x.afines, g, () => publicos(E).filter((y) => y.id !== x.id))),
        bt('Borrar este libro', 'basura', async () => { if (await U.confirmar('¿Borrar este libro?', `«${x.titulo}» y todas sus lecturas salen del sitio, junto con lo que las personas guardaron de él: estrellas y reseñas. No se puede deshacer.`, 'Borrar')) { if (await A.borrar('libros', { id: x.id })) { E.libros = E.libros.filter((y) => y !== x); E.lecturas = E.lecturas.filter((y) => y.libro !== x.id); volver(); A.pintar(); A.vista(); } } })];
    }
    const lista = h('ul', { class: 'libs' }), n = h('p', { class: 'ayuda', role: 'status' }), pintar = () => {
      const q = L.slug(E.buscaL || ''), l = E.libros.filter((y) => pasa(E, y, E.filtroL) && (!q || L.slug(y.titulo + ' ' + y.autor).includes(q)));
      n.textContent = `${l.length} ${l.length === 1 ? 'libro' : 'libros'}`;
      lista.replaceChildren(...l.map((y) => h('li', {}, fila(y, E.filtroL === 'falta' ? 'Falta: ' + faltan(y).join(', ') : E.lecturas.filter((r) => r.libro === y.id).sort(orden).map((r) => `${(E.clubes.find((c) => c.id === r.club) || {}).nombre}: ${CORTO[r.estado]}${L.cuandoLeido(r) ? ', ' + L.cuandoLeido(r) : ''}`).join(' · ') || (pasa(E, y, 'enc') ? 'Candidato de encuesta' : 'Sin usar: no sale en el sitio'), () => { E.libro = y.id; A.pintar(); A.vista(); }))));
    }; pintar();
    const nuevo = () => { const y = { id: clave('libro'), titulo: 'Título del libro', autor: '', sinopsis: '', dato: '', portada: '', portada_web: '', arte: { tono: E.libros.length % 8, forma: 'sol' } }; if (!E.sinBiblioteca) Object.assign(y, { editorial: '', anio: null, paginas: null, isbn: '', pais: '', primera: '', original: '', traduccion: '', avisos: '', categorias: [], afines: [] }); E.libros.unshift(y); E.libro = y.id; A.tabla('libros', y); A.pintar(); };
    return [cabeza('Libros', 'Todos los libros, leídos o no. En la Biblioteca salen los que ya se leyeron y los que se están leyendo.', bt('Libro nuevo', 'mas', nuevo, 'fuerte')), E.sinBiblioteca && falta(),
      U.lista('Mostrar', E.filtroL || '', FILTROS, (v) => { E.filtroL = v; pintar(); }), U.texto('Buscar', E.buscaL, (v) => { E.buscaL = v; pintar(); }, { tipo: 'search' }), n, lista];
  };

  /* ---------- Biblioteca: géneros, temas y estantes ---------- */
  const categorias = (E, A, tipo) => {
    const uno = tipo === 'genero' ? 'género' : 'tema', l = E.categorias.filter((x) => x.tipo === tipo).sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es')), usa = (x) => E.libros.filter((y) => (y.categorias || []).includes(x.id));
    const quitar = (x, por) => usa(x).forEach((y) => { y.categorias = [...new Set(y.categorias.flatMap((z) => (z === x.id ? (por ? [por] : []) : [z])))]; A.tabla('libros', y); });
    const fuera = async (x) => { if (await A.borrar('categorias', { id: x.id })) { E.categorias = E.categorias.filter((y) => y !== x); A.pintar(); A.vista(); } };
    const mover = (i, d) => { const [x] = l.splice(i, 1); l.splice(i + d, 0, x); l.forEach((y, j) => { if (y.orden !== j + 1) { y.orden = j + 1; A.tabla('categorias', y); } }); A.pintar(); };
    return [h('div', { class: 'rep' }, l.map((x, i) => { const n = usa(x).length; return h('details', { open: E.catN === x.id }, h('summary', {}, h('span', {}, x.nombre, h('small', { class: 'cuantos' }, x.visible ? ` ${n}` : ' oculto')), h('span', { class: 'fila' }, ib('Subir ' + x.nombre, 'arriba', (e) => { e.preventDefault(); mover(i, -1); }, { disabled: i === 0 }), ib('Bajar ' + x.nombre, 'abajo', (e) => { e.preventDefault(); mover(i, 1); }, { disabled: i === l.length - 1 }))),
      h('div', { class: 'rep-c' }, U.texto('Nombre', x.nombre, (v) => { if (v.trim()) { x.nombre = v.trim(); A.tabla('categorias', x); } }, { max: 60 }), U.si('Sale en los filtros', x.visible, (v) => { x.visible = v; A.tabla('categorias', x); }),
        l.length > 1 && U.lista('Unir con otro', '', [['', 'Elegir…'], ...l.filter((y) => y !== x).map((y) => [y.id, y.nombre])], async (v) => { const o = l.find((y) => y.id === v); if (o && await U.confirmar(`¿Unir «${x.nombre}» con «${o.nombre}»?`, `${n === 1 ? 'Su libro pasa' : `Sus ${n} libros pasan`} a «${o.nombre}», y «${x.nombre}» desaparece.`, 'Unir')) { quitar(x, o.id); fuera(x); } else A.pintar(); }),
        h('div', { class: 'fila fin' }, bt('Borrar', 'basura', async () => { if (await U.confirmar(`¿Borrar «${x.nombre}»?`, n ? `${n === 1 ? 'Un libro lo tiene y queda' : `${n} libros lo tienen y quedan`} sin este ${uno}. Los libros no se borran.` : 'Ningún libro lo tiene.', 'Borrar')) { quitar(x); fuera(x); } })))); })),
      bt('Agregar ' + uno, 'mas', () => { const x = { id: clave(tipo === 'genero' ? 'g' : 't'), tipo, nombre: uno === 'tema' ? 'Tema nuevo' : 'Género nuevo', orden: l.length + 1, visible: true }; E.categorias.push(x); E.catN = x.id; A.tabla('categorias', x); A.pintar(); }, 'ancho')];
  };
  const estantes = (E, A) => {
    const l = E.estantes.sort((a, b) => a.orden - b.orden), paises = [...new Set(publicos(E).map((x) => x.pais).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    const reglas = [['libros', 'Los libros que yo escoja'], ['ext:corto', 'Cortos: menos de 160 páginas'], ['ext:medio', 'Medianos: de 160 a 320 páginas'], ['ext:largo', 'Largos: más de 320 páginas'], ['orden:pais', 'Todos, ordenados por país'], ...E.clubes.map((c) => ['club:' + c.id, 'Club: ' + c.nombre]), ...E.categorias.map((c) => ['cat:' + c.id, (c.tipo === 'genero' ? 'Género: ' : 'Tema: ') + c.nombre]), ...paises.map((p) => ['pais:' + p, 'País: ' + p])];
    const mover = (i, d) => { const [x] = l.splice(i, 1); l.splice(i + d, 0, x); l.forEach((y, j) => { if (y.orden !== j + 1) { y.orden = j + 1; A.tabla('estantes', y); } }); A.pintar(); };
    return [h('p', { class: 'ayuda' }, 'Son las tarjetas de arriba. Al tocar una se ven sus libros. Las que queden sin libros no salen.'), h('div', { class: 'rep' }, l.map((x, i) => { const g = () => A.tabla('estantes', x); return h('details', { open: E.catN === x.id }, h('summary', {}, h('span', {}, x.nombre, !x.visible && h('small', { class: 'cuantos' }, ' oculto')), h('span', { class: 'fila' }, ib('Subir ' + x.nombre, 'arriba', (e) => { e.preventDefault(); mover(i, -1); }, { disabled: i === 0 }), ib('Bajar ' + x.nombre, 'abajo', (e) => { e.preventDefault(); mover(i, 1); }, { disabled: i === l.length - 1 }))),
      h('div', { class: 'rep-c' }, U.texto('Nombre', x.nombre, (v) => { if (v.trim()) { x.nombre = v; g(); } }, { max: 60 }), U.lista('¿Qué libros trae?', x.regla, reglas, (v) => { x.regla = v; E.catN = x.id; g(); A.pintar(); }), x.regla === 'libros' && varios(E, 'Libros del estante', x.libros, g, () => publicos(E)), U.si('Sale en el sitio', x.visible, (v) => { x.visible = v; g(); }),
        h('div', { class: 'fila fin' }, bt('Borrar', 'basura', async () => { if (await U.confirmar(`¿Borrar «${x.nombre}»?`, 'Los libros no se borran.', 'Borrar') && await A.borrar('estantes', { id: x.id })) { E.estantes = E.estantes.filter((y) => y !== x); A.pintar(); A.vista(); } })))); })),
      bt('Agregar estante', 'mas', () => { const x = { id: clave('est'), nombre: 'Estante nuevo', regla: 'libros', libros: [], orden: l.length + 1, visible: true }; E.estantes.push(x); E.catN = x.id; A.tabla('estantes', x); A.pintar(); }, 'ancho')];
  };
  /* Reseñas: salen de inmediato; aquí se ocultan, se devuelven o se borran */
  const MOTIVO = { ofensa: 'ofende a alguien', final: 'cuenta el final', publicidad: 'es publicidad', otro: 'otro motivo' };
  const resenas = (E, A) => {
    const caja = h('div', { class: 'cuerpo' }, h('p', { class: 'ayuda' }, 'Abriendo…')); let t = null;
    const titulo = (id) => (E.libros.find((x) => x.id === id) || {}).titulo || id, ver = (id) => { E.libro = id; A.ir('libros'); };
    const mod = async (r, a, dicho) => { try { await L.adm.rpc('resena_moderar', { p_clave: r.clave, p_accion: a }); U.aviso(dicho); await cargar(); } catch (x) { U.aviso(x.message, true); } };
    const pintar = () => {
      const f = E.filtroR || '', marcadas = t.resenas.filter((r) => r.oculta || r.reportes.length), l = f ? marcadas : t.resenas;
      caja.replaceChildren(...[h('p', { class: 'ayuda' }, `${t.personas} ${t.personas === 1 ? 'persona lleva' : 'personas llevan'} su biblioteca, con ${t.leidos} ${t.leidos === 1 ? 'libro leído' : 'libros leídos'}. Con tres reportes de personas distintas, una reseña se oculta sola hasta que la revisen.`),
        t.resenas.length > 0 && U.segmentos('Mostrar', f, [['', `Todas (${t.resenas.length})`], ['rep', `Por revisar (${marcadas.length})`]], (v) => { E.filtroR = v; pintar(); }),
        l.length ? h('ul', { class: 'rese' }, l.map((r) => { const n = {}; r.reportes.forEach((m) => { n[m] = (n[m] || 0) + 1; }); return h('li', {}, h('p', {}, h('b', {}, r.nombre), ' sobre ', h('button', { type: 'button', class: 'nom', onclick: () => ver(r.libro) }, titulo(r.libro))), h('p', { class: 'ayuda' }, `${String(r.nota).replace('.', ',')} de 5 · ${new Date(r.fecha).toLocaleDateString('es-CO', { dateStyle: 'long' })}${r.final ? ' · cuenta el final' : ''}`), r.oculta && h('p', { class: 'avisos' }, 'Oculta: solo la ve quien la escribió.'), r.reportes.length > 0 && h('p', { class: 'avisos' }, `${r.reportes.length === 1 ? 'Un reporte' : r.reportes.length + ' reportes'}: ${Object.entries(n).map(([k, c]) => MOTIVO[k] + (c > 1 ? ` (${c})` : '')).join(', ')}.`), h('p', { class: 'rese-t' }, r.texto),
          h('div', { class: 'fila envuelve' }, r.oculta || r.reportes.length ? bt(r.oculta ? 'Volver a mostrarla' : 'Está bien', 'check', () => mod(r, 'mostrar', 'Se ve en el sitio y sus reportes quedaron resueltos.')) : null, !r.oculta && bt('Ocultar', 'ojoNo', () => mod(r, 'ocultar', 'Oculta. Ya no se ve en el sitio.')), bt('Borrar', 'basura', async () => { if (await U.confirmar('¿Borrar esta reseña?', `La de ${r.nombre} sobre «${titulo(r.libro)}». Sus estrellas se quedan. No se puede deshacer.`, 'Borrar')) mod(r, 'borrar', 'Reseña borrada.'); }))); })) : h('p', {}, f ? 'No hay nada por revisar.' : 'Todavía no hay reseñas.'),
        t.quiero.length > 0 && h('div', { class: 'aparte' }, h('h2', {}, 'Los que más quieren leer'), h('ol', { class: 'quie' }, t.quiero.map(([id, n]) => h('li', {}, h('button', { type: 'button', class: 'nom', onclick: () => ver(id) }, titulo(id)), h('span', {}, `${n} ${n === 1 ? 'persona' : 'personas'}`)))))].filter(Boolean));
    };
    const cargar = async () => { try { t = await L.adm.rpc('resenas_equipo', {}); pintar(); } catch (x) { caja.replaceChildren(h('p', { class: 'avisos' }, /más reciente/.test(x.message) ? 'Falta correr 14-mis-libros.sql en Supabase.' : x.message)); } };
    cargar(); return [caja];
  };
  S.biblioteca.dibujar = (E, A) => {
    E.pestB = E.pestB || 'estantes'; const p = L.biblioteca.pagina(E.doc), b = p && p.bloques.find((x) => x.tipo === 'biblioteca');
    const pest = [['estantes', 'Estantes'], ['genero', 'Géneros'], ['tema', 'Temas'], ['resenas', 'Reseñas']], sinF = E.lecturas.filter((x) => x.estado === 'leido' && !x.mes).length;
    return [cabeza('Biblioteca', 'Lo que cambies aquí sale en el sitio de una, sin publicar.'), E.sinBiblioteca && falta(),
      h('div', { class: 'fila envuelve' }, b && bt('Textos, vistas y colores', 'paleta', () => { E.pagina = p.slug; E.bloque = b.id; E.pest = 'contenido'; E.sec = 'paginas'; A.pintar(); A.vista(true); }), !E.sinBiblioteca && sinF > 0 && bt(sinF === 1 ? 'Una lectura sin fecha' : `${sinF} lecturas sin fecha`, 'calendario', () => { E.filtroL = 'fecha'; E.buscaL = ''; E.libro = null; A.ir('libros'); })),
      !p && h('p', { class: 'avisos' }, 'Ninguna página tiene el bloque «Biblioteca». Agrégalo desde Páginas.'),
      !E.sinBiblioteca && h('div', { class: 'pest', role: 'tablist' }, pest.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(E.pestB === k), onclick: () => { E.pestB = k; E.catN = null; A.pintar(); } }, t))),
      !E.sinBiblioteca && h('div', { class: 'cuerpo' }, E.pestB === 'estantes' ? estantes(E, A) : E.pestB === 'resenas' ? resenas(E, A) : categorias(E, A, E.pestB))];
  };
})();
