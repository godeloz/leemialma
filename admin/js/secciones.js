/* Las secciones del administrador. Cada una recibe E (el estado) y A (las
   acciones) y devuelve los elementos del panel. */
(function () {
  const L = window.LMA, U = L.ui, { h, ic, bt, ib } = U, S = (L.secciones = {});
  const cabeza = (t, p, ...mas) => h('header', { class: 'pn-cab' }, h('div', {}, h('h1', {}, t), p && h('p', {}, p)), ...mas);

  /* ---------- Páginas y bloques ---------- */
  const editorBloque = (E, A, b, esPie) => {
    const def = L.bloques[b.tipo], d = b.diseno, cambio = () => A.cambio(), rehacer = () => { A.cambio(); A.pintar(); };
    const campos = def.campos.filter((c) => !c.variantes || c.variantes.includes(d.variante));
    const pest = (id, t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(E.pest === id), onclick: () => { E.pest = id; A.pintar(); } }, t);
    const guardarEstilo = h('input', { type: 'text', placeholder: 'Nombre del estilo', 'aria-label': 'Nombre del estilo', maxlength: 40 });
    const estilos = E.doc.estilos.filter((x) => x.tipo === b.tipo);
    return [
      h('div', { class: 'volver' }, bt(esPie ? 'Páginas' : 'Todos los bloques', 'chevIzq', () => { E.bloque = null; A.pintar(); A.vista(); }, 'plano')),
      cabeza(def.nombre, def.que), h('div', { class: 'pest', role: 'tablist' }, pest('contenido', 'Contenido'), pest('diseno', 'Diseño')),
      E.pest === 'contenido'
        ? h('div', { class: 'cuerpo' }, campos.map((c) => U.campo(c, b.contenido, cambio, E)), campos.some((c) => c.tipo === 'texto' || c.tipo === 'largo') && h('p', { class: 'ayuda' }, 'Puedes usar *cursiva*, **negrita** y [texto](https://enlace).'))
        : h('div', { class: 'cuerpo' },
          def.variantes.length > 1 && U.segmentos('Disposición', d.variante, def.variantes.map((v) => [v.id, v.nombre]), (v) => { d.variante = v; rehacer(); }),
          U.lista('Paleta', d.paleta || '', [['', 'La del sitio'], ...E.doc.paletas.map((p) => [p.id, p.nombre])], (v) => { d.paleta = v; cambio(); }),
          U.segmentos('Fondo', d.fondo, L.FONDOS, (v) => { d.fondo = v; cambio(); }), U.segmentos('Aire', d.espacio, L.ESPACIOS, (v) => { d.espacio = v; cambio(); }),
          U.segmentos('Tamaño de los títulos', d.titulo, L.TITULOS, (v) => { d.titulo = v; cambio(); }), U.segmentos('Alineación', d.alineacion, L.ALINEACIONES, (v) => { d.alineacion = v; cambio(); }),
          h('div', { class: 'aparte' }, h('h2', {}, 'Estilos guardados'), h('p', { class: 'ayuda' }, 'Guarda esta combinación para usarla en otros bloques iguales.'),
            estilos.map((x) => h('div', { class: 'fila entre' }, bt(x.nombre, 'check', () => { Object.assign(d, L.copiar(x.diseno)); rehacer(); U.aviso(`Estilo «${x.nombre}» aplicado.`); }), ib('Borrar estilo ' + x.nombre, 'basura', () => { E.doc.estilos = E.doc.estilos.filter((y) => y !== x); rehacer(); }))),
            h('div', { class: 'fila' }, guardarEstilo, bt('Guardar', null, () => { const nombre = guardarEstilo.value.trim(); if (!nombre) { guardarEstilo.focus(); return; } E.doc.estilos.push({ id: L.id('e'), nombre, tipo: b.tipo, diseno: L.copiar(d) }); rehacer(); }))))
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
      while (s === 'ingresar' || s === 'encuesta' || E.doc.paginas.some((p) => p.slug === s)) s += '-2';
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

  /* ---------- Menú ---------- */
  S.menu = { nombre: 'Menú', icono: 'menu', dibujar(E, A) {
    const m = E.doc.menu, c = () => A.cambio(), r = () => { A.cambio(); A.pintar(); };
    return [cabeza('Menú', 'En el celular siempre va arriba, con un botón para desplegarlo.'),
      U.segmentos('En el computador', m.tipo, [['superior', 'Arriba'], ['lateral', 'A un lado']], (v) => { m.tipo = v; r(); }),
      m.tipo === 'superior' ? U.segmentos('Al bajar por la página', m.comportamiento, [['normal', 'Se queda arriba'], ['fijo', 'Acompaña'], ['flotante', 'Barra flotante']], (v) => { m.comportamiento = v; c(); }) : h('p', { class: 'ayuda' }, 'Quien visita el sitio puede plegarlo a una franja de íconos.'),
      U.si('Pestañas abajo en el celular', m.pestanas, (v) => { m.pestanas = v; c(); }, 'Salen máximo cinco.'),
      U.repetir({ nombre: 'Enlaces', uno: 'enlace', max: 12, nuevo: () => ({ texto: 'Enlace', destino: '', icono: 'libro', menu: true, pestana: false }) }, m.items, c, (x, av) => [U.texto('Texto', x.texto, (v) => { x.texto = v; av(); }, { max: 30 }), U.destino('¿A dónde lleva?', x.destino, (v) => { x.destino = v; av(); }, E.doc), U.si('Sale en el menú', x.menu, (v) => { x.menu = v; av(); }), U.si('Sale en las pestañas del celular', x.pestana, (v) => { x.pestana = v; av(); }), U.icono('Ícono', x.icono, (v) => { x.icono = v; av(); })]),
      h('div', { class: 'aparte' }, h('h2', {}, 'Inicio de sesión'), U.si('Mostrar el enlace para ingresar', m.ingresar.visible, (v) => { m.ingresar.visible = v; c(); }), U.texto('Texto', m.ingresar.texto, (v) => { m.ingresar.texto = v; c(); }, { max: 24 }), U.si('Permitir que cada quien cree su cuenta', !!m.ingresar.registro, (v) => { m.ingresar.registro = v; c(); }), h('p', { class: 'ayuda' }, 'También enciende «Olvidé mi contraseña». Actívalo cuando el correo del sitio ya funcione: los pasos están en GUIA-REGISTRO.md.'), U.texto('Entrar con Google: ID de cliente', m.ingresar.google, (v) => { m.ingresar.google = v.trim(); c(); }, { max: 200, ejemplo: '…apps.googleusercontent.com', ayuda: 'Vacío: el botón de Google no sale. Los pasos están en GUIA-GOOGLE.md. Aquí nunca va el secreto.' })),
      h('div', { class: 'aparte' }, h('h2', {}, 'Botón destacado'), U.texto('Texto', m.boton.texto, (v) => { m.boton.texto = v; c(); }, { max: 30, ayuda: 'Vacío: no sale.' }), U.destino('¿A dónde lleva?', m.boton.destino, (v) => { m.boton.destino = v; c(); }, E.doc))];
  } };

  /* ---------- Marca ---------- */
  S.marca = { nombre: 'Marca', icono: 'marca', dibujar(E, A) {
    const m = E.doc.marca, c = () => A.cambio(), g = m.logos;
    return [cabeza('Marca', 'Sube el logo en SVG si lo tienes: se ve nítido en cualquier tamaño y pesa poco. Si no, en PNG con fondo transparente, de 800 px o más.'),
      h('div', { class: 'aparte' }, h('h2', {}, 'Logo del menú'), U.imagen('Archivo', g.principal.url, (v) => { g.principal.url = v; c(); }, { carpeta: 'marca', maximo: 900, clase: 'logo-caja' }), U.tamano('Tamaño en el computador', g.principal.alto, 28, 120, (v) => { g.principal.alto = v; c(); }), U.tamano('Tamaño en el celular', g.principal.altoMovil, 28, 72, (v) => { g.principal.altoMovil = v; c(); }), U.si('Mostrar el nombre al lado del logo', g.principal.conNombre, (v) => { g.principal.conNombre = v; c(); })),
      h('div', { class: 'aparte' }, h('h2', {}, 'Logo del pie'), U.imagen('Archivo', g.pie.url, (v) => { g.pie.url = v; c(); }, { carpeta: 'marca', maximo: 900, clase: 'logo-caja', ayuda: 'Si no subes otro, usa el del menú.' }), U.tamano('Tamaño en el computador', g.pie.alto, 28, 200, (v) => { g.pie.alto = v; c(); }), U.tamano('Tamaño en el celular', g.pie.altoMovil, 28, 160, (v) => { g.pie.altoMovil = v; c(); })),
      h('div', { class: 'aparte' }, h('h2', {}, 'Ícono de la pestaña'), U.imagen('Archivo', g.icono.url, (v) => { g.icono.url = v; c(); }, { carpeta: 'marca', maximo: 512, clase: 'logo-caja', ayuda: 'Cuadrado. Cambia el ícono del navegador; el de la app instalada se cambia en los archivos del sitio.' })),
      h('div', { class: 'aparte' }, h('h2', {}, 'Datos'), U.texto('Nombre', m.nombre, (v) => { m.nombre = v; c(); }, { max: 60 }), U.texto('Instagram', m.instagram, (v) => { m.instagram = v; c(); }, { ejemplo: 'leemialma', max: 40 }), U.texto('WhatsApp', m.whatsapp, (v) => { m.whatsapp = v; c(); }, { ejemplo: '57 300 000 0000', max: 24, ayuda: 'Con el 57 adelante. Al ponerlo aparecen los botones de WhatsApp.' }))];
  } };

  /* ---------- Colores y letra ---------- */
  S.colores = { nombre: 'Colores', icono: 'paleta', dibujar(E, A) {
    const a = E.doc.apariencia, c = () => A.cambio(), r = () => { A.cambio(); A.pintar(); }, p = L.paleta(E.doc, a.paleta), avisos = h('div', { class: 'avisos' });
    const revisar = () => { const k = p.colores, malos = [['tinta', 'fondo', 'El texto sobre el fondo'], ['suave', 'fondo', 'El texto secundario sobre el fondo'], ['tinta', 'superficie', 'El texto sobre las tarjetas'], ['sobre-marca', 'marca', 'El texto claro sobre el bloque oscuro']].filter(([x, y]) => L.contraste(k[x], k[y]) < 4.5); avisos.replaceChildren(...malos.map(([x, y, t]) => h('p', {}, `${t} se lee mal (${L.contraste(k[x], k[y]).toFixed(1)} de 4,5). Separa más los dos colores.`))); }; revisar();
    return [cabeza('Colores y letra', 'La paleta del sitio. Cada bloque puede usar otra desde su pestaña Diseño.'),
      h('div', { class: 'pals', role: 'radiogroup', 'aria-label': 'Paleta del sitio' }, E.doc.paletas.map((x) => h('label', { class: 'pal' }, h('input', { type: 'radio', name: 'pal', checked: x.id === p.id, onchange: () => { a.paleta = x.id; r(); } }), h('span', { class: 'mu' }, ['fondo', 'acento', 'sec', 'c1', 'c2', 'c3', 'marca'].map((k) => h('i', { style: 'background:' + x.colores[k] }))), h('b', {}, x.nombre)))),
      bt('Crear una paleta a partir de esta', 'duplicar', () => { const n = L.copiar(p); n.id = L.id('p'); n.nombre = p.nombre + ' (copia)'; E.doc.paletas.push(n); a.paleta = n.id; r(); }),
      h('details', { class: 'aparte' }, h('summary', {}, 'Ajustar los colores de «' + p.nombre + '»'), U.texto('Nombre', p.nombre, (v) => { p.nombre = v; c(); }, { max: 40 }),
        h('div', { class: 'cols' }, L.papeles.map(([k, t]) => h('label', {}, h('input', { type: 'color', value: p.colores[k], oninput: (e) => { p.colores[k] = e.target.value; revisar(); c(); } }), t))), avisos,
        E.doc.paletas.length > 1 && bt('Borrar esta paleta', 'basura', async () => { if (await U.confirmar('¿Borrar esta paleta?', 'Los bloques que la usen pasan a la del sitio.', 'Borrar')) { E.doc.paletas = E.doc.paletas.filter((x) => x !== p); [...E.doc.paginas.flatMap((x) => x.bloques), E.doc.pie].forEach((b) => { if (b.diseno.paleta === p.id) b.diseno.paleta = ''; }); a.paleta = E.doc.paletas[0].id; r(); } })),
      U.segmentos('Letra de los titulares', a.titulares, [['fraunces', 'Fraunces, con serifa'], ['texto', 'La misma de los textos']], (v) => { a.titulares = v; c(); }),
      U.segmentos('Esquinas', a.esquinas, [['rectas', 'Rectas'], ['suaves', 'Suaves'], ['redondas', 'Redondas']], (v) => { a.esquinas = v; c(); })];
  } };

  /* ---------- Clubes ---------- */
  S.clubes = { nombre: 'Clubes', icono: 'clubes', dibujar(E, A) {
    return [cabeza('Clubes', 'Lo que cambies aquí sale en el sitio de una, sin publicar.'),
      E.clubes.map((x) => { const g = () => A.tabla('clubes', x); return h('details', { class: 'aparte' }, h('summary', {}, h('span', { class: 'pt', style: `background:${L.paleta(E.doc, E.doc.apariencia.paleta).colores[x.color]}` }), x.nombre), U.texto('Nombre corto', x.nombre, (v) => { if (v.trim()) { x.nombre = v; g(); } }, { max: 40 }), U.texto('Nombre completo', x.largo, (v) => { x.largo = v; g(); }, { max: 80 }), U.largo('Descripción', x.texto, (v) => { x.texto = v; g(); }), U.texto('Modalidad', x.modalidad, (v) => { x.modalidad = v; g(); }, { max: 100 }), U.lista('Color', x.color, [['c1', 'Literatura'], ['c2', 'Inglés'], ['c3', 'Ecológico'], ['acento', 'Principal'], ['sec', 'Secundario'], ['marca', 'Oscuro']], (v) => { x.color = v; g(); A.pintar(); }), U.lista('Página del club', x.pagina, [['', 'Ninguna'], ...E.doc.paginas.map((p) => [p.slug, p.titulo])], (v) => { x.pagina = v; g(); }), U.si('Sale en el sitio', x.visible, (v) => { x.visible = v; g(); })); }),
      bt('Agregar un club', 'mas', async () => { let id = 'club-nuevo', n = 2; while (E.clubes.some((x) => x.id === id)) id = 'club-nuevo-' + n++; const x = { id, nombre: 'Club nuevo', largo: '', texto: '', modalidad: '', color: 'acento', pagina: '', orden: Math.max(0, ...E.clubes.map((y) => y.orden)) + 1, visible: false }; E.clubes.push(x); A.tabla('clubes', x); A.pintar(); }, 'ancho')];
  } };

  /* ---------- Libros ---------- */
  S.libros = { nombre: 'Libros', icono: 'album', dibujar(E, A) {
    const x = E.libros.find((y) => y.id === E.libro);
    if (x) {
      const g = () => A.tabla('libros', x), mu = h('div', { class: 'mu-port' }), ver = () => { mu.innerHTML = L.portada(x); }; ver();
      return [h('div', { class: 'volver' }, E.deEncuesta ? bt('Volver a la encuesta', 'chevIzq', () => { E.libro = null; E.deEncuesta = false; A.ir('encuestas'); }, 'plano') : bt('Todos los libros', 'chevIzq', () => { E.libro = null; A.pintar(); }, 'plano')), cabeza(x.titulo, 'Los cambios salen en el sitio de una, sin publicar.'), mu,
        U.imagen('Portada', x.portada, (v) => { x.portada = v; ver(); g(); }, { carpeta: 'portadas', maximo: 1100, ayuda: 'Vertical. La que subas aquí siempre manda sobre la de internet.' }),
        S.portadaWeb(x, () => { ver(); g(); A.pintar(); }),
        !x.portada && !x.portada_web && h('div', { class: 'fila' }, U.lista('Color del dibujo', String((x.arte || {}).tono ?? 0), L.tonosPortada.map((t, i) => [String(i), ['Rosa', 'Verde', 'Amarillo', 'Azul', 'Coral', 'Lila', 'Arena', 'Menta'][i]]), (v) => { x.arte = Object.assign({}, x.arte, { tono: +v }); ver(); g(); }), U.lista('Dibujo', (x.arte || {}).forma || 'sol', L.formasPortada.map((f) => [f, { sol: 'Sol', luna: 'Luna', ojo: 'Ojo', hoja: 'Hoja', rombo: 'Rombo', aves: 'Aves', dos: 'Dos círculos', rayas: 'Rayas' }[f]]), (v) => { x.arte = Object.assign({}, x.arte, { forma: v }); ver(); g(); })),
        U.texto('Título', x.titulo, (v) => { if (v.trim()) { x.titulo = v; ver(); g(); } }), U.texto('Autor o autora', x.autor, (v) => { x.autor = v; ver(); g(); }), U.largo('De qué se trata', x.sinopsis, (v) => { x.sinopsis = v; g(); }), U.largo('Un dato del libro o de quien lo escribió', x.dato, (v) => { x.dato = v; g(); }, { alto: 2 }),
        h('div', { class: 'aparte' }, h('h2', {}, '¿En qué clubes?'), E.clubes.map((c) => { let r = E.lecturas.find((y) => y.libro === x.id && y.club === c.id); return h('div', { class: 'fila lec' }, U.lista(c.nombre, r ? r.estado : '', [['', 'No'], ['proximo', 'Lo vamos a leer'], ['leyendo', 'Lo estamos leyendo'], ['leido', 'Ya lo leímos']], (v) => { if (!v) { E.lecturas = E.lecturas.filter((y) => y !== r); A.borrar('lecturas', { libro: x.id, club: c.id }); } else { if (!r) { r = { libro: x.id, club: c.id, cuando: '', orden: 0 }; E.lecturas.unshift(r); } r.estado = v; A.tabla('lecturas', r); } A.pintar(); }), r && U.texto('Cuándo', r.cuando, (v) => { r.cuando = v; A.tabla('lecturas', r); }, { ejemplo: 'noviembre de 2026', max: 60 })); })),
        bt('Borrar este libro', 'basura', async () => { if (await U.confirmar('¿Borrar este libro?', `«${x.titulo}» sale del álbum de todos los clubes. No se puede deshacer.`, 'Borrar')) { if (await A.borrar('libros', { id: x.id })) { E.libros = E.libros.filter((y) => y !== x); E.lecturas = E.lecturas.filter((y) => y.libro !== x.id); E.libro = null; A.pintar(); } } })];
    }
    const lista = h('ul', { class: 'libs' }), pintar = (q = '') => { const f = L.slug(q); lista.replaceChildren(...E.libros.filter((y) => !f || L.slug(y.titulo + ' ' + y.autor).includes(f)).map((y) => h('li', {}, h('button', { type: 'button', onclick: () => { E.libro = y.id; A.pintar(); } }, h('span', { class: 'mini', html: L.portada(y) }), h('span', {}, h('b', {}, y.titulo), h('small', {}, y.autor), h('small', {}, E.lecturas.filter((r) => r.libro === y.id).map((r) => `${(E.clubes.find((c) => c.id === r.club) || {}).nombre}: ${{ leyendo: 'leyendo', leido: 'leído', proximo: 'próximo' }[r.estado]}`).join(' · ') || 'Sin club: no sale en el álbum')))))); }; pintar();
    return [cabeza('Libros', 'El álbum raíz: de aquí salen «Lo que estamos leyendo» y «Lo que hemos leído».', bt('Libro nuevo', 'mas', () => { const y = { id: 'libro-' + Date.now().toString(36), titulo: 'Título del libro', autor: '', sinopsis: '', dato: '', portada: '', portada_web: '', arte: { tono: E.libros.length % 8, forma: 'sol' } }; E.libros.unshift(y); E.libro = y.id; A.tabla('libros', y); A.pintar(); }, 'fuerte')), U.texto('Buscar', '', pintar, { tipo: 'search' }), lista];
  } };

  /* ---------- Comunidad ---------- */
  S.comunidad = { nombre: 'Comunidad', icono: 'gente', ancho: true, dibujar(E, A) {
    const caja = h('div', {}, h('p', { class: 'ayuda' }, 'Cargando la lista…')); let q = '', tema = '';
    const cargar = async () => {
      let todos; try { todos = await L.adm.contactos(); } catch (e) { caja.replaceChildren(h('p', { class: 'avisos' }, e.message)); return; }
      const temas = {}; todos.forEach((x) => x.temas.forEach((t) => { temas[t] = (temas[t] || 0) + 1; }));
      const orden = Object.entries(temas).sort((a, b) => b[1] - a[1]), mes = Date.now() - 30 * 864e5, tabla = h('div', { class: 'tabla-c' });
      const filtrados = () => todos.filter((x) => (!q || L.slug(x.nombre + ' ' + x.correo).includes(L.slug(q))) && (!tema || x.temas.includes(tema)));
      const pintar = () => { const f = filtrados(); tabla.replaceChildren(f.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Nombre', 'Correo', 'Le gusta', 'Llegó', ''].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, f.slice(0, 300).map((x) => h('tr', { class: x.estado === 'baja' ? 'no' : '' }, h('td', {}, x.nombre), h('td', {}, x.correo, !x.autorizado && h('small', {}, 'Falta su autorización: no le escribas aún')), h('td', {}, x.temas.join(', ')), h('td', {}, new Date(x.creado).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })), h('td', {}, h('div', { class: 'fila' }, x.usuario ? h('span', { class: 'ayuda' }, 'Con cuenta') : bt('Crear cuenta', null, () => crearCuenta({ nombre: x.nombre, correo: x.correo }, cargar), 'chico'), bt(x.estado === 'baja' ? 'Reactivar' : 'Dar de baja', null, async () => { try { const e = x.estado === 'baja' ? 'activo' : 'baja'; await L.adm.contacto(x.id, { estado: e }); x.estado = e; pintar(); } catch (er) { U.aviso(er.message, true); } }, 'chico'), ib('Borrar a ' + x.nombre, 'basura', async () => { if (await U.confirmar('¿Borrar sus datos?', `${x.nombre} (${x.correo}) sale de la lista para siempre.`, 'Borrar') && await A.borrar('contactos', { id: x.id })) { todos = todos.filter((y) => y !== x); pintar(); } }))))))) : h('p', { class: 'nada' }, todos.length ? 'Nadie coincide con esa búsqueda.' : 'Todavía no se ha unido nadie. Cuando alguien llene el formulario del sitio, aparece aquí.'), f.length > 300 ? h('p', { class: 'ayuda' }, `Se ven 300 de ${f.length}. Descarga la lista para verlas todas.`) : ''); };
      const csv = () => { const cel = (t) => { t = String(t ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }; const u = URL.createObjectURL(new Blob(['\ufeff' + [['Nombre', 'Correo', 'Temas', 'Estado', 'Autorizó', 'Página', 'Fecha'], ...filtrados().map((x) => [x.nombre, x.correo, x.temas.join(', '), x.estado, x.autorizado ? 'sí' : 'no', x.origen, x.creado.slice(0, 10)])].map((f) => f.map(cel).join(',')).join('\r\n')], { type: 'text/csv' })); h('a', { href: u, download: `comunidad-${new Date().toISOString().slice(0, 10)}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
      const activos = todos.filter((x) => x.estado === 'activo').length;
      caja.replaceChildren(h('div', { class: 'datos' }, h('div', {}, h('b', {}, String(activos)), 'personas en la lista'), h('div', {}, h('b', {}, String(todos.filter((x) => +new Date(x.creado) > mes).length)), 'nuevas en 30 días'), h('div', { class: 'barras' }, h('span', {}, 'Lo que más les gusta'), orden.slice(0, 5).map(([t, n]) => h('div', { class: 'barra' }, h('span', {}, t), h('i', { style: `width:${(n / orden[0][1]) * 100}%` }), h('em', {}, String(n)))), !orden.length && h('p', { class: 'ayuda' }, 'Aún no hay temas.'))),
        h('div', { class: 'fila filtros' }, h('div', { class: 'crece' }, U.texto('Buscar', '', (v) => { q = v; pintar(); }, { tipo: 'search' })), U.lista('Tema', '', [['', 'Todos'], ...orden.map(([t, n]) => [t, `${t} (${n})`])], (v) => { tema = v; pintar(); }), bt('Descargar CSV', 'descarga', csv)), tabla);
      pintar();
    };
    cargar();
    return [cabeza('Comunidad', 'Quienes se unieron desde el sitio. No necesitan tener cuenta.'), caja];
  } };

  /* ---------- Cuentas ---------- */
  const entregar = (p, r) => {
    const dir = new URL('../#/ingresar', location.href).href, primero = p.nombre.split(' ')[0];
    const msj = r.existia ? `Hola, ${primero}. Ya tienes acceso al sitio de Lee mi alma. Entra en ${dir} con tu correo ${p.correo} y la contraseña que ya usas.` : `Hola, ${primero}. Ya tienes cuenta en Lee mi alma.\n\nEntra en ${dir}\nCorreo: ${p.correo}\nClave temporal: ${r.clave}\n\nAl entrar, creas tu propia contraseña.`;
    const cel = String(p.celular || '').replace(/\D/g, ''), num = cel.length === 10 ? '57' + cel : cel;
    const d = h('dialog', { class: 'dialogo', 'aria-label': 'Entregar la cuenta' }, h('h2', {}, r.existia ? 'Ya tenía cuenta' : 'Cuenta lista'), h('p', {}, r.existia ? 'Le dimos acceso al sitio. Conserva su contraseña.' : 'Mándale este mensaje. La clave no se vuelve a mostrar; si se pierde, das otra.'), h('pre', { class: 'mensaje' }, msj),
      h('div', { class: 'fila fin' }, bt('Copiar', 'duplicar', async () => { try { await navigator.clipboard.writeText(msj); U.aviso('Mensaje copiado.'); } catch (e) { U.aviso('No se pudo copiar. Selecciónalo a mano.', true); } }), h('a', { class: 'bt', href: `https://wa.me/${num}?text=${encodeURIComponent(msj)}`, target: '_blank', rel: 'noopener' }, ic('whatsapp', 18), 'WhatsApp'), bt('Listo', null, () => d.close(), 'fuerte')));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };
  const crearCuenta = (inicial, despues, soySuper) => {
    const p = Object.assign({ nombre: '', correo: '', celular: '', rol: 'miembro' }, inicial), err = h('p', { class: 'avisos', role: 'alert' }), si = h('button', { class: 'bt fuerte' }, 'Crear cuenta');
    const d = h('dialog', { class: 'dialogo', 'aria-label': 'Crear una cuenta' }, h('form', { class: 'cuerpo', novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ''; si.disabled = true; si.textContent = 'Creando…';
      try { p.correo = p.correo.trim().toLowerCase(); const r = await L.adm.cuenta('crear', p); d.close(); entregar(p, r); despues(); } catch (x) { err.textContent = x.message; si.disabled = false; si.textContent = 'Crear cuenta'; }
    } }, h('h2', {}, 'Crear una cuenta'), U.texto('Nombre', p.nombre, (v) => { p.nombre = v; }, { max: 80 }), U.texto('Correo', p.correo, (v) => { p.correo = v; }, { tipo: 'email', max: 160 }), U.texto('Celular (opcional)', p.celular, (v) => { p.celular = v; }, { tipo: 'tel', max: 24, ayuda: 'Para abrir el WhatsApp de la persona con el mensaje listo.' }), soySuper && U.segmentos('Permiso', p.rol, [['miembro', 'Lector o lectora'], ['admin', 'Administrador']], (v) => { p.rol = v; }), err, h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), si)));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };
  const fechaLarga = (f) => (f ? new Date(String(f).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  const verDatos = (x) => {
    const filas = [['Correo', x.correo], ['Celular', x.celular], ['Dirección', x.direccion], ['Fecha de nacimiento', fechaLarga(x.nacimiento)]];
    const d = h('dialog', { class: 'dialogo', 'aria-label': 'Datos de ' + x.nombre }, h('h2', {}, x.nombre || x.correo), h('dl', { class: 'ficha-datos' }, filas.map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', {}, v || 'Sin dato')))), h('div', { class: 'fila fin' }, bt('Cerrar', null, () => d.close(), 'fuerte')));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };
  const borrarCuenta = (x, despues) => {
    let contacto = false; const err = h('p', { class: 'avisos', role: 'alert' });
    const si = bt('Borrar para siempre', 'basura', async () => { err.textContent = ''; si.disabled = true; try { await L.adm.cuenta('borrar', { id: x.id, contacto }); d.close(); U.aviso('Cuenta borrada.'); } catch (e) { err.textContent = e.message; si.disabled = false; } despues(); }, 'fuerte');
    const d = h('dialog', { class: 'dialogo', 'aria-label': 'Borrar una cuenta' }, h('h2', {}, '¿Borrar esta cuenta?'), h('p', {}, `${x.nombre || x.correo}${x.rol === 'admin' ? ', que es administrador,' : ''} pierde su cuenta y sus datos. No se puede deshacer. Si evaluó propuestas en la sala de revisión, también se borran sus respuestas.`), h('p', {}, 'Si solo quieres que no entre, desactívala.'), U.si('Quitar también su correo de la lista de noticias', false, (v) => { contacto = v; }), err, h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), si));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };
  S.cuentas = { nombre: 'Cuentas', icono: 'perfil', ancho: true, dibujar() {
    const caja = h('div', {}, h('p', { class: 'ayuda' }, 'Cargando las cuentas…')); let q = '', soySuper = false;
    const fecha = (f) => new Date(f).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
    const cargar = async () => {
      let todas, yo; try { [todas, yo] = await Promise.all([L.adm.cuentas(), L.adm.sesion()]); } catch (e) { caja.replaceChildren(h('p', { class: 'avisos' }, e.message)); return; }
      const mia = (x) => yo && x.id === yo.user.id; soySuper = todas.some((x) => mia(x) && x.super);
      const puedo = (x) => !mia(x) && !x.super && (soySuper || x.rol !== 'admin'), tabla = h('div', { class: 'tabla-c' });
      const hacer = (accion, datos, ok) => async () => { try { const r = await L.adm.cuenta(accion, datos); if (ok) ok(r); } catch (e) { U.aviso(e.message, true); } cargar(); };
      const permiso = (x) => { const s = h('select', { 'aria-label': 'Permiso de ' + x.nombre, disabled: !soySuper || !puedo(x), onchange: async () => { const v = s.value; s.value = x.rol; if (await U.confirmar(v === 'admin' ? '¿Hacer administrador?' : '¿Quitar el permiso de administrador?', v === 'admin' ? `${x.nombre} podrá cambiar todo el sitio, ver los datos de la comunidad y crear cuentas.` : `${x.nombre} ya no podrá entrar al administrador.`, v === 'admin' ? 'Hacer administrador' : 'Quitar permiso')) hacer('rol', { id: x.id, rol: v }, () => U.aviso('Permiso cambiado.'))(); } }, [['miembro', 'Lector o lectora'], ...(x.rol === 'coordinador' ? [['coordinador', 'Coordinador']] : []), ['admin', 'Administrador']].map(([v, t]) => h('option', { value: v }, t))); s.value = x.rol; return s; };
      const pintar = () => { const f = todas.filter((x) => !q || L.slug(x.nombre + ' ' + x.correo).includes(L.slug(q))); tabla.replaceChildren(f.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Nombre', 'Correo', 'Permiso', 'Última entrada', ''].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, f.slice(0, 300).map((x) => h('tr', { class: x.activo ? '' : 'no' }, h('td', {}, x.nombre || '—'), h('td', {}, x.correo), h('td', {}, x.super ? 'Superadministrador' : permiso(x)), h('td', {}, x.ultima ? fecha(x.ultima) : 'No ha entrado', x.pendiente && x.ultima && h('small', {}, 'Falta que cree su contraseña')), h('td', {}, h('div', { class: 'fila' }, mia(x) && h('span', {}, 'Eres tú'), bt('Ver datos', null, () => verDatos(x), 'chico'), puedo(x) && bt('Nueva clave', null, async () => { if (await U.confirmar('¿Dar una clave temporal?', `La contraseña actual de ${x.nombre} deja de servir.`, 'Dar clave')) hacer('clave', { id: x.id }, (r) => entregar(x, r))(); }, 'chico'), puedo(x) && bt(x.activo ? 'Desactivar' : 'Activar', null, async () => { if (!x.activo || await U.confirmar('¿Desactivar esta cuenta?', `${x.nombre} no podrá entrar. No se borra nada y la puedes volver a activar.`, 'Desactivar')) hacer('estado', { id: x.id, activo: !x.activo })(); }, 'chico'), puedo(x) && soySuper && bt('Borrar', null, () => borrarCuenta(x, cargar), 'chico'))))))) : h('p', { class: 'nada' }, 'Nadie coincide con esa búsqueda.'), f.length > 300 ? h('p', { class: 'ayuda' }, `Se ven 300 de ${f.length}. Busca por nombre o correo.`) : ''); };
      const buscar = U.texto('Buscar', q, (v) => { q = v; pintar(); }, { tipo: 'search' });
      caja.replaceChildren(h('div', { class: 'filtros' }, buscar), tabla); pintar();
    };
    cargar();
    return [cabeza('Cuentas', 'Quienes pueden iniciar sesión en el sitio. Crear una cuenta no inscribe a la persona en un club.', bt('Crear cuenta', 'mas', () => crearCuenta({}, cargar, soySuper), 'fuerte')), caja];
  } };

  /* ---------- Versiones ---------- */
  S.versiones = { nombre: 'Versiones', icono: 'reloj', dibujar(E, A) {
    const lista = h('ul', { class: 'vers' }, h('li', {}, 'Cargando…'));
    L.adm.versiones().then((v) => lista.replaceChildren(...(v.length ? v.map((x, i) => h('li', {}, h('span', {}, new Date(x.creado).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' }), i === 0 && h('small', {}, 'La que se ve hoy')), bt('Traer', null, async () => { if (await U.confirmar('¿Traer esta versión?', 'Reemplaza lo que estás editando. El sitio no cambia hasta que publiques.', 'Traer')) { try { E.doc = L.completar(await L.adm.version(x.id)); E.bloque = null; E.pagina = 'inicio'; A.cambio(); A.ir('paginas'); U.aviso('Versión lista para revisar. Publica si es la que quieres.'); } catch (e) { U.aviso(e.message, true); } } }))) : [h('li', {}, 'Aún no has publicado desde aquí.')]))).catch((e) => lista.replaceChildren(h('li', {}, e.message)));
    return [cabeza('Versiones', 'Cada publicación queda guardada: páginas, menú, marca y colores. Se conservan las últimas 30.'), lista];
  } };
})();
