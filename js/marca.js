/* La marca y el diseño: logo, íconos de la pestaña, colores y estilo de cada
   bloque. Lo usan el sitio y el administrador, para que la vista previa y lo
   publicado se dibujen igual. */
(function () {
  const L = window.LMA;

  /* ---------- Trazos del logo (de marca/logo-lee-mi-alma.svg) ---------- */
  const LEE = ["M69.7 47Q69.7 44.4 72.3 44.4L84.4 44.4Q87 44.4 87 47L87 155.75Q87 156.05 87.3 156.05L131.6 156.05Q134 156.05 134 158.45L134 160.7Q134 163.1 131.6 163.1L72.3 163.1Q69.7 163.1 69.7 160.5Z", "M168.46 163.09C142.58 163.09 128.58 141.72 128.58 117.68C128.58 93.71 141.11 70 167.37 70C183.27 70 202.69 81.56 202.69 99.13C202.69 125.22 149.01 122.64 149.01 135.42C149.01 143.87 157.56 156.75 167.75 156.75C186.74 156.75 181.79 138.31 191.49 138.31C195.19 138.31 198.54 141.55 198.54 145.31C198.54 156.44 178.29 163.09 168.46 163.09ZM185.27 98.91C185.27 87.68 180.28 76.36 167.53 76.36C149.12 76.36 147.1 103 147.1 116.35C147.1 119 147.2 121.5 147.3 123.9C147.36 125.15 148 125.1 148.8 124.6C152 122.6 156.5 120.8 159.43 119.86C170.84 116.2 185.27 113.16 185.27 98.91Z", "M248.66 163.09C222.78 163.09 208.78 141.72 208.78 117.68C208.78 93.71 221.31 70 247.57 70C263.47 70 282.89 81.56 282.89 99.13C282.89 125.22 229.21 122.64 229.21 135.42C229.21 143.87 237.76 156.75 247.95 156.75C266.94 156.75 261.99 138.31 271.69 138.31C275.39 138.31 278.74 141.55 278.74 145.31C278.74 156.44 258.49 163.09 248.66 163.09ZM265.47 98.91C265.47 87.68 260.48 76.36 247.73 76.36C229.32 76.36 227.3 103 227.3 116.35C227.3 119 227.4 121.5 227.5 123.9C227.56 125.15 228.2 125.1 229 124.6C232.2 122.6 236.7 120.8 239.63 119.86C251.04 116.2 265.47 113.16 265.47 98.91Z"];
  const E_ = LEE[1];
  const ALMA = ["M50.89 177.11Q51.23 176.2 52.2 176.2L56.3 176.2Q57.27 176.2 57.61 177.11L101.52 294.88Q102.12 296.5 100.39 296.5L97.04 296.5Q96.2 296.5 95.91 295.71L84.57 264.83Q84.52 264.7 84.38 264.7L24.12 264.7Q23.98 264.7 23.93 264.83L12.59 295.71Q12.3 296.5 11.46 296.5L8.11 296.5Q6.38 296.5 6.98 294.88ZM54.72 184.21Q54.25 182.94 53.78 184.21L26.1 258.93Q26 259.2 26.29 259.2L82.21 259.2Q82.5 259.2 82.4 258.93Z", "M113.05 177.5Q113.05 176.2 114.35 176.2L117.4 176.2Q118.7 176.2 118.7 177.5L118.7 291.05Q118.7 291.25 118.9 291.25L173 291.25Q174.3 291.25 174.3 292.55L174.3 295.2Q174.3 296.5 173 296.5L114.35 296.5Q113.05 296.5 113.05 295.2Z", "M186.05 177.4Q186.05 176.2 187.25 176.2L192.34 176.2Q193.35 176.2 193.78 177.11L236.68 266.71Q237.22 267.84 237.77 266.71L280.67 177.11Q281.1 176.2 282.11 176.2L287.2 176.2Q288.4 176.2 288.4 177.4L288.4 295.3Q288.4 296.5 287.2 296.5L283.77 296.5Q282.57 296.5 282.57 295.3L282.57 186.71Q282.57 184.94 281.81 186.53L240.2 273.49Q239.77 274.4 238.76 274.4L235.69 274.4Q234.68 274.4 234.25 273.49L192.64 186.53Q191.88 184.94 191.88 186.71L191.88 295.3Q191.88 296.5 190.68 296.5L187.25 296.5Q186.05 296.5 186.05 295.3Z", "M343.89 177.11Q344.23 176.2 345.2 176.2L349.3 176.2Q350.27 176.2 350.61 177.11L394.52 294.88Q395.12 296.5 393.39 296.5L390.04 296.5Q389.2 296.5 388.91 295.71L377.57 264.83Q377.52 264.7 377.38 264.7L317.12 264.7Q316.98 264.7 316.93 264.83L305.59 295.71Q305.3 296.5 304.46 296.5L301.11 296.5Q299.38 296.5 299.98 294.88ZM347.72 184.21Q347.25 182.94 346.78 184.21L319.1 258.93Q319 259.2 319.29 259.2L375.21 259.2Q375.5 259.2 375.4 258.93Z"];
  const COMA = "M307.42 129.85C307.42 128.2 318.12 114.5 318.12 97.81C318.12 88.33 314.4 91.19 306.39 89.55C288.63 85.91 275.66 70.8 275.66 52.64C275.66 31.07 292.2 14.64 313.69 14.64C335.72 14.64 351.25 31.85 351.25 54.11C351.25 80.96 341.05 96.87 323.73 116.52C322.62 117.77 307.42 135.74 307.42 129.85Z";
  const MI = "M286.7 42.8L292.7 42.8C293.6 42.8 293.7 43.9 294.7 43.7C296.4 42.6 299 42.1 301.6 42.1C305.3 42.1 307.6 43.4 309.4 45.7C311.6 43.3 314.6 42.1 318.2 42.1C325 42.1 328.1 46.2 328.1 53.4L328.1 70.5Q328.1 71.5 327.1 71.5L321.1 71.5Q320.1 71.5 320.1 70.5L320.1 54.6C320.1 50.9 318.8 49 316 49C313.1 49 311.2 51 311.2 54.2L311.2 70.5Q311.2 71.5 310.2 71.5L304.1 71.5Q303.1 71.5 303.1 70.5L303.1 54.6C303.1 50.9 301.6 49 298.7 49C295.9 49 294.2 51.1 294.2 54.4L294.2 70.5Q294.2 71.5 293.2 71.5L286.7 71.5Q285.7 71.5 285.7 70.5L285.7 43.8Q285.7 42.8 286.7 42.8ZM331.7 43.7Q331.7 42.7 332.7 42.7L339 42.7Q340 42.7 340 43.7L340 70.5Q340 71.5 339 71.5L332.7 71.5Q331.7 71.5 331.7 70.5ZM330.8 34.55A4.8 4.8 0 1 1 340.4 34.55A4.8 4.8 0 1 1 330.8 34.55Z";
  const CAFE = '#552C0E', MENTA = '#83C994', CREMA = '#F6F0E3';
  const tr = (l) => l.map((d) => `<path d="${d}"/>`).join('');

  /* ---------- Color ----------
     Un color se guarda como referencia, para que siga a su paleta si cambia:
     '' (automático), 'acento' (un papel de la paleta del bloque),
     'pal:amapola:c1' (el color de una paleta fija) o '#A1B2C3'. */
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  L.mezcla = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  L.color = (doc, ref, pal) => {
    ref = String(ref || ''); if (L.esColor(ref)) return ref;
    let p = pal, k = ref;
    if (ref.startsWith('pal:')) { const [, id, c] = ref.split(':'); p = (doc.paletas || []).find((x) => x.id === id); k = c; }
    if (!p || !k) return '';
    const v = L.papeles.some(([x]) => x === k) ? p.colores[k] : ((p.muestras || []).find((m) => m.id === k) || {}).color;
    return L.esColor(v) ? v : '';
  };
  // Qué letra se lee mejor encima de un color, sin salirse de la paleta si se puede
  L.encima = (fondo, pal) => {
    const os = pal.colores.tinta, cl = pal.colores['sobre-marca'], a = L.contraste(fondo, os), b = L.contraste(fondo, cl), oscuro = a >= b, base = oscuro ? os : cl;
    if (Math.max(a, b) >= 4.5) return base;
    for (let k = 0.15; k <= 1.001; k += 0.17) { const c = L.mezcla(base, oscuro ? '#000000' : '#FFFFFF', Math.min(1, k)); if (L.contraste(fondo, c) >= 4.5) return c; }
    return base;
  };
  // Escribe la paleta como variables CSS, con la letra que va encima de cada color
  L.varsPaleta = (pal) => {
    const c = {}; L.papeles.forEach(([k]) => { const v = (pal.colores || {})[k]; c[k] = L.esColor(v) ? v : L.PALETAS[0].colores[k]; });
    let s = Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';');
    ['acento', 'sec', 'c1', 'c2', 'c3'].forEach((k) => { s += `;--sobre-${k}:${L.encima(c[k], { colores: c })}`; });
    return s;
  };
  L.paletaDe = (doc, d) => { if (!doc.apariencia) return L.PALETAS[0]; // el logo suelto del administrador
    const p = d && d.paleta && (doc.paletas || []).find((x) => x.id === d.paleta); return p || L.paleta(doc, doc.apariencia.paleta); };

  /* Arma una paleta completa a partir de unos pocos colores: el más oscuro
     queda de texto, el más claro de fondo y los demás de acentos, en su orden. */
  L.armarPaleta = (nombre, lista) => {
    const u = [...new Set(lista.filter(L.esColor).map((x) => x.toUpperCase()))], luz = (h) => L.contraste(h, '#000000'), orden = [...u].sort((a, b) => luz(a) - luz(b));
    let tinta = orden[0] || '#2B1A14', fondo = orden.length > 1 ? orden[orden.length - 1] : '#FFFFFF', resto = u.filter((x) => x !== tinta && x !== fondo);
    if (L.contraste(tinta, '#FFFFFF') < 5) { resto = u.filter((x) => x !== fondo); tinta = L.mezcla(tinta, '#000000', 0.68); }
    if (L.contraste(fondo, tinta) < 8 || luz(fondo) < 15) { if (!resto.includes(fondo) && u.includes(fondo)) resto.push(fondo); fondo = L.mezcla(fondo, '#FFFFFF', 0.86); }
    while (L.contraste(tinta, fondo) < 7) tinta = L.mezcla(tinta, '#000000', 0.2);
    let suave = L.mezcla(tinta, fondo, 0.26); while (L.contraste(suave, fondo) < 4.6) suave = L.mezcla(suave, tinta, 0.2);
    if (!resto.length) resto = [L.mezcla(tinta, fondo, 0.7)];
    const ac = [0, 1, 2, 3, 4].map((i) => (i < resto.length ? resto[i] : L.mezcla(resto[i % resto.length], i % 2 ? tinta : fondo, 0.28)));
    return { id: L.id('p'), nombre: nombre || 'Paleta nueva', colores: { fondo, superficie: L.mezcla(fondo, '#FFFFFF', 0.6), linea: L.mezcla(fondo, tinta, 0.15), tinta, suave, marca: tinta, 'sobre-marca': fondo, acento: ac[0], sec: ac[1], c1: ac[2], c2: ac[3], c3: ac[4] }, muestras: u.map((color, i) => ({ id: 'm' + (i + 1), color })) };
  };

  /* ---------- Logo ---------- */
  L.LOGOS = [['completo', 'Completo'], ['linea', 'En una línea'], ['simbolo', 'Solo la coma']];
  L.TINTAS_LOGO = [['auto', 'Automático'], ['original', 'Café y menta'], ['claro', 'Crema y menta'], ['uno', 'Un solo color'], ['propio', 'Elegir colores']];
  const dibujo = (cual, let_, coma, mi) => {
    if (cual === 'simbolo') return ['272 12 82 121', `<path fill="${coma}" d="${COMA}"/><path fill="${mi}" d="${MI}"/>`];
    const a = tr(ALMA), lee = `<g fill="${let_}">${tr(LEE)}${cual === 'linea' ? `<g transform="translate(352 -133.4)">${a}</g>` : a}</g><path fill="${coma}" d="${COMA}"/><path fill="${mi}" d="${MI}"/>`;
    return [cual === 'linea' ? '67 12 682 155' : '4 11 394 289', lee];
  };
  // En «Automático» las letras y la coma se acomodan al fondo para no perderse
  const tintas = (doc, l, fondo) => {
    const t = l.tinta || 'auto', f = L.esColor(fondo) ? fondo : CREMA, p = L.paletaDe(doc), legible = L.contraste(f, CAFE) >= L.contraste(f, CREMA) ? CAFE : CREMA;
    if (t === 'original') return [CAFE, MENTA]; if (t === 'claro') return [CREMA, MENTA];
    if (t === 'uno') { const c = L.color(doc, l.letras, p) || legible; return [c, c]; }
    if (t === 'propio') return [L.color(doc, l.letras, p) || legible, L.color(doc, l.coma, p) || MENTA];
    return [legible, dist(f, MENTA) < 70 ? legible : MENTA];
  };
  L.logo = (doc, donde = 'principal', fondo = '') => {
    const m = doc.marca || {}, g = m.logos || {}, base = g.principal || {}, l = g[donde] || {}, cual = l.cual || base.cual || 'completo', nombre = L.esc(m.nombre || 'Lee mi alma');
    const alto = +l.alto || 60, movil = +l.altoMovil || 48, st = `--alto:${alto}px;--alto-movil:${movil}px`;
    const uno = (c, clase) => {
      const mio = (m.biblioteca || []).find((x) => x.id === c), url = mio && L.imagenSegura(mio.url);
      if (url) return `<img class="logo${clase}" style="${st}" src="${L.esc(url)}" alt="${nombre}">`;
      const [le, co] = tintas(doc, l.tinta ? l : base, fondo), mi = L.contraste(co, '#FFFFFF') < 1.35 ? (L.esColor(fondo) ? fondo : CAFE) : '#FFFFFF', [vb, dentro] = dibujo(L.LOGOS.some(([x]) => x === c) ? c : 'completo', le, co, mi);
      return `<svg class="logo${clase}" style="${st}" viewBox="${vb}" role="img" aria-label="${nombre}">${dentro}</svg>`;
    };
    const otro = l.cualMovil || '';
    return otro && otro !== cual ? uno(cual, ' solo-pc') + uno(otro, ' solo-movil') : uno(cual, '');
  };

  /* ---------- Ícono de la pestaña ---------- */
  L.FIGURAS_ICONO = [['coma', 'Coma'], ['coma-mi', 'Coma con «mi»'], ['e', 'La e'], ['ele', 'L y coma']];
  L.FORMAS_ICONO = [['libre', 'Sin fondo'], ['circulo', 'Círculo'], ['suave', 'Redondeado'], ['cuadrado', 'Cuadrado']];
  L.ICONOS = [
    { figura: 'coma', forma: 'libre', fondo: CREMA, color: MENTA, detalle: '#FFFFFF', tam: 96 }, { figura: 'coma-mi', forma: 'libre', fondo: CREMA, color: MENTA, detalle: '#FFFFFF', tam: 100 },
    { figura: 'coma', forma: 'suave', fondo: CAFE, color: MENTA, detalle: '#FFFFFF', tam: 68 }, { figura: 'coma-mi', forma: 'suave', fondo: CAFE, color: MENTA, detalle: '#FFFFFF', tam: 76 },
    { figura: 'coma', forma: 'circulo', fondo: MENTA, color: CAFE, detalle: '#FFFFFF', tam: 62 }, { figura: 'coma', forma: 'circulo', fondo: CREMA, color: CAFE, detalle: '#FFFFFF', tam: 62 },
    { figura: 'ele', forma: 'suave', fondo: CREMA, color: CAFE, detalle: MENTA, tam: 70 }, { figura: 'ele', forma: 'suave', fondo: CAFE, color: CREMA, detalle: MENTA, tam: 70 },
    { figura: 'e', forma: 'libre', fondo: CREMA, color: CAFE, detalle: '#FFFFFF', tam: 92 }, { figura: 'e', forma: 'suave', fondo: '#ECC45D', color: CAFE, detalle: '#FFFFFF', tam: 68 },
    { figura: 'e', forma: 'circulo', fondo: '#D97861', color: '#FFFFFF', detalle: '#FFFFFF', tam: 60 }, { figura: 'coma', forma: 'suave', fondo: '#C6ACD8', color: CAFE, detalle: '#FFFFFF', tam: 66 }
  ];
  const CAJA = { coma: [275.6, 14.6, 75.7, 117], 'coma-mi': [275.6, 14.6, 75.7, 117], e: [128.5, 70, 74.2, 93.1], ele: [69.7, 40, 71.2, 123.1] };
  L.iconoSvg = (doc, i, forma) => {
    i = Object.assign({}, L.ICONOS[2], i); const p = L.paletaDe(doc), c = (k, d) => L.color(doc, i[k], p) || d, fig = CAJA[i.figura] ? i.figura : 'coma', [x, y, w, h] = CAJA[fig];
    const co = c('color', MENTA), de = c('detalle', '#FFFFFF'), k = (Math.max(30, Math.min(100, +i.tam || 70))) / Math.max(w, h), f = forma || i.forma;
    const d = fig === 'ele' ? `<path fill="${co}" d="${LEE[0]}"/><path fill="${de}" transform="translate(-77.5 31.2) scale(.62)" d="${COMA}"/>` : fig === 'e' ? `<path fill="${co}" fill-rule="evenodd" d="${E_}"/>` : `<path fill="${co}" d="${COMA}"/>${fig === 'coma-mi' ? `<path fill="${de}" d="${MI}"/>` : ''}`;
    const s = { circulo: '<circle cx="50" cy="50" r="50"', suave: '<rect width="100" height="100" rx="23"', cuadrado: '<rect width="100" height="100"' }[f];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">${s ? `${s} fill="${c('fondo', CAFE)}"/>` : ''}<g transform="translate(${50 - (x + w / 2) * k} ${50 - (y + h / 2) * k}) scale(${k})">${d}</g></svg>`;
  };
  L.svgUrl = (s) => 'data:image/svg+xml,' + encodeURIComponent(s);
  L.iconoUrl = (doc) => { const i = doc.marca.icono || {}, propio = L.imagenSegura(((doc.marca.logos || {}).icono || {}).url); return i.figura === 'propio' && propio ? propio : L.svgUrl(L.iconoSvg(doc, i.figura === 'propio' ? {} : i)); };

  /* ---------- Encabezado y pestañas ---------- */
  L.MENU_ESTILO = { fondo: '', texto: '', marcado: '', boton: '', sobreBoton: '', borde: 'ninguno', aire: 'normal', ancho: 'normal', logoLugar: 'izquierda', enlacesLugar: 'derecha', activo: 'negrita', tam: 16, nombreTam: 24, nombreMovil: true, mayusculas: false, pestFondo: '', pestTexto: '', pestMarca: '' };
  L.estiloMenu = (doc) => {
    const e = Object.assign({}, L.MENU_ESTILO, doc.menu.estilo), p = L.paletaDe(doc), k = p.colores, c = (x) => L.color(doc, e[x], p), v = {};
    const base = doc.menu.tipo === 'lateral' || doc.menu.comportamiento === 'flotante' ? k.superficie : k.fondo, fondo = c('fondo') || base, texto = c('texto') || (c('fondo') ? L.encima(fondo, p) : k.tinta);
    if (c('fondo')) v['--mn-bg'] = fondo; if (texto !== k.tinta) v['--mn-fg'] = texto;
    const marcado = c('marcado'); if (marcado) { v['--mn-marca'] = marcado; v['--sobre-mn-marca'] = L.encima(marcado, p); }
    const boton = c('boton') || (c('fondo') || c('texto') ? texto : ''); if (boton) { v['--boton-b'] = boton; v['--sobre-boton-b'] = c('sobreBoton') || L.encima(boton, p); } else if (c('sobreBoton')) v['--sobre-boton-b'] = c('sobreBoton');
    v['--mn-tam'] = Math.max(13, Math.min(22, +e.tam || 16)) + 'px'; v['--mn-nombre'] = Math.max(14, Math.min(48, +e.nombreTam || 24)) + 'px';
    const pf = c('pestFondo') || k.superficie, pt = c('pestTexto') || (c('pestFondo') ? L.encima(pf, p) : k.tinta), pm = c('pestMarca') || pt;
    return { fondo, texto, boton: boton || k.tinta, sobreBoton: v['--sobre-boton-b'] || k.fondo, marcado: marcado || texto, pestFondo: pf, pestTexto: pt, pestMarca: pm,
      css: Object.entries(v).map((x) => x.join(':')).join(';'), // Solo lo que se cambió: en una encuesta, lo demás sigue los colores de ella
      pest: [c('pestFondo') && `--ps-bg:${pf}`, (c('pestFondo') || c('pestTexto')) && `--ps-fg:${pt}`, (c('pestFondo') || c('pestTexto') || c('pestMarca')) && `--ps-marca:${pm};--sobre-ps-marca:${c('pestMarca') ? L.encima(pm, p) : pf}`].filter(Boolean).join(';'),
      datos: { borde: e.borde, aire: e.aire, ancho: e.ancho, logo: e.logoLugar, enlaces: e.enlacesLugar, activo: e.activo, mayus: e.mayusculas ? 'si' : 'no', nombremovil: e.nombreMovil === false ? 'no' : 'si' } };
  };

  /* ---------- Diseño de cada bloque ---------- */
  L.DISENO = { colores: {}, fondo2: '', giro: 180, imagen: '', velo: 60, foco: 'center', arriba: '', abajo: '', ancho: '', marco: '', esquinas: '', sombra: '', lineas: '', remate: '', letra: '', peso: '', cursiva: false, mayusculas: false, escala: 100, escalaMovil: 100, escalaTexto: 100, botonEstilo: '', botonTam: '', botonForma: '', columnas: '', columnasMovil: '', dispositivo: '', entrada: '' };
  const AIRES = { nada: '0px', compacto: 'clamp(24px,3vw,40px)', normal: 'clamp(56px,7.5vw,100px)', amplio: 'clamp(88px,11vw,160px)' };
  L.AIRES = [['', 'Como el aire'], ['nada', 'Nada'], ['compacto', 'Poco'], ['normal', 'Normal'], ['amplio', 'Mucho']];
  L.ANCHOS = [['angosto', 'Angosto'], ['medio', 'Medio'], ['', 'Normal'], ['ancho', 'Ancho'], ['completo', 'Completo']];
  const ANCHO = { angosto: '820px', medio: '1040px', ancho: '1560px', completo: 'none' }, RADIO = { recta: '4px', suave: '14px', redonda: '60px' };
  const SOMBRA = { ninguna: '0 0 0 transparent', marcada: '0 14px 40px color-mix(in srgb,#000 26%,transparent)' };
  L.COLORES_BLOQUE = [['texto', 'Texto'], ['titulos', 'Títulos'], ['suave', 'Texto secundario'], ['boton', 'Botón'], ['sobreBoton', 'Texto del botón'], ['enlace', 'Enlaces']];
  const ROLES = ['acento', 'sec', 'c1', 'c2', 'c3', 'marca'], FIJOS = { fondo: ['tinta', 'suave'], superficie: ['tinta', 'suave'] };
  // Los colores que de verdad se ven en un bloque, ya resueltos. Con esto se
  // pinta el sitio, se muestran las muestras del panel y se avisa si algo se lee mal.
  L.coloresBloque = (doc, b) => {
    const d = b.diseno, P = L.paletaDe(doc, d), k = P.colores, cs = d.colores || {}, c = (x) => L.color(doc, cs[x], P), r = {};
    const rol = L.FONDOS.some(([x]) => x === d.fondo) ? d.fondo : '', otro = rol ? '' : L.color(doc, d.fondo, P), donde = rol || (otro ? '' : 'fondo');
    r.fondo = otro || k[donde]; r.fondo2 = L.color(doc, d.fondo2, P);
    const medio = r.fondo2 ? L.mezcla(r.fondo, r.fondo2, 0.5) : r.fondo;
    r.texto = c('texto') || (FIJOS[donde] && !r.fondo2 ? k.tinta : L.encima(medio, P)); r.suave = c('suave') || (c('texto') || !FIJOS[donde] || r.fondo2 || L.imagenSegura(d.imagen) ? r.texto : k.suave);
    r.titulos = c('titulos') || r.texto; r.enlace = c('enlace') || r.texto;
    const normal = FIJOS[donde] && !r.fondo2 && !c('texto'); r.boton = c('boton') || (normal ? k.tinta : r.texto); r.sobreBoton = c('sobreBoton') || (c('boton') ? L.encima(r.boton, P) : normal ? k.fondo : medio);
    ROLES.forEach((x) => { r[x] = c(x) || k[x]; });
    const def = L.bloques[b.tipo] || {}; r.tarjeta = c('tarjeta') || k[def.tarjetaDe || 'superficie']; r.sobreTarjeta = c('sobreTarjeta') || (c('tarjeta') ? L.encima(r.tarjeta, P) : k.tinta);
    r.icono = c('icono') || (def.iconoDe ? r[def.iconoDe] : r.texto); r.cifra = c('cifra') || r.sobreTarjeta; r.linea = c('linea') || L.mezcla(r.fondo, r.texto, 0.3); r.celular = c('celular') || k.tinta;
    return { r, P, rol: donde, propio: (x) => !!c(x), cambia: !!(otro || r.fondo2 || L.imagenSegura(d.imagen) || Object.keys(cs).some((x) => c(x))) };
  };
  const urlCss = (u) => u.replace(/["'()\\\s<>]/g, (x) => '%' + x.charCodeAt(0).toString(16).padStart(2, '0'));
  L.estiloBloque = (doc, b) => {
    const d = Object.assign({}, L.DISENO, b.diseno), { r, P, propio, cambia } = L.coloresBloque(doc, b), v = {}, cl = [], n = (x, a, z, de) => Math.max(a, Math.min(z, Number.isFinite(+x) && x !== '' ? +x : de));
    let css = d.paleta && d.paleta !== doc.apariencia.paleta ? L.varsPaleta(P) + ';' : '';
    if (cambia) {
      Object.assign(v, { '--bg': r.fondo, '--fg': r.texto, '--fg2': r.suave, '--boton': r.boton, '--sobre-boton': r.sobreBoton });
      ROLES.forEach((x) => { if (propio(x)) { v['--' + x] = r[x]; if (x !== 'marca') v['--sobre-' + x] = L.encima(r[x], P); } });
      if (propio('titulos')) v['--tit'] = r.titulos; if (propio('enlace')) v['--enlace'] = r.enlace; if (propio('icono')) v['--icono'] = r.icono; if (propio('cifra')) v['--cifra'] = r.cifra; if (propio('linea')) v['--linea-b'] = r.linea; if (propio('celular')) v['--celular'] = r.celular;
      if (propio('boton')) v['--boton-b'] = r.boton; if (propio('boton') || propio('sobreBoton')) v['--sobre-boton-b'] = r.sobreBoton;
      if (propio('tarjeta')) v['--tarjeta'] = r.tarjeta; if (propio('tarjeta') || propio('sobreTarjeta')) { v['--sobre-tarjeta'] = r.sobreTarjeta; v['--suave-tarjeta'] = r.sobreTarjeta; }
    }
    const img = L.imagenSegura(d.imagen), giro = n(d.giro, 0, 360, 180);
    if (img) { const a = Math.round(n(d.velo, 0, 100, 60) * 2.55).toString(16).padStart(2, '0'); v['background-image'] = `linear-gradient(${giro}deg,${r.fondo}${a},${r.fondo2 || r.fondo}${a}),url("${urlCss(img)}")`; v['background-size'] = 'cover'; v['background-position'] = ['center', 'top', 'bottom', 'left', 'right'].includes(d.foco) ? d.foco : 'center'; v['background-color'] = r.fondo; }
    else if (r.fondo2) v['background-image'] = `linear-gradient(${giro}deg,${r.fondo},${r.fondo2})`;
    if (r.fondo2) v['--rem'] = giro === 90 ? `linear-gradient(90deg,${r.fondo},${r.fondo2})` : r.fondo2;
    if (AIRES[d.arriba]) v['--aire-a'] = AIRES[d.arriba]; if (AIRES[d.abajo]) v['--aire-b'] = AIRES[d.abajo];
    if (ANCHO[d.ancho]) v['--ancho'] = ANCHO[d.ancho]; if (SOMBRA[d.sombra]) v['--sombra'] = SOMBRA[d.sombra];
    if (d.letra === 'fraunces') { v['--f-tit'] = "'Fraunces',Georgia,serif"; v['--soft'] = '"SOFT" 100'; } else if (d.letra === 'texto') { v['--f-tit'] = 'var(--f-txt)'; v['--soft'] = 'normal'; }
    if (['300', '400', '500', '700'].includes(d.peso)) v['--w-tit'] = d.peso; if (d.cursiva) v['--e-tit'] = 'italic'; if (d.mayusculas) v['--m-tit'] = 'uppercase';
    const e = n(d.escala, 50, 180, 100), em = n(d.escalaMovil, 50, 180, 100), et = n(d.escalaTexto, 80, 150, 100); if (e !== 100) v['--kt-pc'] = e / 100; if (em !== 100) v['--kt-m'] = em / 100; if (et !== 100) v['--ktx'] = et / 100;
    if (RADIO[d.botonForma]) v['--r-boton-b'] = RADIO[d.botonForma];
    if (['borde', 'texto'].includes(d.botonEstilo)) cl.push('bot-' + d.botonEstilo); if (['chico', 'grande'].includes(d.botonTam)) cl.push('bot-' + d.botonTam);
    if (/^[1-5]$/.test(d.columnas)) { cl.push('con-col'); v['--col-n'] = d.columnas; } if (/^[12]$/.test(d.columnasMovil)) { cl.push('con-colm'); v['--col-m'] = d.columnasMovil; }
    if (d.marco) cl.push('marco'); if (d.lineas) cl.push('lin-' + L.esc(d.lineas)); if (['ola', 'curva', 'diagonal'].includes(d.remate) && b.tipo !== 'pie') cl.push('remate', 'rem-' + d.remate); if (d.dispositivo === 'movil') cl.push('solo-movil'); if (d.dispositivo === 'pc') cl.push('solo-pc'); if (d.entrada === 'suave') cl.push('entra');
    css += Object.entries(v).map((x) => x.join(':')).join(';');
    return { clase: cl.join(' '), css, esquinas: ['rectas', 'suaves', 'redondas'].includes(d.esquinas) ? d.esquinas : '', fondo: r.fondo };
  };
})();
