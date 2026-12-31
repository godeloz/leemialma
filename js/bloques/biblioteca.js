/* Biblioteca: los libros leídos en los clubes, para explorarlos, y la ficha de
   cada uno. El catálogo es el mismo de la sección Libros: aquí solo salen los
   que se leyeron o se están leyendo. Los filtros viajan en la dirección. */
(function () {
  const L = window.LMA, e = L.esc;
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const VISTAS = [['cuadricula', 'Cuadrícula', 'rejilla'], ['lista', 'Lista', 'lista'], ['estante', 'Estante', 'album'], ['linea', 'Línea de tiempo', 'linea']];
  const EXT = { corto: ['algo corto', 'Corto: menos de 160 páginas', (n) => n < 160], medio: ['algo mediano', 'Mediano: de 160 a 320', (n) => n >= 160 && n <= 320], largo: ['algo largo', 'Largo: más de 320', (n) => n > 320] };
  const ORDENES = [['', 'Como los leímos'], ['titulo', 'Título'], ['autor', 'Autor'], ['corto', 'Más cortos'], ['pais', 'País'], ['mejor', 'Mejor calificados']];
  const CLAVES = ['ext', 'genero', 'tema', 'club', 'pais', 'anio', 'q', 'orden'], K = 'lma:biblioteca-vista';
  const llano = (t) => L.slug(t).replace(/-/g, ' '), bajo = (t) => t.charAt(0).toLowerCase() + t.slice(1), n1 = (n, uno, dos) => `${n} ${n === 1 ? uno : dos}`;
  const chico = () => matchMedia('(max-width:700px)').matches;

  /* ---------- Datos ---------- */
  L.mesLargo = (m) => (/^\d{4}-\d{2}$/.test(m || '') ? `${MESES[+m.slice(5) - 1]} de ${m.slice(0, 4)}` : /^\d{4}$/.test(m || '') ? m : '');
  L.cuandoLeido = (x) => L.mesLargo(x.mes) || x.cuando || '';
  const enBiblioteca = (x) => x.estado === 'leido' || x.estado === 'leyendo';
  let memo = {}, elegida = '';
  // Cada libro con sus lecturas, de la más reciente a la más antigua; sin fecha, al final
  const catalogo = (ctx) => {
    if (memo.a === ctx.libros && memo.b === ctx.lecturas) return memo.lista;
    const por = {}; ctx.lecturas.forEach((x) => { const c = enBiblioteca(x) && ctx.clubes.find((y) => y.id === x.club); if (c) (por[x.libro] = por[x.libro] || []).push(Object.assign({}, x, { club: c })); });
    const visto = new Set(), lista = [];
    ctx.lecturas.forEach((x) => { if (por[x.libro] && !visto.has(x.libro)) { visto.add(x.libro); const l = ctx.libros.find((y) => y.id === x.libro); if (l) lista.push(Object.assign({}, l, { lecturas: por[x.libro].sort((a, b) => (b.estado === 'leyendo') - (a.estado === 'leyendo') || (b.mes || '').localeCompare(a.mes || '')) })); } });
    lista.forEach((l, i) => { l.i = i; l.leyendo = l.lecturas.some((x) => x.estado === 'leyendo'); l.ultima = l.lecturas.reduce((m, x) => ((x.mes || '') > m ? x.mes : m), ''); l.clubes = [...new Map(l.lecturas.map((x) => [x.club.id, x.club])).values()]; l.cats = l.categorias || []; });
    lista.sort((a, b) => b.leyendo - a.leyendo || b.ultima.localeCompare(a.ultima) || a.i - b.i);
    memo = { a: ctx.libros, b: ctx.lecturas, lista }; return lista;
  };
  const cats = (ctx, tipo) => (ctx.categorias || []).filter((c) => c.tipo === tipo);
  const sueltas = (l) => l.lecturas.filter((x) => x.estado === 'leido').length;

  const B = (L.biblioteca = {
    catalogo, cats, EXT,
    pagina: (doc) => doc.paginas.find((p) => p.bloques.some((b) => b.tipo === 'biblioteca')),
    // El libro que pide la dirección, si la hay: #/biblioteca/hamnet
    libro: (ctx, r) => { const p = B.pagina(ctx.doc); return p && r.ancla && p.slug === r.slug ? catalogo(ctx).find((l) => l.id === r.ancla) || null : null; },
    href: (ctx, id) => { const p = B.pagina(ctx.doc); return p && catalogo(ctx).some((l) => l.id === id) ? `#/${encodeURIComponent(p.slug)}/${encodeURIComponent(id)}` : ''; },
    cumple: (ctx, l, regla) => { const [k, v] = [regla.split(':')[0], regla.slice(regla.indexOf(':') + 1)]; return k === 'ext' ? !!(l.paginas && EXT[v] && EXT[v][2](l.paginas)) : k === 'pais' ? l.pais === v : k === 'cat' ? l.cats.includes(v) : k === 'club' ? l.clubes.some((c) => c.id === v) : k === 'orden'; },
    alto: 0, mas: ''
  });

  /* ---------- Filtros ---------- */
  const leer = () => { const p = new URLSearchParams(location.hash.split('?')[1] || ''), s = {}; CLAVES.concat('estante').forEach((k) => { s[k] = (p.get(k) || '').slice(0, 80); }); if (!EXT[s.ext]) s.ext = ''; if (!ORDENES.some(([k]) => k === s.orden)) s.orden = ''; return s; };
  const escribir = (s) => { const p = new URLSearchParams(); CLAVES.concat('estante').forEach((k) => { if (s[k]) p.set(k, s[k]); }); const q = p.toString(); history.replaceState(null, '', (location.hash.split('?')[0] || '#/') + (q ? '?' + q : '')); };
  const pasa = (ctx, l, s, menos) => {
    const si = (k) => k !== menos && s[k];
    if (si('ext') && !(l.paginas && EXT[s.ext][2](l.paginas))) return false;
    if (si('genero') && !l.cats.includes(s.genero)) return false;
    if (si('tema') && !l.cats.includes(s.tema)) return false;
    if (si('club') && !l.clubes.some((c) => c.id === s.club)) return false;
    if (si('pais') && l.pais !== s.pais) return false;
    if (si('anio') && !l.lecturas.some((x) => (x.mes || '').slice(0, 4) === s.anio && (!s.club || x.club.id === s.club))) return false;
    if (si('estante')) { const t = (ctx.estantes || []).find((x) => x.id === s.estante); if (t && !t.libros.includes(l.id)) return false; }
    return !si('q') || llano(l.titulo + ' ' + l.autor).includes(llano(s.q));
  };
  const hayFiltros = (s) => CLAVES.concat('estante').some((k) => s[k]);
  const ordenar = (lista, s, ctx) => {
    const pr = (l) => ((ctx.promedios || {})[l.id] || [0])[0];
    const t = (k) => (a, b) => (a[k] || 'zzz').localeCompare(b[k] || 'zzz', 'es');
    const f = { titulo: t('titulo'), autor: t('autor'), corto: (a, b) => (a.paginas || 1e5) - (b.paginas || 1e5), pais: (a, b) => t('pais')(a, b) || t('titulo')(a, b), mejor: (a, b) => pr(b) - pr(a) }[s.orden];
    return f ? [...lista].sort(f) : lista;
  };

  /* ---------- Piezas ---------- */
  const punto = (c) => `<span class="bi-club"><span class="punto" style="background:var(--${e(c.color)})"></span>${e(c.nombre)}</span>`;
  const enlace = (ctx, l, dentro, clase, extra = '') => `<a class="${clase}" href="${e(B.href(ctx, l.id))}" aria-label="Ver la ficha de ${e(l.titulo)}${l.autor ? ', de ' + e(l.autor) : ''}"${extra}>${dentro}</a>`;
  const nota = (l) => (l.leyendo ? 'Lo estamos leyendo' : sueltas(l) > l.clubes.length ? `Leído ${sueltas(l)} veces` : '');
  const datos = (ctx, l) => [cats(ctx, 'genero').filter((c) => l.cats.includes(c.id)).map((c) => c.nombre).join(', '), l.paginas ? `${l.paginas} páginas` : '', l.pais].filter(Boolean).join(' · ');
  const frase1 = (t) => { const m = /^.{40,}?[.!?…](?=\s|$)/.exec(String(t || '').replace(/\s+/g, ' ')); return m ? m[0] : String(t || ''); };
  const tono = (l) => { let n = 0; for (const ch of String(l.id)) n = (n * 31 + ch.charCodeAt(0)) >>> 0; const a = l.arte || {}; return { t: L.tonosPortada[(a.tono == null ? n : a.tono) % L.tonosPortada.length], n }; };
  const lomo = (l, k = 1) => { const { t, n } = tono(l), w = Math.max(l.titulo.length > 26 ? 50 : 34, Math.min(66, 24 + Math.round((l.paginas || 220) / 12))); return { t, w: Math.round(w * k), h: Math.round((196 + (n % 5) * 13) * k) }; };

  // Con Mis libros encendido, cada libro trae «Quiero leer» y su promedio
  const mio = (ctx) => !!L.mis && !ctx.vista && L.mis.hay(ctx);
  const cuadricula = (ctx, lista) => `<ul class="bi-cu">${lista.map((l) => `<li>${enlace(ctx, l, L.portada(l), 'bi-tapa')}<div class="${mio(ctx) ? 'bi-dos' : ''}"><div><p class="t-libro">${e(l.titulo)}</p><p class="nota">${e(l.autor)}</p><p class="bi-cl">${l.clubes.map(punto).join('')}</p>${mio(ctx) ? L.mis.promedio(ctx, l) : ''}${nota(l) ? `<p class="bi-n">${nota(l)}</p>` : ''}</div>${mio(ctx) ? L.mis.boton(l) : ''}</div></li>`).join('')}</ul>`;
  const enLista = (ctx, lista) => `<ul class="bi-li${mio(ctx) ? ' con-mio' : ''}">${lista.map((l) => `<li>${enlace(ctx, l, L.portada(l), 'bi-tapa', ' tabindex="-1"')}<div class="bi-li-a"><p>${enlace(ctx, l, e(l.titulo), 't-libro')}</p><p class="nota">${e(l.autor)}</p><p class="bi-cl">${l.clubes.map(punto).join('')}</p>${nota(l) ? `<p class="bi-n">${nota(l)}</p>` : ''}</div><div class="bi-li-b"><p>${L.linea(frase1(l.sinopsis))}</p><p class="nota">${e(datos(ctx, l))}</p>${mio(ctx) ? L.mis.promedio(ctx, l) : ''}</div>${mio(ctx) ? L.mis.boton(l) : ''}</li>`).join('')}</ul>`;
  const enEstante = (ctx, lista) => `<div class="bi-es">${lista.map((l) => { const x = lomo(l); return enlace(ctx, l, `<span style="width:${x.w}px;height:${x.h}px;background:${x.t[0]};color:${x.t[1]};border-color:${x.t[2]}"><b>${e(l.titulo)}</b></span>`, 'bi-lomo', ` title="${e(l.titulo)}, ${e(l.autor)}"`); }).join('')}</div>`;
  const enLinea = (ctx, lista, s) => {
    const g = {}, con = new Set();
    lista.forEach((l) => l.lecturas.forEach((x) => { if (x.mes && (!s.club || x.club.id === s.club) && (!s.anio || x.mes.slice(0, 4) === s.anio)) { con.add(l.id); const m = (g[x.mes] = g[x.mes] || new Map()), y = m.get(l.id) || { l, clubes: [] }; if (!y.clubes.includes(x.club)) y.clubes.push(x.club); m.set(l.id, y); } }));
    const sin = lista.filter((l) => !con.has(l.id));
    return `${Object.keys(g).length ? `<ol class="bi-ti">${Object.keys(g).sort((a, b) => b.localeCompare(a)).map((m) => `<li><h3><span>${m.slice(0, 4)}</span>${m.length > 4 ? ` ${MESES[+m.slice(5) - 1]}` : ''}</h3><div>${[...g[m].values()].map(({ l, clubes }) => enlace(ctx, l, `${L.portada(l)}<span><span class="t-libro">${e(l.titulo)}</span><span class="nota">${e(l.autor)}</span>${clubes.map(punto).join('')}</span>`, 'bi-ti-l')).join('')}</div></li>`).join('')}</ol>` : ''}${sin.length ? `<h3 class="t-tarjeta bi-sin">Sin fecha todavía</h3><ul class="bi-sin-l">${sin.map((l) => `<li>${enlace(ctx, l, e(l.titulo), 'enlace')}</li>`).join('')}</ul>` : ''}`;
  };

  /* ---------- La sección ---------- */
  const armar = (b, ctx) => {
    const c = b.contenido, todo = catalogo(ctx), s = leer(), hayFechas = todo.some((l) => l.ultima);
    const vistas = VISTAS.filter(([k]) => c['v_' + k] !== false && (k !== 'linea' || hayFechas));
    const guardada = ctx.vista ? '' : elegida || (() => { try { return localStorage.getItem(K); } catch (x) { return ''; } })();
    const cual = [guardada, c.vista, 'cuadricula'].find((k) => vistas.some(([v]) => v === k)) || (vistas[0] || VISTAS[0])[0];
    // Una categoría u otro filtro que ya no existe no deja la página vacía
    if (s.genero && !cats(ctx, 'genero').some((x) => x.id === s.genero)) s.genero = ''; if (s.tema && !cats(ctx, 'tema').some((x) => x.id === s.tema)) s.tema = ''; if (s.club && !ctx.clubes.some((x) => x.id === s.club)) s.club = ''; if (s.estante && !(ctx.estantes || []).some((x) => x.id === s.estante)) s.estante = '';
    return { todo, s, vistas, cual, lista: ordenar(todo.filter((l) => pasa(ctx, l, s)), s, ctx) };
  };
  const zonas = {
    frase(b, ctx, a, panel) {
      if (b.contenido.frase === false) return '';
      const { s, todo } = a, nom = (tipo, id) => (cats(ctx, tipo).find((x) => x.id === id) || {}).nombre;
      const cuenta = (tipo, k) => cats(ctx, tipo).map((x) => [x.id, x.nombre, todo.filter((l) => l.cats.includes(x.id) && pasa(ctx, l, s, k)).length]).filter((x) => x[2] || x[0] === s[k]);
      const partes = [['ext', s.ext ? EXT[s.ext][0] : 'cualquier libro', '']];
      if (cats(ctx, 'genero').length) partes.push(['genero', s.genero ? bajo(nom('genero', s.genero)) : 'cualquier género', ' de ']);
      if (cats(ctx, 'tema').length) partes.push(['tema', s.tema ? bajo(nom('tema', s.tema)) : 'cualquier tema', ' sobre ']);
      const op = panel === 'ext' ? [['', 'Cualquier libro'], ...Object.entries(EXT).map(([k, v]) => [k, v[1], todo.filter((l) => l.paginas && v[2](l.paginas) && pasa(ctx, l, s, 'ext')).length])] : panel ? [['', panel === 'genero' ? 'Cualquier género' : 'Cualquier tema'], ...cuenta(panel, panel)] : [];
      return `<p class="bi-frase">Quiero leer ${partes.map(([k, t, antes]) => `${antes}<button type="button" data-k="f-${k}" data-panel="${k}" aria-expanded="${panel === k}" class="${s[k] ? 'si' : ''}">${e(t)}</button>`).join('')}.</p>${op.length ? `<div class="bi-panel chips" role="group" aria-label="${{ ext: 'Extensión', genero: 'Género', tema: 'Tema' }[panel]}">${op.map(([v, t, n]) => `<button type="button" class="chip" data-k="o-${e(v)}" data-pon="${panel}" data-v="${e(v)}" aria-pressed="${s[panel] === v}">${e(t)}${n == null ? '' : ` <small>${n}</small>`}</button>`).join('')}</div>` : ''}`;
    },
    estantes(b, ctx, a, panel) {
      if (b.contenido.estantes === false || hayFiltros(a.s) || panel) return '';
      const x = (ctx.estantes || []).map((t) => ({ t, l: t.regla === 'libros' ? t.libros.map((id) => a.todo.find((l) => l.id === id)).filter(Boolean) : a.todo.filter((l) => B.cumple(ctx, l, t.regla)) })).filter((y) => y.l.length);
      if (!x.length) return '';
      const fondos = [2, 4, 1, 3, 0, 7];
      return `<div class="bi-ests">${x.map(({ t, l }, i) => { const p = t.regla === 'orden:pais', T = L.tonosPortada[fondos[i % fondos.length]], paises = new Set(l.map((y) => y.pais).filter(Boolean)).size; return `<button type="button" class="bi-est" data-est="${e(t.id)}" style="background:${T[0]}"><span><b>${e(t.nombre)}</b><small>${p ? n1(paises, 'país', 'países') : n1(l.length, 'libro', 'libros')}</small></span><span class="bi-mini" aria-hidden="true">${l.slice(0, 6).map((y, j) => { const z = tono(y); return `<i style="width:${17 + (j % 3) * 4}px;height:${84 + (z.n % 5) * 11}px;background:${z.t[1]};border-color:${z.t[2]}"></i>`; }).join('')}</span></button>`; }).join('')}</div>`;
    },
    clubes(b, ctx, a) {
      const con = ctx.clubes.filter((c) => a.todo.some((l) => l.clubes.some((x) => x.id === c.id))); if (con.length < 2) return '';
      const n = (id) => a.todo.filter((l) => pasa(ctx, l, a.s, 'club') && (!id || l.clubes.some((x) => x.id === id))).length;
      return [{ id: '', nombre: 'Todos' }, ...con].map((c) => `<button type="button" class="chip" data-k="c-${e(c.id)}" data-pon="club" data-v="${e(c.id)}" aria-pressed="${a.s.club === c.id}">${c.id ? `<span class="punto" style="background:var(--${e(c.color)})"></span>` : ''}${e(c.nombre)} <small>${n(c.id)}</small></button>`).join('');
    },
    vistas: (b, ctx, a) => (a.vistas.length < 2 ? '' : a.vistas.map(([k, t, i]) => `<button type="button" data-k="v-${k}" data-vista="${k}" aria-pressed="${a.cual === k}" aria-label="${t}" title="${t}">${L.ic(i, 20)}<span>${t}</span></button>`).join('')),
    ajustes(b, ctx, a) {
      const s = a.s, paises = [...new Set(a.todo.filter((l) => pasa(ctx, l, s, 'pais')).map((l) => l.pais).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'es')), anios = [...new Set(a.todo.flatMap((l) => l.lecturas.map((x) => (x.mes || '').slice(0, 4))).filter(Boolean))].sort().reverse();
      const sel = (k, t, op) => `<label>${t}<select data-k="s-${k}" data-sel="${k}">${op.map(([v, n]) => `<option value="${e(v)}"${s[k] === v ? ' selected' : ''}>${e(n)}</option>`).join('')}</select></label>`;
      return `${hayFiltros(s) ? '<button type="button" class="enlace bi-quitar" data-k="quitar" data-quitar>Quitar filtros</button>' : ''}${paises.length > 1 || s.pais ? sel('pais', 'País', [['', 'Todos'], ...paises.map((x) => [x, x])]) : ''}${anios.length ? sel('anio', 'Año', [['', 'Todos'], ...anios.map((x) => [x, x])]) : ''}${sel('orden', 'Orden', ORDENES.filter(([k]) => k !== 'mejor' || Object.keys(ctx.promedios || {}).length))}`;
    },
    libros(b, ctx, a) {
      if (!a.todo.length) return L.vacio(ctx, 'Todavía no hay libros leídos. Se marcan en la sección Libros.');
      if (!a.lista.length) return `<div class="bi-nada"><h3 class="t-tarjeta">Ese libro todavía no lo hemos leído.</h3><p>Cambia una de las palabras de la frase, o vuelve a ver toda la biblioteca.</p><button type="button" class="boton" data-quitar>Ver todos los libros</button></div>`;
      const firma = JSON.stringify(a.s), tope = chico() ? 12 : 24, corta = (a.cual === 'cuadricula' || a.cual === 'lista') && B.mas !== firma && a.lista.length > tope, l = corta ? a.lista.slice(0, tope) : a.lista;
      return ({ cuadricula, lista: enLista, estante: enEstante, linea: enLinea })[a.cual](ctx, l, a.s) + (corta ? `<div class="bi-mas"><button type="button" class="boton bi-hueco" data-mas="${tope}">${a.lista.length - tope === 1 ? 'Ver el que falta' : `Ver los ${a.lista.length - tope} que faltan`}</button></div>` : '');
    }
  };
  const conteo = (a) => (a.lista.length ? n1(a.lista.length, 'libro', 'libros') : 'Ningún libro');

  const si = (id, nombre, ayuda) => ({ id, nombre, tipo: 'si', ayuda });
  L.bloque({
    tipo: 'biblioteca', nombre: 'Biblioteca', que: 'Los libros leídos en los clubes, con filtros, estantes y cuatro vistas.', icono: 'album', fondo: 'fondo', diseno: { espacio: 'compacto' },
    colores: ['clubes'],
    variantes: [{ id: 'completa', nombre: 'Completa' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, si('frase', 'Mostrar la frase «Quiero leer…»'), si('estantes', 'Mostrar los estantes'),
      { id: 'vista', nombre: 'Vista con la que abre', tipo: 'opcion', opciones: VISTAS.map(([k, t]) => [k, t]), ayuda: 'Después, cada persona ve la última que usó.' },
      ...VISTAS.map(([k, t]) => si('v_' + k, 'Vista: ' + t, k === 'linea' ? 'Sale cuando haya lecturas con fecha.' : ''))],
    inicial: { titulo: 'Biblioteca', texto: '', frase: true, estantes: true, vista: 'cuadricula', v_cuadricula: true, v_lista: true, v_estante: true, v_linea: true },
    dibujar(b, ctx) {
      const a = armar(b, ctx), z = (k) => `<div data-z="${k}" class="bi-z-${k}">${zonas[k](b, ctx, a, '')}</div>`, cl = a.todo.length && new Set(a.todo.flatMap((l) => l.clubes.map((c) => c.id))).size;
      return `<div class="dentro bi"><header class="bi-cab">${b.contenido.titulo ? `<h2 class="bi-nom">${L.linea(b.contenido.titulo)}</h2>` : ''}<div class="bi-cab-d">${cl ? `<p class="nota">${n1(a.todo.length, 'libro', 'libros')} en ${n1(cl, 'club', 'clubes')}</p>` : ''}${ctx.promedios ? `<a class="bi-mis" href="#/mis-libros"><svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg>Mis libros</a>` : ''}</div></header>${b.contenido.texto ? `<p class="entrada">${L.linea(b.contenido.texto)}</p>` : ''}
      ${z('frase')}${z('estantes')}
      <div class="bi-barra"><div data-z="clubes" class="chips" role="group" aria-label="Club">${zonas.clubes(b, ctx, a)}</div><div class="bi-her"><label class="bi-busca">${L.busca}<input type="search" data-q value="${e(a.s.q)}" placeholder="Título o autor" aria-label="Buscar por título o autor"></label><div data-z="vistas" class="bi-vistas" role="group" aria-label="Cómo ver los libros">${zonas.vistas(b, ctx, a)}</div></div></div>
      <div class="bi-res"><p class="nota" role="status" data-n>${conteo(a)}</p><div data-z="ajustes" class="bi-aj">${zonas.ajustes(b, ctx, a)}</div></div>${z('libros')}</div>`;
    },
    activar(el, b, ctx) {
      let panel = '', t; const $ = (q) => el.querySelector(q);
      const pintar = (s, foco) => {
        if (s) escribir(s);
        const a = armar(b, ctx), k = foco || (el.contains(document.activeElement) && document.activeElement.dataset.k);
        el.querySelectorAll('[data-z]').forEach((z) => { const h = zonas[z.dataset.z](b, ctx, a, panel); if (z.innerHTML !== h) z.innerHTML = h; });
        const n = $('[data-n]'); if (n.textContent !== conteo(a)) n.textContent = conteo(a);
        const f = k && $(`[data-k="${CSS.escape(k)}"]`); if (f) f.focus({ preventScroll: true });
      };
      if (L.mis) L.mis.alCambiar(() => { if (el.isConnected) pintar(); });
      el.addEventListener('click', (ev) => {
        const x = ev.target.closest('button'); if (!x || ctx.vista || x.dataset.quiero) return; const d = x.dataset, s = armar(b, ctx).s;
        if (d.panel) { panel = panel === d.panel ? '' : d.panel; pintar(); }
        else if (d.pon) { const era = panel; if (d.pon !== 'club') panel = ''; pintar(Object.assign(s, { [d.pon]: d.v }), d.pon === 'club' ? '' : 'f-' + era); }
        else if (d.vista) { try { localStorage.setItem(K, d.vista); } catch (e2) { /* bloqueado */ } elegida = d.vista; pintar(); }
        else if (d.est) { const r = (ctx.estantes || []).find((y) => y.id === d.est), [k, v] = r.regla.split(':'); pintar(Object.assign(s, k === 'libros' ? { estante: r.id } : k === 'cat' ? { [(ctx.categorias.find((c) => c.id === v) || {}).tipo || 'tema']: v } : { [k]: v })); $('.bi-barra').scrollIntoView({ block: 'nearest' }); const q = $('[data-k=quitar]'); if (q) q.focus({ preventScroll: true }); }
        else if (d.mas) { B.mas = JSON.stringify(s); pintar(); const y = $(`.bi-z-libros ul>li:nth-child(${+d.mas + 1}) a`); if (y) y.focus({ preventScroll: true }); }
        else if (d.quitar != null) { panel = ''; $('[data-q]').value = ''; pintar(CLAVES.concat('estante').reduce((o, k) => Object.assign(o, { [k]: '' }), {}), 'c-'); }
      });
      el.addEventListener('change', (ev) => { const k = ev.target.dataset.sel; if (k) pintar(Object.assign(armar(b, ctx).s, { [k]: ev.target.value })); });
      $('[data-q]').addEventListener('input', (ev) => { clearTimeout(t); t = setTimeout(() => { if (el.isConnected) pintar(Object.assign(armar(b, ctx).s, { q: ev.target.value.trim() })); }, 160); });
      el.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && panel) { const k = 'f-' + panel; panel = ''; pintar(null, k); } });
    }
  });

  /* ---------- La ficha ---------- */
  const afines = (ctx, l) => {
    const todo = catalogo(ctx), a = (l.afines || []).map((id) => todo.find((x) => x.id === id)).filter((x) => x && x.id !== l.id);
    if (a.length) return a.slice(0, 6);
    // Si el equipo no los escogió: los que comparten más temas y géneros
    const peso = (x) => x.cats.reduce((n, c) => n + (l.cats.includes(c) ? (c.startsWith('t-') ? 2 : 1) : 0), 0);
    return todo.filter((x) => x.id !== l.id && peso(x) > 2).sort((x, y) => peso(y) - peso(x) || x.i - y.i).slice(0, 4);
  };
  B.dibujar = (ctx, l) => {
    const p = B.pagina(ctx.doc), base = '#/' + encodeURIComponent(p.slug), chip = (k, v, t) => `<a class="chip" href="${base}?${k}=${encodeURIComponent(v)}">${e(t)}</a>`;
    const etq = ['genero', 'tema'].flatMap((t) => cats(ctx, t).filter((c) => l.cats.includes(c.id)).map((c) => chip(t, c.id, c.nombre))).join('');
    const ed = [['Editorial', [l.editorial, l.anio].filter(Boolean).join(', ')], ['Páginas', l.paginas], ['Traducción', l.traduccion], ['Título original', l.original], ['Primera publicación', l.primera], ['País', l.pais], ['ISBN', l.isbn]].filter((x) => x[1]);
    const lec = l.lecturas.map((x) => { const mas = [L.cuandoLeido(x), x.mes && x.cuando ? x.cuando : '', x.grupo].filter(Boolean).join(' · '); return `<li><span class="punto" style="background:var(--${e(x.club.color)})"></span><div><b>${e(x.club.largo || x.club.nombre)}</b>${x.estado === 'leyendo' ? '<p class="nota">Lo estamos leyendo</p>' : ''}${mas ? `<p class="nota">${e(mas)}</p>` : ''}</div></li>`; }).join('');
    const af = afines(ctx, l), veces = sueltas(l);
    return `<article class="bloque fondo-fondo esp-compacto fl"><div class="dentro">
      <a class="fl-volver" href="${e(B.antes || base)}">${L.ic('chevIzq', 20)}${e(p.titulo)}</a>
      <div class="fl-a"><div class="fl-tapa">${L.portada(l, { pronto: true })}</div><div class="fl-t"><h1 class="fl-h${l.titulo.length > 28 ? ' largo' : ''}">${e(l.titulo)}</h1>${l.autor ? `<p class="fl-au">${e(l.autor)}</p>` : ''}${l.sinopsis ? `<div class="fl-s">${L.parrafos(l.sinopsis)}</div>` : ''}${etq ? `<div class="chips">${etq}</div>` : ''}${mio(ctx) ? '<div class="ml-caja" data-mio></div>' : ''}<div class="acciones"><button type="button" class="${mio(ctx) ? 'enlace fl-com' : 'boton'}" data-compartir>Compartir este libro</button></div></div></div>
      <div class="fl-b"><section><h2 class="t-tarjeta">${l.lecturas.every((x) => x.estado === 'leyendo') ? 'Lo estamos leyendo en' : veces > 1 ? `Lo leímos ${veces} veces` : 'Lo leímos en'}</h2><ul class="fl-l">${lec}</ul>${l.dato ? `<p class="fl-d">${L.linea(l.dato)}</p>` : ''}${l.avisos ? `<details><summary>Avisos de contenido</summary><p>${L.linea(l.avisos)}</p></details>` : ''}</section>
      ${ed.length ? `<section><h2 class="t-tarjeta">La edición</h2><dl>${ed.map(([k, v]) => `<dt>${k}</dt><dd>${e(v)}</dd>`).join('')}</dl></section>` : ''}</div>
      ${mio(ctx) ? L.mis.secciones() : ''}
      ${af.length ? `<section class="fl-af"><h2 class="t-seccion">Si te gustó este</h2>${cuadricula(ctx, af)}</section>` : ''}
    </div></article>`;
  };
  B.enEstante = enEstante;
  B.activar = (main, l, ctx) => {
    if (mio(ctx)) L.mis.activarFicha(main, l, ctx);
    const bt = main.querySelector('[data-compartir]'), txt = bt.textContent; let t;
    bt.addEventListener('click', async () => {
      const url = location.href, title = `${l.titulo}${l.autor ? ', de ' + l.autor : ''}`;
      if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, text: title, url }); } catch (x) { /* la persona cerró el menú */ } return; }
      try { await navigator.clipboard.writeText(url); bt.textContent = 'Enlace copiado'; } catch (x) { bt.textContent = 'Copia la dirección de arriba'; }
      clearTimeout(t); t = setTimeout(() => { bt.textContent = txt; }, 2500);
    });
  };
  L.busca = '<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
})();
