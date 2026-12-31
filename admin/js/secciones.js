/* Las secciones del administrador. Cada una recibe E (el estado) y A (las
   acciones) y devuelve los elementos del panel. */
(function () {
  const L = window.LMA, U = L.ui, { h, ic, bt, ib } = U, S = (L.secciones = {});
  const cabeza = (t, p, ...mas) => h('header', { class: 'pn-cab' }, h('div', {}, h('h1', {}, t), p && h('p', {}, p)), ...mas);

  /* ---------- Páginas y bloques ---------- */
  const editorBloque = (E, A, b, esPie) => {
    const def = L.bloques[b.tipo], d = b.diseno, cambio = () => A.cambio();
    const campos = def.campos.filter((c) => !c.variantes || c.variantes.includes(d.variante));
    const pest = (id, t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(E.pest === id), onclick: () => { E.pest = id; A.pintar(); } }, t);
    return [
      h('div', { class: 'volver' }, bt(esPie ? 'Páginas' : 'Todos los bloques', 'chevIzq', () => { E.bloque = null; A.pintar(); A.vista(); }, 'plano')),
      cabeza(def.nombre, def.que), h('div', { class: 'pest', role: 'tablist' }, pest('contenido', 'Contenido'), pest('diseno', 'Diseño')),
      E.pest === 'contenido'
        ? h('div', { class: 'cuerpo' }, campos.map((c) => U.campo(c, b.contenido, cambio, E)), campos.some((c) => c.tipo === 'texto' || c.tipo === 'largo') && h('p', { class: 'ayuda' }, 'Puedes usar *cursiva*, **negrita** y [texto](https://enlace).'))
        : L.panelDiseno(E, A, b)
    ];
  };

  const agregarBloque = (E, A, p) => {
    const d = h('dialog', { class: 'dialogo ancho', 'aria-label': 'Agregar un bloque' }, h('div', { class: 'fila entre' }, h('h2', {}, 'Agregar un bloque'), ib('Cerrar', 'cerrar', () => d.close())),
      h('div', { class: 'catalogo' }, Object.values(L.bloques).filter((x) => !x.global).map((x) => h('button', { type: 'button', onclick: () => { const b = L.nuevoBloque(x.tipo, x.tipo === 'club-cabecera' ? { club: (E.clubes[0] || {}).id || '' } : {}); p.bloques.push(b); E.bloque = b.id; E.pest = 'contenido'; d.close(); A.cambio(); A.pintar(); A.vista(true); } }, ic(x.icono, 26), h('b', {}, x.nombre), h('span', {}, x.que)))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };
  const nuevaPagina = (E, A) => {
    const t = h('input', { type: 'text', maxlength: 60, id: 'np' }), d = h('dialog', { class: 'dialogo', 'aria-label': 'Página nueva' }, h('form', { method: 'dialog', onsubmit: (e) => {
      e.preventDefault(); const titulo = t.value.trim(); let s = L.slug(titulo); if (!s) { t.focus(); return; }
      while (['ingresar', 'encuesta', 'correos', 'mis-libros', 'persona', 'album'].includes(s) || E.doc.paginas.some((p) => p.slug === s)) s += '-2';
      E.doc.paginas.push({ slug: s, titulo, fija: false, bloques: [L.nuevoBloque('texto', { titulo })] }); E.pagina = s; E.bloque = null; d.close(); A.cambio(); A.pintar(); A.vista();
    } }, h('h2', {}, 'Página nueva'), h('div', { class: 'campo' }, h('label', { for: 'np' }, 'Nombre'), t), h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), h('button', { class: 'bt fuerte' }, 'Crear'))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };

  S.paginas = { nombre: 'Páginas', icono: 'inicio', dibujar(E, A) {
    if (E.bloque === 'pie') return editorBloque(E, A, E.doc.pie, true);
    const p = E.doc.paginas.find((x) => x.slug === E.pagina) || E.doc.paginas[0], b = p.bloques.find((x) => x.id === E.bloque);
    if (b) return editorBloque(E, A, b);
    const mover = (de, a) => { if (a < 0 || a >= p.bloques.length || de === a) return; const [x] = p.bloques.splice(de, 1); p.bloques.splice(a, 0, x); A.cambio(); A.pintar(); };
    let arrastra = null;
    const fila = (x, i) => {
      const def = L.bloques[x.tipo];
      const li = h('li', { class: 'bl' + (x.visible ? '' : ' no'), draggable: 'true' }, h('span', { class: 'agarre' }, ic('agarre', 18)),
        h('button', { type: 'button', class: 'bl-n', onclick: () => { E.bloque = x.id; E.pest = 'contenido'; A.pintar(); A.vista(true); } }, ic(def.icono, 20), h('span', {}, h('b', {}, def.nombre), h('small', {}, x.contenido.titulo || (def.variantes.find((v) => v.id === x.diseno.variante) || {}).nombre || ''))),
        ib('Subir ' + def.nombre, 'arriba', () => mover(i, i - 1), { disabled: i === 0 }), ib('Bajar ' + def.nombre, 'abajo', () => mover(i, i + 1), { disabled: i === p.bloques.length - 1 }),
        ib((x.visible ? 'Ocultar ' : 'Mostrar ') + def.nombre, x.visible ? 'ojo' : 'ojoNo', () => { x.visible = !x.visible; A.cambio(); A.pintar(); }),
        ib('Duplicar ' + def.nombre, 'duplicar', () => { const y = L.copiar(x); y.id = L.id(); p.bloques.splice(i + 1, 0, y); A.cambio(); A.pintar(); }),
        ib('Quitar ' + def.nombre, 'basura', async () => { if (await U.confirmar('¿Quitar este bloque?', `«${def.nombre}» y sus textos salen de esta página. Si solo quieres que no se vea, ocúltalo.`, 'Quitar')) { p.bloques.splice(p.bloques.indexOf(x), 1); A.cambio(); A.pintar(); } }));
      li.addEventListener('dragstart', (e) => { arrastra = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.id); li.classList.add('va'); });
      li.addEventListener('dragend', () => li.classList.remove('va'));
      li.addEventListener('dragover', (e) => { if (arrastra != null) { e.preventDefault(); li.classList.add('aqui'); } }); li.addEventListener('dragleave', () => li.classList.remove('aqui'));
      li.addEventListener('drop', (e) => { e.preventDefault(); if (arrastra != null) mover(arrastra, i); });
      return li;
    };
    return [
      cabeza('Páginas', 'Cada página es una lista de bloques: ordénalos, ocúltalos o toca uno para editarlo.'),
      h('div', { class: 'fila' }, h('div', { class: 'crece' }, U.lista('Página', p.slug, E.doc.paginas.map((x) => [x.slug, x.titulo]), (v) => { E.pagina = v; A.pintar(); A.vista(); })), bt('Nueva', 'mas', () => nuevaPagina(E, A))),
      h('ol', { class: 'bls' }, p.bloques.map(fila)), bt('Agregar bloque', 'mas', () => agregarBloque(E, A, p), 'ancho'),
      h('button', { type: 'button', class: 'bl bl-pie', onclick: () => { E.bloque = 'pie'; E.pest = 'contenido'; A.pintar(); A.vista(true); } }, ic('abajo', 20), h('span', {}, h('b', {}, 'Pie de página'), h('small', {}, 'Igual en todas las páginas'))),
      h('details', { class: 'aparte' }, h('summary', {}, 'Ajustes de esta página'), U.texto('Nombre de la página', p.titulo, (v) => { p.titulo = v; A.cambio(); }), h('p', { class: 'ayuda' }, `Dirección: #/${p.slug === 'inicio' ? '' : p.slug}`),
        !p.fija && bt('Borrar página', 'basura', async () => { if (await U.confirmar('¿Borrar esta página?', `«${p.titulo}» y todos sus bloques. Puedes recuperarla desde Versiones si ya la habías publicado.`, 'Borrar')) { E.doc.paginas = E.doc.paginas.filter((x) => x !== p); E.pagina = 'inicio'; A.cambio(); A.pintar(); A.vista(); } }))
    ];
  } };

  /* ---------- Marca: se dibuja en marca.js ---------- */
  S.marca = { nombre: 'Marca', icono: 'marca' };

  /* ---------- Clubes ---------- */
  S.clubes = { nombre: 'Clubes', icono: 'clubes', dibujar(E, A) {
    return [cabeza('Clubes', 'Lo que cambies aquí sale en el sitio de una, sin publicar.'),
      E.clubes.map((x) => { const g = () => A.tabla('clubes', x); return h('details', { class: 'aparte' }, h('summary', {}, h('span', { class: 'pt', style: `background:${L.paleta(E.doc, E.doc.apariencia.paleta).colores[x.color]}` }), x.nombre), U.texto('Nombre corto', x.nombre, (v) => { if (v.trim()) { x.nombre = v; g(); } }, { max: 40 }), U.texto('Nombre completo', x.largo, (v) => { x.largo = v; g(); }, { max: 80 }), U.largo('Descripción', x.texto, (v) => { x.texto = v; g(); }), U.texto('Modalidad', x.modalidad, (v) => { x.modalidad = v; g(); }, { max: 100 }), U.lista('Color', x.color, [['c1', 'Literatura'], ['c2', 'Inglés'], ['c3', 'Ecológico'], ['acento', 'Principal'], ['sec', 'Secundario'], ['marca', 'Oscuro']], (v) => { x.color = v; g(); A.pintar(); }), U.lista('Página del club', x.pagina, [['', 'Ninguna'], ...E.doc.paginas.map((p) => [p.slug, p.titulo])], (v) => { x.pagina = v; g(); }), U.si('Sale en el sitio', x.visible, (v) => { x.visible = v; g(); })); }),
      bt('Agregar un club', 'mas', async () => { let id = 'club-nuevo', n = 2; while (E.clubes.some((x) => x.id === id)) id = 'club-nuevo-' + n++; const x = { id, nombre: 'Club nuevo', largo: '', texto: '', modalidad: '', color: 'acento', pagina: '', orden: Math.max(0, ...E.clubes.map((y) => y.orden)) + 1, visible: false }; E.clubes.push(x); A.tabla('clubes', x); A.pintar(); }, 'ancho')];
  } };

  /* ---------- Libros y Biblioteca: se dibujan en biblioteca.js ---------- */
  S.libros = { nombre: 'Libros', icono: 'libro' };
  S.biblioteca = { nombre: 'Biblioteca', icono: 'album' };

  /* ---------- Comunidad: se dibuja en comunidad.js ---------- */
  S.comunidad = { nombre: 'Comunidad', icono: 'gente', ancho: true };

  /* ---------- Versiones ---------- */
  S.versiones = { nombre: 'Versiones', icono: 'reloj', dibujar(E, A) {
    const lista = h('ul', { class: 'vers' }, h('li', {}, 'Cargando…'));
    L.adm.versiones().then((v) => lista.replaceChildren(...(v.length ? v.map((x, i) => h('li', {}, h('span', {}, new Date(x.creado).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' }), i === 0 && h('small', {}, 'La que se ve hoy')), bt('Traer', null, async () => { if (await U.confirmar('¿Traer esta versión?', 'Reemplaza lo que estás editando. El sitio no cambia hasta que publiques.', 'Traer')) { try { E.doc = L.completar(await L.adm.version(x.id)); E.bloque = null; E.paletaE = null; E.pagina = 'inicio'; A.cambio(); A.ir('paginas'); U.aviso('Versión lista para revisar. Publica si es la que quieres.'); } catch (e) { U.aviso(e.message, true); } } }))) : [h('li', {}, 'Aún no has publicado desde aquí.')]))).catch((e) => lista.replaceChildren(h('li', {}, e.message)));
    return [cabeza('Versiones', 'Cada publicación queda guardada: páginas, menú, marca y colores. Se conservan las últimas 30.'), lista];
  } };
})();
