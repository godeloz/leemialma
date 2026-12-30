/* Marca y diseño en el administrador: logo, paletas, encabezado, menú, pie,
   ícono de la pestaña, y la pestaña Diseño de cada bloque. */
(function () {
  const L = window.LMA, U = L.ui, { h, ic, bt, ib } = U, S = L.secciones;
  const cabeza = (t, p, ...mas) => h('header', { class: 'pn-cab' }, h('div', {}, h('h1', {}, t), p && h('p', {}, p)), ...mas);
  const ayuda = (t) => h('p', { class: 'ayuda' }, t);
  let n = 0;

  /* ---------- Piezas ---------- */
  // Un color exacto: selector del computador y casilla para pegar el código
  U.hex = (nombre, valor, fn, mas) => {
    const c = h('input', { type: 'color', value: valor, 'aria-label': nombre, oninput: () => poner(c.value, true) }), t = h('input', { type: 'text', value: valor.toUpperCase(), maxlength: 7, 'aria-label': 'Código de ' + nombre, spellcheck: 'false', oninput: () => { const v = '#' + t.value.trim().replace(/^#/, ''); if (L.esColor(v)) poner(v); }, onblur: () => { t.value = c.value.toUpperCase(); } });
    const poner = (v, desde) => { c.value = v; if (desde) t.value = v.toUpperCase(); fn(v.toUpperCase()); };
    return h('div', { class: 'hex' }, c, h('span', {}, h('b', {}, nombre), t), mas);
  };
  const nombreRef = (doc, ref, P) => {
    if (!ref) return 'Automático'; if (L.esColor(ref)) return ref.toUpperCase();
    const rol = (k) => (L.papeles.find(([x]) => x === k) || [0, 'Muestra'])[1];
    if (ref.startsWith('pal:')) { const [, id, k] = ref.split(':'), p = doc.paletas.find((x) => x.id === id); return p ? `${p.nombre} · ${rol(k)}` : 'Automático'; }
    return L.color(doc, ref, P) ? rol(ref) : 'Automático';
  };
  /* Elegir un color: automático, uno de la paleta del bloque, uno de otra
     paleta o cualquiera. «auto» dice qué color sale si no se toca. */
  U.color = (nombre, valor, fn, o) => {
    const doc = o.doc, P = o.paleta || L.paletaDe(doc), id = 'k' + ++n, mu = h('i', { class: 'col-m' }), que = h('small', {}), caja = h('div', { class: 'col-p', id, hidden: true });
    const boton = h('button', { type: 'button', class: 'col-b', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => { const si = caja.hidden; caja.hidden = !si; boton.setAttribute('aria-expanded', String(si)); if (si) abrir(); } }, mu, h('span', {}, h('b', {}, nombre), que), ic('chev', 16));
    const ver = () => { const v = L.color(doc, valor, P) || (typeof o.auto === 'function' ? o.auto() : o.auto) || 'transparent'; mu.style.background = v; que.textContent = L.color(doc, valor, P) ? nombreRef(doc, valor, P) : o.vacio || 'Automático'; boton.classList.toggle('puesto', !!L.color(doc, valor, P)); };
    const elegir = (v) => { valor = v; fn(v); ver(); caja.querySelectorAll('[data-ref]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ref === v))); };
    const pastilla = (ref, color, titulo) => h('button', { type: 'button', class: 'pas', style: 'background:' + color, title: `${titulo} ${color}`, 'aria-label': `${titulo} ${color}`, 'data-ref': ref, 'aria-pressed': String(valor === ref), onclick: () => elegir(ref) });
    const fila = (p, pre) => { const vistos = new Set(), r = []; [...L.papeles.map(([k, t]) => [k, p.colores[k], t]), ...(p.muestras || []).map((m) => [m.id, m.color, 'Muestra'])].forEach(([k, c, t]) => { const u = String(c).toUpperCase(); if (L.esColor(c) && !vistos.has(u)) { vistos.add(u); r.push(pastilla(pre + k, u, t)); } }); return h('div', { class: 'pass' }, r); };
    const abrir = () => {
      const otras = doc.paletas.filter((p) => p.id !== P.id), actual = L.color(doc, valor, P) || '#83C994';
      caja.replaceChildren(h('button', { type: 'button', class: 'bt chico', 'data-ref': '', 'aria-pressed': String(!valor), onclick: () => elegir('') }, ic('deshacer', 16), o.nada || 'Automático'),
        h('p', { class: 'col-t' }, 'Paleta «' + P.nombre + '»'), fila(P, o.fija ? `pal:${P.id}:` : ''),
        otras.length ? h('details', {}, h('summary', {}, 'De otra paleta'), otras.map((p) => [h('p', { class: 'col-t' }, p.nombre), fila(p, `pal:${p.id}:`)])) : '', U.hex('Otro color', actual, (v) => elegir(v)));
    };
    ver(); const e = h('div', { class: 'col' }, boton, caja); e.ver = ver; return e;
  };
  const grupo = (E, id, titulo, icono, ...hijos) => { const g = (E.grupos = E.grupos || { colores: true }); return h('details', { class: 'grupo', open: !!g[id], ontoggle: (e) => { g[id] = e.target.open; } }, h('summary', {}, ic(icono, 20), h('span', {}, titulo), ic('chev', 16)), h('div', { class: 'cuerpo' }, hijos)); };
  const porciento = (nombre, valor, min, max, fn) => { const id = 'q' + ++n, sal = h('output', { for: id }, valor + ' %'), r = h('input', { id, type: 'range', min, max, step: 5, value: valor, oninput: () => { sal.textContent = r.value + ' %'; fn(+r.value); } }); return h('div', { class: 'campo tam-c' }, h('div', { class: 'fila entre' }, h('label', { for: id }, nombre), sal), h('div', { class: 'fila tam' }, r)); };
  const alertas = (pares) => { const malos = pares.filter(([a, b]) => a && b && L.contraste(a, b) < 4.5); return malos.map(([a, b, t]) => h('p', {}, `${t} se lee con dificultad (${L.contraste(a, b).toFixed(1).replace('.', ',')} de 4,5).`)); };

  /* ---------- Pestaña Diseño de un bloque ---------- */
  L.panelDiseno = (E, A, b) => {
    const def = L.bloques[b.tipo], d = b.diseno, P = L.paletaDe(E.doc, d), avisos = h('div', { class: 'avisos', role: 'status' }), pintables = [];
    d.colores = d.colores || {};
    const revisar = () => { const { r } = L.coloresBloque(E.doc, b), usa = (k) => (def.colores || []).some((x) => x[0] === k && (!x[2] || x[2] === d.variante)); avisos.replaceChildren(...alertas([[r.texto, r.fondo, 'El texto'], [r.titulos, r.fondo, 'El título'], [r.suave, r.fondo, 'El texto secundario'], [r.texto, r.fondo2, 'El texto sobre el segundo color'], d.botonEstilo ? [d.colores.boton ? r.boton : '', r.fondo, 'El botón sobre el fondo'] : [r.sobreBoton, r.boton, 'El texto del botón'], d.botonEstilo && d.colores.boton ? [r.boton, r.fondo2, 'El botón sobre el segundo color'] : [], usa('tarjeta') ? [r.sobreTarjeta, r.tarjeta, 'El texto de las tarjetas'] : []])); };
    const c = () => { A.cambio(); revisar(); pintables.forEach((x) => x.ver()); }, r = () => { A.cambio(); A.pintar(); };
    const seg = (nombre, k, op, re) => U.segmentos(nombre, d[k], op, (v) => { d[k] = v; if (re) r(); else c(); });
    const color = (k, nombre) => { const x = U.color(nombre, d.colores[k] || '', (v) => { if (v) d.colores[k] = v; else delete d.colores[k]; c(); }, { doc: E.doc, paleta: P, auto: () => L.coloresBloque(E.doc, b).r[k] }); pintables.push(x); return x; };
    const suyos = (def.colores || []).filter((x) => x === 'clubes' || !x[2] || x[2] === d.variante).flatMap((x) => (x === 'clubes' ? E.clubes.filter((y) => y.visible && y.color !== 'marca' && (!b.contenido.club || b.contenido.club === y.id)).filter((y, i, l) => l.findIndex((z) => z.color === y.color) === i).map((y) => [y.color, 'Club: ' + y.nombre]) : [x]));
    const fondoRol = L.FONDOS.some(([k]) => k === d.fondo) ? d.fondo : '';
    const colFondo = U.color('Otro color de fondo', fondoRol ? '' : d.fondo, (v) => { d.fondo = v || def.fondo || 'fondo'; c(); A.pintar(); }, { doc: E.doc, paleta: P, auto: () => L.coloresBloque(E.doc, b).r.fondo, nada: 'Volver al del bloque', vacio: 'Sin usar: manda el de arriba' });
    const conColumnas = def.columnas === true || String(def.columnas || '').split(',').includes(d.variante);
    revisar();
    const restaurar = async () => { if (await U.confirmar('¿Volver al diseño original?', 'Se quitan los colores, tamaños y ajustes propios de este bloque. Los textos no cambian.', 'Volver')) { const v = L.nuevoBloque(b.tipo).diseno; b.diseno = Object.assign(v, { variante: d.variante }); r(); } };
    const guardarEstilo = h('input', { type: 'text', placeholder: 'Nombre del estilo', 'aria-label': 'Nombre del estilo', maxlength: 40 }), estilos = E.doc.estilos.filter((x) => x.tipo === b.tipo);
    const pegar = E.disenoCopiado;
    return h('div', { class: 'cuerpo diseno' },
      h('div', { class: 'fila envuelve' }, bt('Copiar diseño', 'duplicar', () => { const x = L.copiar(d); delete x.variante; E.disenoCopiado = x; U.aviso('Diseño copiado. Ábrelo en otro bloque y pégalo.'); A.pintar(); }, 'chico'), pegar && bt('Pegar diseño', 'check', () => { Object.assign(d, L.copiar(pegar)); r(); U.aviso('Diseño pegado.'); }, 'chico'), bt('Volver al original', 'deshacer', restaurar, 'chico')),
      avisos,
      def.variantes.length > 1 && U.segmentos('Disposición', d.variante, def.variantes.map((v) => [v.id, v.nombre]), (v) => { d.variante = v; r(); }),
      grupo(E, 'colores', 'Colores', 'paleta',
        U.lista('Paleta', d.paleta || '', [['', 'La del sitio'], ...E.doc.paletas.map((p) => [p.id, p.nombre])], (v) => { d.paleta = v; r(); }, { ayuda: 'De aquí salen los colores automáticos del bloque.' }),
        U.segmentos('Fondo', fondoRol, L.FONDOS, (v) => { d.fondo = v; r(); }), colFondo,
        h('div', { class: 'cols-b' }, L.COLORES_BLOQUE.map(([k, t]) => color(k, t)), suyos.map(([k, t]) => color(k, t)))),
      grupo(E, 'fondo', 'Fondo: degradado e imagen', 'foto',
        U.color('Segundo color (degradado)', d.fondo2, (v) => { d.fondo2 = v; c(); }, { doc: E.doc, paleta: P, auto: 'transparent', nada: 'Sin degradado', vacio: 'Sin degradado' }),
        U.segmentos('Dirección', String(d.giro), [['180', 'Hacia abajo'], ['90', 'Hacia la derecha'], ['135', 'En diagonal']], (v) => { d.giro = +v; c(); }),
        U.imagen('Imagen de fondo', d.imagen, (v) => { d.imagen = v; r(); }, { carpeta: 'fondos', maximo: 2000, ayuda: 'El color de fondo queda encima, como un velo, para que el texto se lea.' }),
        d.imagen && porciento('Fuerza del velo', d.velo, 0, 100, (v) => { d.velo = v; c(); }), d.imagen && d.velo < 50 && ayuda('Con un velo suave, revisa que el texto se lea sobre las partes claras y oscuras de la foto.'),
        d.imagen && U.segmentos('Qué parte se ve', d.foco, [['center', 'Centro'], ['top', 'Arriba'], ['bottom', 'Abajo'], ['left', 'Izquierda'], ['right', 'Derecha']], (v) => { d.foco = v; c(); })),
      grupo(E, 'letra', 'Letra', 'letra',
        seg('Tamaño de los títulos', 'titulo', L.TITULOS), porciento('Ajuste en el computador', d.escala, 50, 180, (v) => { d.escala = v; c(); }), porciento('Ajuste en el celular', d.escalaMovil, 50, 180, (v) => { d.escalaMovil = v; c(); }),
        seg('Letra de los títulos', 'letra', [['', 'La del sitio'], ['fraunces', 'Fraunces'], ['texto', 'La de los textos']]), seg('Grosor', 'peso', [['', 'Normal'], ['300', 'Fino'], ['500', 'Medio'], ['700', 'Grueso']]),
        U.si('Títulos en cursiva', d.cursiva, (v) => { d.cursiva = v; c(); }), U.si('Títulos en mayúsculas', d.mayusculas, (v) => { d.mayusculas = v; c(); }), porciento('Tamaño de los textos', d.escalaTexto, 80, 150, (v) => { d.escalaTexto = v; c(); })),
      grupo(E, 'espacio', 'Espacio y orden', 'rejilla',
        seg('Alineación', 'alineacion', L.ALINEACIONES), seg('Ancho del contenido', 'ancho', L.ANCHOS), seg('Aire', 'espacio', L.ESPACIOS), seg('Aire solo arriba', 'arriba', L.AIRES), seg('Aire solo abajo', 'abajo', L.AIRES),
        conColumnas && seg('Columnas en el computador', 'columnas', [['', 'Automático'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]), conColumnas && b.tipo !== 'leyendo' && seg('Columnas en el celular', 'columnasMovil', [['', 'Automático'], ['1', '1'], ['2', '2']])),
      grupo(E, 'forma', 'Forma y bordes', 'marca',
        b.tipo !== 'pie' && U.si('Bloque enmarcado', d.marco, (v) => { d.marco = v; c(); }, 'El fondo queda como un panel, separado de los bordes de la página.'),
        seg('Esquinas', 'esquinas', [['', 'Las del sitio'], ['rectas', 'Rectas'], ['suaves', 'Suaves'], ['redondas', 'Redondas']]), seg('Sombras', 'sombra', [['', 'Suaves'], ['ninguna', 'Sin sombra'], ['marcada', 'Marcadas']]),
        seg('Líneas', 'lineas', [['', 'Ninguna'], ['arriba', 'Arriba'], ['abajo', 'Abajo'], ['ambas', 'Las dos']]), b.tipo !== 'pie' && seg('Borde de abajo', 'remate', [['', 'Recto'], ['ola', 'Ola'], ['curva', 'Curva'], ['diagonal', 'Diagonal']])),
      grupo(E, 'botones', 'Botones', 'mano', seg('Estilo', 'botonEstilo', [['', 'Relleno'], ['borde', 'Solo borde'], ['texto', 'Solo texto']]), seg('Tamaño', 'botonTam', [['chico', 'Pequeño'], ['', 'Normal'], ['grande', 'Grande']]), seg('Forma', 'botonForma', [['', 'La del sitio'], ['recta', 'Recta'], ['suave', 'Suave'], ['redonda', 'Redonda']])),
      grupo(E, 'visible', 'Dónde y cómo aparece', 'movil', b.tipo !== 'pie' && seg('Se ve en', 'dispositivo', [['', 'Todo'], ['pc', 'Solo computador'], ['movil', 'Solo celular']]), seg('Al bajar por la página', 'entrada', [['', 'Sin efecto'], ['suave', 'Aparece suave']]), ayuda('El efecto sale en los navegadores que lo permiten y se apaga para quien pidió menos movimiento.')),
      grupo(E, 'estilos', 'Estilos guardados', 'album', ayuda('Guarda esta combinación para usarla en otros bloques iguales.'),
        estilos.map((x) => h('div', { class: 'fila entre' }, bt(x.nombre, 'check', () => { Object.assign(d, L.copiar(x.diseno)); r(); U.aviso(`Estilo «${x.nombre}» aplicado.`); }), ib('Borrar estilo ' + x.nombre, 'basura', () => { E.doc.estilos = E.doc.estilos.filter((y) => y !== x); r(); }))),
        h('div', { class: 'fila' }, guardarEstilo, bt('Guardar', null, () => { const nombre = guardarEstilo.value.trim(); if (!nombre) { guardarEstilo.focus(); return; } E.doc.estilos.push({ id: L.id('e'), nombre, tipo: b.tipo, diseno: L.copiar(d) }); r(); }))));
  };

  /* ---------- Marca · Logo ---------- */
  const conFondo = (doc, logos) => ({ marca: Object.assign({}, doc.marca, { logos }), apariencia: doc.apariencia, paletas: doc.paletas });
  const verLogo = (doc, cual, tinta, fondo) => h('span', { class: 'lg-m', style: 'background:' + fondo, html: L.logo(conFondo(doc, { principal: Object.assign({}, tinta, { cual, cualMovil: '', alto: 54, altoMovil: 54 }) }), 'principal', fondo).replace(/src="assets\//, 'src="../assets/') });
  const pLogo = (E, A) => {
    const m = E.doc.marca, g = m.logos, c = () => A.cambio(), r = () => { A.cambio(); A.pintar(); };
    m.biblioteca = m.biblioteca || [];
    const opciones = () => [...L.LOGOS, ...m.biblioteca.map((x) => [x.id, x.nombre])];
    const elegir = (nombre, valor, fn, tinta, fondo, primera) => { const k = 'l' + ++n; return h('fieldset', { class: 'campo' }, h('legend', {}, nombre), h('div', { class: 'logos' }, primera && h('label', {}, h('input', { type: 'radio', name: k, checked: !valor, onchange: () => fn('') }), h('span', { class: 'lg-m' }, primera), h('small', {}, 'Igual')), opciones().map(([id, t]) => h('label', {}, h('input', { type: 'radio', name: k, checked: valor === id, onchange: () => fn(id) }), verLogo(E.doc, id, tinta, fondo), h('small', {}, t))))); };
    const parte = (k, titulo, texto, max, maxM) => {
      const l = g[k], fondo = k === 'pie' ? L.estiloBloque(E.doc, E.doc.pie).fondo : L.estiloMenu(E.doc).fondo, mio = m.biblioteca.some((x) => x.id === (l.cual || g.principal.cual));
      return h('section', { class: 'aparte' }, h('h2', {}, titulo), texto && ayuda(texto),
        elegir('Logo', l.cual, (v) => { l.cual = v; r(); }, l, fondo, k === 'pie' ? 'El del encabezado' : ''),
        elegir('En el celular', l.cualMovil, (v) => { l.cualMovil = v; r(); }, l, fondo, 'El mismo'),
        U.tamano('Tamaño en el computador', l.alto, 24, max, (v) => { l.alto = v; c(); }), U.tamano('Tamaño en el celular', l.altoMovil, 20, maxM, (v) => { l.altoMovil = v; c(); }),
        !mio && U.segmentos('Colores del logo', l.tinta, L.TINTAS_LOGO, (v) => { l.tinta = v; r(); }), !mio && l.tinta === 'auto' && ayuda('Las letras van en café o en crema según el fondo, para que siempre se lean.'),
        !mio && ['uno', 'propio'].includes(l.tinta) && U.color(l.tinta === 'uno' ? 'Color' : 'Letras', l.letras, (v) => { l.letras = v; c(); }, { doc: E.doc, auto: '#552C0E' }), !mio && l.tinta === 'propio' && U.color('Coma', l.coma, (v) => { l.coma = v; c(); }, { doc: E.doc, auto: '#83C994' }));
    };
    const usado = (id) => ['principal', 'pie'].some((k) => g[k].cual === id || g[k].cualMovil === id);
    return [parte('principal', 'Logo del encabezado', 'El nombre en texto se pone o se quita en Encabezado.', 120, 80), parte('pie', 'Logo del pie', '', 220, 180),
      h('section', { class: 'aparte' }, h('h2', {}, 'Mis logos'), ayuda('Sube otras versiones y elígelas arriba. En SVG se ven nítidas en cualquier tamaño; en PNG, con fondo transparente y de 800 px o más.'),
        m.biblioteca.map((x) => h('div', { class: 'fila' }, h('span', { class: 'lg-m chico', html: `<img src="${L.esc(L.imagenSegura(x.url)).replace(/^assets\//, '../assets/')}" alt="">` }), h('div', { class: 'crece' }, U.texto('Nombre', x.nombre, (v) => { x.nombre = v; c(); }, { max: 40 })), ib('Quitar ' + x.nombre, 'basura', async () => { if (usado(x.id) && !await U.confirmar('¿Quitar este logo?', 'Se está usando en el sitio. En su lugar sale el logo completo.', 'Quitar')) return; m.biblioteca = m.biblioteca.filter((y) => y !== x); ['principal', 'pie'].forEach((k) => { if (g[k].cual === x.id) g[k].cual = k === 'pie' ? '' : 'completo'; if (g[k].cualMovil === x.id) g[k].cualMovil = ''; }); r(); }))),
        U.imagen('Subir otro logo', '', (v) => { if (!v) return; m.biblioteca.push({ id: L.id('logo'), nombre: 'Logo ' + (m.biblioteca.length + 1), url: v }); r(); U.aviso('Listo. Ya puedes elegirlo arriba.'); }, { carpeta: 'marca', maximo: 1200, clase: 'logo-caja' }))];
  };

  /* ---------- Marca · Paletas ---------- */
  const muestra = (p) => { const e = h('div', { class: 'pal-v', 'aria-hidden': 'true' }), pintar = () => { e.style.cssText = L.varsPaleta(p); e.innerHTML = '<div><b>Leemos en compañía</b><p>Así se ve un texto con esta paleta.</p><span class="b">Haz parte</span></div><div class="pal-c"><i style="background:var(--acento);color:var(--sobre-acento)">Aa</i><i style="background:var(--sec);color:var(--sobre-sec)">Aa</i><i style="background:var(--c1);color:var(--sobre-c1)">Aa</i><i style="background:var(--c2);color:var(--sobre-c2)">Aa</i><i style="background:var(--c3);color:var(--sobre-c3)">Aa</i><i style="background:var(--marca);color:var(--sobre-marca)">Aa</i></div>'; }; pintar(); e.pintar = pintar; return e; };
  const leerColores = (t) => [...String(t).matchAll(/(?:^|[^0-9a-z])([0-9a-f]{6})(?![0-9a-z])/gi)].map((x) => '#' + x[1].toUpperCase());
  const nuevaPaleta = (E, A) => {
    let col = ['#552C0E', '#F6F0E3', '#83C994', '#ECC45D', '#D97861']; const nombre = h('input', { type: 'text', maxlength: 40, id: 'pn', oninput: () => { err.textContent = ''; } }), lista = h('div', { class: 'cols' }), vista = h('div', {}), err = h('p', { class: 'avisos', role: 'alert' });
    const ver = () => vista.replaceChildren(muestra(L.armarPaleta('', col)));
    const pintar = () => { lista.replaceChildren(...col.map((x, i) => U.hex('Color ' + (i + 1), x, (v) => { col[i] = v; ver(); }, col.length > 2 && ib('Quitar color ' + (i + 1), 'cerrar', () => { col.splice(i, 1); pintar(); }))), col.length < 10 ? bt('Agregar color', 'mas', () => { col.push('#C6ACD8'); pintar(); }) : ''); ver(); };
    const pegar = h('input', { type: 'text', id: 'pp', placeholder: '#83C994, #552C0E… o un enlace de coolors.co', oninput: () => { const c = leerColores(pegar.value).slice(0, 10); if (c.length > 1) { col = c; pintar(); } } });
    const d = h('dialog', { class: 'dialogo ancho', 'aria-label': 'Paleta nueva' }, h('form', { class: 'cuerpo', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!nombre.value.trim()) { err.textContent = 'Ponle un nombre a la paleta.'; nombre.focus(); return; } const p = L.armarPaleta(nombre.value.trim(), col); E.doc.paletas.push(p); E.paletaE = p.id; d.close(); A.cambio(); A.pintar(); } },
      h('div', { class: 'fila entre' }, h('h2', {}, 'Paleta nueva'), ib('Cerrar', 'cerrar', () => d.close())), h('div', { class: 'campo' }, h('label', { for: 'pn' }, 'Nombre'), nombre), h('div', { class: 'campo' }, h('label', { for: 'pp' }, 'Pegar varios colores'), pegar), lista, ayuda('El más oscuro queda para los textos y el más claro para el fondo. Después puedes cambiar el papel de cada uno.'), vista, err, h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), h('button', { class: 'bt fuerte' }, 'Crear paleta'))));
    pintar(); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  };
  const pPaletas = (E, A) => {
    const a = E.doc.apariencia, c = () => A.cambio(), r = () => { A.cambio(); A.pintar(); }, x = E.doc.paletas.find((p) => p.id === E.paletaE);
    if (x) {
      const avisos = h('div', { class: 'avisos', role: 'status' }), v = muestra(x), ya = a.paleta === x.id, k = x.colores;
      const cambia = () => { v.pintar(); avisos.replaceChildren(...alertas([[k.tinta, k.fondo, 'El texto sobre el fondo'], [k.suave, k.fondo, 'El texto secundario sobre el fondo'], [k.tinta, k.superficie, 'El texto sobre las tarjetas'], [k['sobre-marca'], k.marca, 'El texto claro sobre el bloque oscuro']])); };
      const mueve = () => { cambia(); c(); }; cambia(); x.muestras = x.muestras || [];
      return [h('div', { class: 'volver' }, bt('Todas las paletas', 'chevIzq', () => { E.paletaE = null; A.pintar(); }, 'plano')), v, avisos,
        ya ? h('p', { class: 'ayuda' }, 'Es la paleta principal del sitio.') : bt('Usar como paleta principal', 'check', () => { a.paleta = x.id; r(); U.aviso(`«${x.nombre}» es ahora la paleta principal.`); }, 'fuerte'),
        U.texto('Nombre', x.nombre, (t) => { x.nombre = t; c(); }, { max: 40 }),
        h('section', { class: 'aparte' }, h('h2', {}, 'Para qué se usa cada color'), h('div', { class: 'cols' }, L.papeles.map(([p, t]) => U.hex(t, k[p], (q) => { k[p] = q; mueve(); })))),
        h('section', { class: 'aparte' }, h('h2', {}, 'Otras muestras'), ayuda('Colores extra que quieres tener a la mano al diseñar los bloques.'), h('div', { class: 'cols' }, x.muestras.map((m) => U.hex('Muestra', m.color, (q) => { m.color = q; mueve(); }, ib('Quitar muestra', 'cerrar', () => { x.muestras = x.muestras.filter((y) => y !== m); r(); })))), x.muestras.length < 16 && bt('Agregar muestra', 'mas', () => { x.muestras.push({ id: L.id('m'), color: '#C6ACD8' }); r(); })),
        E.doc.paletas.length > 1 && bt('Borrar esta paleta', 'basura', async () => { if (await U.confirmar('¿Borrar esta paleta?', 'Lo que use sus colores vuelve al color automático.', 'Borrar')) { E.doc.paletas = E.doc.paletas.filter((y) => y !== x); [...E.doc.paginas.flatMap((y) => y.bloques), E.doc.pie].forEach((b) => { if (b.diseno.paleta === x.id) b.diseno.paleta = ''; if (String(b.diseno.fondo).startsWith(`pal:${x.id}:`)) b.diseno.fondo = L.bloques[b.tipo].fondo || 'fondo'; }); if (ya) a.paleta = E.doc.paletas[0].id; E.paletaE = null; r(); } })];
    }
    return [ayuda('La principal da el color a todo el sitio. Cada bloque puede usar otra o cambiar colores sueltos en su pestaña Diseño.'),
      h('div', { class: 'pals', role: 'radiogroup', 'aria-label': 'Paleta principal' }, E.doc.paletas.map((p) => h('div', { class: 'pal-f' }, h('label', { class: 'pal' }, h('input', { type: 'radio', name: 'pal', checked: p.id === a.paleta, onchange: () => { a.paleta = p.id; r(); } }), h('span', { class: 'mu' }, ['fondo', 'acento', 'sec', 'c1', 'c2', 'c3', 'marca'].map((k) => h('i', { style: 'background:' + p.colores[k] }))), h('b', {}, p.nombre), h('small', {}, p.id === a.paleta ? 'Principal' : 'Tocar para usarla')),
        h('div', { class: 'fila' }, bt('Editar', null, () => { E.paletaE = p.id; A.pintar(); }, 'chico'), ib('Duplicar ' + p.nombre, 'duplicar', () => { const q = L.copiar(p); q.id = L.id('p'); q.nombre = p.nombre + ' (copia)'; E.doc.paletas.push(q); E.paletaE = q.id; r(); }))))),
      bt('Paleta nueva', 'mas', () => nuevaPaleta(E, A), 'ancho'),
      h('section', { class: 'aparte' }, U.segmentos('Letra de los titulares', a.titulares, [['fraunces', 'Fraunces, con serifa'], ['texto', 'La misma de los textos']], (v) => { a.titulares = v; c(); }), U.segmentos('Esquinas', a.esquinas, [['rectas', 'Rectas'], ['suaves', 'Suaves'], ['redondas', 'Redondas']], (v) => { a.esquinas = v; c(); }))];
  };

  /* ---------- Marca · Encabezado ---------- */
  const pEncabezado = (E, A) => {
    const m = E.doc.menu, e = m.estilo, l = E.doc.marca.logos.principal, avisos = h('div', { class: 'avisos', role: 'status' }), cs = [];
    const revisar = () => { const x = L.estiloMenu(E.doc); avisos.replaceChildren(...alertas([[x.texto, x.fondo, 'El texto del encabezado'], [x.sobreBoton, x.boton, 'El texto del botón']])); }; revisar();
    const c = () => { A.cambio(); revisar(); cs.forEach((x) => x.ver()); }, r = () => { A.cambio(); A.pintar(); }, seg = (t, k, op, re) => U.segmentos(t, e[k], op, (v) => { e[k] = v; if (re) r(); else c(); });
    const color = (k, t) => { const x = U.color(t, e[k], (v) => { e[k] = v; c(); }, { doc: E.doc, auto: () => L.estiloMenu(E.doc)[k] }); cs.push(x); return x; };
    return [U.segmentos('Qué se muestra', l.modo, [['logo', 'Solo el logo'], ['ambos', 'Logo y nombre'], ['texto', 'Solo el nombre']], (v) => { l.modo = v; r(); }),
      l.modo !== 'logo' && U.tamano('Tamaño del nombre', e.nombreTam, 14, 48, (v) => { e.nombreTam = v; c(); }), l.modo === 'ambos' && U.si('Mostrar el nombre también en el celular', e.nombreMovil, (v) => { e.nombreMovil = v; c(); }),
      l.modo !== 'texto' && h('div', { class: 'fila' }, bt('Elegir logo y tamaño', 'marca', () => { E.pestM = 'logo'; A.pintar(); })),
      h('section', { class: 'aparte' }, h('h2', {}, 'Orden'), U.segmentos('En el computador', m.tipo, [['superior', 'Arriba'], ['lateral', 'A un lado']], (v) => { m.tipo = v; r(); }),
        m.tipo === 'superior' ? [U.segmentos('Al bajar por la página', m.comportamiento, [['normal', 'Se queda arriba'], ['fijo', 'Acompaña'], ['flotante', 'Barra flotante']], (v) => { m.comportamiento = v; c(); }), seg('Lugar del logo', 'logoLugar', [['izquierda', 'Izquierda'], ['centro', 'Centro']]), seg('Lugar de los enlaces', 'enlacesLugar', [['izquierda', 'Izquierda'], ['centro', 'Centro'], ['derecha', 'Derecha']]), seg('Ancho', 'ancho', [['normal', 'Como el contenido'], ['completo', 'Toda la pantalla']]), seg('Alto', 'aire', [['compacto', 'Bajo'], ['normal', 'Normal'], ['amplio', 'Alto']]), seg('Borde', 'borde', [['ninguno', 'Ninguno'], ['linea', 'Línea'], ['sombra', 'Sombra']])] : ayuda('Quien visita el sitio puede plegarlo a una franja de íconos.')),
      h('section', { class: 'aparte' }, h('h2', {}, 'Colores'), h('div', { class: 'cols-b' }, color('fondo', 'Fondo'), color('texto', 'Texto'), color('marcado', 'Página actual'), color('boton', 'Botón'), color('sobreBoton', 'Texto del botón')), avisos),
      h('section', { class: 'aparte' }, h('h2', {}, 'Botón destacado'), U.texto('Texto', m.boton.texto, (v) => { m.boton.texto = v; c(); }, { max: 30, ayuda: 'Vacío: no sale.' }), U.destino('¿A dónde lleva?', m.boton.destino, (v) => { m.boton.destino = v; c(); }, E.doc))];
  };

  /* ---------- Marca · Menú ---------- */
  const pMenu = (E, A) => {
    const m = E.doc.menu, e = m.estilo, cs = [], c = () => { A.cambio(); cs.forEach((x) => x.ver()); }, r = () => { A.cambio(); A.pintar(); };
    const color = (k, t) => { const x = U.color(t, e[k], (v) => { e[k] = v; c(); }, { doc: E.doc, auto: () => L.estiloMenu(E.doc)[k] }); cs.push(x); return x; };
    return [U.repetir({ nombre: 'Enlaces', uno: 'enlace', max: 12, nuevo: () => ({ texto: 'Enlace', destino: '', icono: 'libro', menu: true, pestana: false }) }, m.items, c, (x, av) => [U.texto('Texto', x.texto, (v) => { x.texto = v; av(); }, { max: 30 }), U.destino('¿A dónde lleva?', x.destino, (v) => { x.destino = v; av(); }, E.doc), U.si('Sale en el menú', x.menu, (v) => { x.menu = v; av(); }), U.si('Sale en las pestañas del celular', x.pestana, (v) => { x.pestana = v; av(); }), U.icono('Ícono', x.icono, (v) => { x.icono = v; av(); })]),
      h('section', { class: 'aparte' }, h('h2', {}, 'Letra'), U.tamano('Tamaño de los enlaces', e.tam, 13, 22, (v) => { e.tam = v; c(); }), U.si('En mayúsculas', e.mayusculas, (v) => { e.mayusculas = v; c(); }), U.segmentos('La página actual se marca con', e.activo, [['negrita', 'Negrita'], ['subrayado', 'Línea'], ['pildora', 'Fondo']], (v) => { e.activo = v; c(); })),
      h('section', { class: 'aparte' }, h('h2', {}, 'Pestañas del celular'), U.si('Mostrarlas abajo', m.pestanas, (v) => { m.pestanas = v; r(); }, 'Salen máximo cinco.'), m.pestanas && h('div', { class: 'cols-b' }, color('pestFondo', 'Fondo'), color('pestTexto', 'Íconos y texto'), color('pestMarca', 'Página actual'))),
      h('section', { class: 'aparte' }, h('h2', {}, 'Inicio de sesión'), U.si('Mostrar el enlace para ingresar', m.ingresar.visible, (v) => { m.ingresar.visible = v; c(); }), U.texto('Texto', m.ingresar.texto, (v) => { m.ingresar.texto = v; c(); }, { max: 24 }), U.si('Permitir que cada quien cree su cuenta', !!m.ingresar.registro, (v) => { m.ingresar.registro = v; c(); }), ayuda('También enciende «Olvidé mi contraseña». Actívalo cuando el correo del sitio ya funcione: los pasos están en GUIA-REGISTRO.md.'), U.texto('Entrar con Google: ID de cliente', m.ingresar.google, (v) => { m.ingresar.google = v.trim(); c(); }, { max: 200, ejemplo: '…apps.googleusercontent.com', ayuda: 'Vacío: el botón de Google no sale. Los pasos están en GUIA-GOOGLE.md. Aquí nunca va el secreto.' }))];
  };

  /* ---------- Marca · Pie ---------- */
  const pPie = (E, A) => {
    const b = E.doc.pie, def = L.bloques.pie, s = E.pestPie || 'contenido', p = (id, t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(s === id), onclick: () => { E.pestPie = id; A.pintar(); } }, t);
    return [h('div', { class: 'pest', role: 'tablist', 'aria-label': 'Pie' }, p('contenido', 'Contenido'), p('diseno', 'Diseño')), s === 'contenido' ? h('div', { class: 'cuerpo' }, def.campos.map((x) => U.campo(x, b.contenido, () => A.cambio(), E)), ayuda('Instagram y WhatsApp salen de Datos. El logo se elige en Logo.')) : L.panelDiseno(E, A, b)];
  };

  /* ---------- Marca · Ícono ---------- */
  const pIcono = (E, A) => {
    const m = E.doc.marca, g = m.logos, i = (m.icono = Object.assign({}, L.ICONOS[2], m.icono)), propio = i.figura === 'propio', ver = h('div', { class: 'ico-v' }), cs = [];
    const pintar = () => { const u = L.iconoUrl(E.doc), img = (t) => h('img', { src: u, width: t, height: t, alt: '' }); ver.replaceChildren(h('div', { class: 'ico-tab' }, img(16), h('span', {}, m.nombre + ' · Clubes de lectura'), ic('cerrar', 12)), h('div', { class: 'ico-tab osc' }, img(16), h('span', {}, m.nombre + ' · Clubes de lectura'), ic('cerrar', 12)), h('div', { class: 'fila ico-g' }, img(128), img(64), img(32), img(16))); }; pintar();
    const c = () => { A.cambio(); pintar(); cs.forEach((x) => x.ver()); }, r = () => { A.cambio(); A.pintar(); };
    const color = (k, t, de) => { const x = U.color(t, i[k], (v) => { i[k] = v || de; c(); }, { doc: E.doc, auto: de, nada: 'El de la marca' }); cs.push(x); return x; };
    const bajar = async () => { for (const [t, forma, nombre] of [[192, i.forma === 'libre' ? 'cuadrado' : i.forma, 'icono-192.png'], [512, i.forma === 'libre' ? 'cuadrado' : i.forma, 'icono-512.png'], [512, 'cuadrado', 'icono-borde-512.png']]) { const im = new Image(); im.src = L.svgUrl(L.iconoSvg(E.doc, nombre.includes('borde') ? Object.assign({}, i, { tam: Math.min(60, i.tam) }) : i, forma)); await im.decode(); const cv = document.createElement('canvas'); cv.width = cv.height = t; cv.getContext('2d').drawImage(im, 0, 0, t, t); const a = h('a', { href: cv.toDataURL('image/png'), download: nombre }); document.body.append(a); a.click(); a.remove(); await new Promise((s) => setTimeout(s, 350)); } };
    return [ver, h('fieldset', { class: 'campo' }, h('legend', {}, 'Opciones'), h('div', { class: 'icos' }, L.ICONOS.map((o, k) => { const si = !propio && Object.keys(o).every((q) => o[q] === i[q]); return h('button', { type: 'button', 'aria-label': `Opción ${k + 1}`, 'aria-pressed': String(si), onclick: () => { m.icono = L.copiar(o); r(); } }, h('img', { src: L.svgUrl(L.iconoSvg(E.doc, o)), alt: '', width: 48, height: 48 })); }))),
      !propio && h('section', { class: 'aparte' }, h('h2', {}, 'Personalizar'), U.segmentos('Figura', i.figura, L.FIGURAS_ICONO, (v) => { i.figura = v; r(); }), U.segmentos('Forma', i.forma, L.FORMAS_ICONO, (v) => { i.forma = v; r(); }),
        h('div', { class: 'cols-b' }, i.forma !== 'libre' && color('fondo', 'Fondo', '#552C0E'), color('color', 'Figura', '#83C994'), i.figura === 'coma-mi' && color('detalle', 'El «mi»', '#FFFFFF'), i.figura === 'ele' && color('detalle', 'La coma', '#83C994')), porciento('Tamaño de la figura', i.tam, 30, 100, (v) => { i.tam = v; c(); }), i.figura === 'coma-mi' && ayuda('En la pestaña del navegador el «mi» casi no se lee. La coma sola se reconoce mejor.')),
      h('section', { class: 'aparte' }, h('h2', {}, 'Usar una imagen propia'), U.imagen('Archivo', (g.icono || {}).url, (v) => { g.icono = { url: v }; i.figura = v ? 'propio' : 'coma'; r(); }, { carpeta: 'marca', maximo: 512, clase: 'logo-caja', ayuda: 'Cuadrada. Mientras esté puesta, reemplaza las opciones de arriba.' }), g.icono && g.icono.url && !propio && bt('Volver a usar mi imagen', 'check', () => { i.figura = 'propio'; r(); })),
      !propio && h('section', { class: 'aparte' }, h('h2', {}, 'Ícono de la app instalada'), ayuda('Ese no cambia desde aquí: el celular lo toma de los archivos del sitio. Descarga estos tres y reemplázalos en la carpeta assets/iconos.'), bt('Descargar los íconos de la app', 'descarga', bajar))];
  };

  /* ---------- Marca · Datos ---------- */
  const pDatos = (E, A) => { const m = E.doc.marca, c = () => A.cambio(); return [U.texto('Nombre', m.nombre, (v) => { m.nombre = v; c(); }, { max: 60 }), U.texto('Instagram', m.instagram, (v) => { m.instagram = v; c(); }, { ejemplo: 'leemialma', max: 40 }), U.texto('WhatsApp', m.whatsapp, (v) => { m.whatsapp = v; c(); }, { ejemplo: '57 300 000 0000', max: 24, ayuda: 'Con el 57 adelante. Al ponerlo aparecen los botones de WhatsApp.' })]; };

  const PEST = [['logo', 'Logo', pLogo], ['paletas', 'Paletas', pPaletas], ['encabezado', 'Encabezado', pEncabezado], ['menu', 'Menú', pMenu], ['pie', 'Pie', pPie], ['icono', 'Ícono', pIcono], ['datos', 'Datos', pDatos]];
  S.marca.dibujar = (E, A) => {
    const s = PEST.find(([k]) => k === E.pestM) || PEST[0]; E.pestM = s[0];
    return [cabeza('Marca', 'Lo que se repite en todo el sitio. Los cambios salen al publicar.'), h('div', { class: 'pest pest-m', role: 'tablist', 'aria-label': 'Marca' }, PEST.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === s[0]), 'data-pest': k, onclick: () => { E.pestM = k; E.paletaE = null; A.pintar(); A.vista(true); } }, t))), ...s[2](E, A)];
  };
})();
