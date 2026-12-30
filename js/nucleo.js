/* ============================================================
   Núcleo: utilidades, íconos, paletas y registro de bloques.
   Todo cuelga de window.LMA.
   ============================================================ */
(function () {
  const LMA = (window.LMA = window.LMA || {});

  /* ---------- Versión ----------
     GitHub Pages guarda cada archivo unos minutos. Si la página guardada es de
     otra versión que estos archivos, se pide de nuevo una sola vez.
     Al publicar cambios de código, subir este valor y el de los dos index.html
     (data-v y ?v=). */
  LMA.VERSION = '2026-12-30b';
  if (document.documentElement.dataset.v !== LMA.VERSION && window.fetch) {
    let ya = '1'; const k = 'lma:version:' + LMA.VERSION + location.pathname + location.search;
    try { ya = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) { /* bloqueado: no se arriesga a recargar sin fin */ }
    if (!ya) fetch(location.href.split('#')[0], { cache: 'reload' }).then(() => location.reload()).catch(() => {});
  }

  /* ---------- Texto seguro ---------- */
  const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  LMA.esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => MAPA[c]);

  // Solo direcciones conocidas: nada de javascript: ni data:
  LMA.urlSegura = (u) => {
    u = String(u || '').trim();
    return /^(https?:\/\/|mailto:|tel:|#|\.{0,2}\/|assets\/)/i.test(u) ? u : '';
  };
  LMA.imagenSegura = (u) => {
    u = String(u || '').trim();
    return /^(https:\/\/|assets\/|\.{1,2}\/|blob:|http:\/\/(localhost|127\.0\.0\.1))/i.test(u) ? u : '';
  };

  // Texto con formato mínimo: **negrita**, *cursiva*, [texto](enlace) y saltos de línea
  LMA.linea = (t) => LMA.esc(t)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, b) => {
      const u = LMA.urlSegura(b.replace(/&amp;/g, '&'));
      return u ? `<a class="enlace" href="${LMA.esc(u)}"${/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''}>${a}</a>` : a;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
  LMA.parrafos = (t) => String(t || '').split(/\n\s*\n/).filter((x) => x.trim()).map((p) => {
    p = p.trim();
    if (/^## /.test(p)) return `<h3 class="t-tarjeta">${LMA.linea(p.slice(3))}</h3>`;
    if (/^- /.test(p)) return `<ul class="vinetas">${p.split('\n').map((l) => `<li>${LMA.linea(l.replace(/^- /, ''))}</li>`).join('')}</ul>`;
    return `<p>${LMA.linea(p)}</p>`;
  }).join('');

  LMA.copiar = (o) => JSON.parse(JSON.stringify(o));
  LMA.id = (p = 'b') => p + '-' + Math.random().toString(36).slice(2, 9);
  LMA.slug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

  /* ---------- Íconos (trazo fino, una sola familia) ---------- */
  const P = {
    inicio: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    clubes: '<path d="M3.5 8.5v10a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5V8a1.5 1.5 0 0 0-1.5-1.5h-7L10 4.5H5A1.5 1.5 0 0 0 3.5 6z"/><path d="M8 13h8"/>',
    gente: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14.7c2.6.1 4.1 1.9 4.5 5.3"/>',
    calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    album: '<rect x="3.5" y="4" width="6" height="16" rx="1.2"/><rect x="10.5" y="4" width="4.5" height="16" rx="1.2"/><path d="M16.4 5.6l3.2-.8 2.6 13.6-3.2.8z"/>',
    libro: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6.5c2.5-2 5.5-2 8-1v13c-2.5-1-5.5-1-8 1-2.5-2-5.5-2-8-1z"/><path d="M12 6.5v13"/>',
    perfil: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-3.8 3.9-5.8 7.5-5.8s6.5 2 7.5 5.8"/>',
    corazon: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    hoja: '<path d="M5 19C4 10 9 4.5 20 4.5 20 15 14.5 20 6.5 17.8"/><path d="M5 20.5C7.5 15 11 11.5 15 9.5"/>',
    taza: '<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.8 1 .8 2 0 3M12.5 3.5c-.8 1 .8 2 0 3"/>',
    foto: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4 3.5 2.5L16 12l4.5 4"/>',
    mano: '<circle cx="9" cy="8" r="3.6"/><path d="M3 20c.7-3.7 3.1-5.6 6-5.6s5.3 1.9 6 5.6M18 8v6M15 11h6"/>',
    voto: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.3l2.8 2.8L16.2 9.5"/>',
    globo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chev: '<path d="M9 6l6 6-6 6"/>', chevIzq: '<path d="M15 6l-6 6 6 6"/>',
    arriba: '<path d="M6 15l6-6 6 6"/>', abajo: '<path d="M6 9l6 6 6-6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8" fill="currentColor"/>',
    whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 18.9z"/><path d="M9 8.7c-.3 3 3 6.3 6.2 6.2l.7-1.7-2.1-1-1 .9c-1.1-.5-1.9-1.4-2.3-2.4l.9-.9-.8-2z"/>',
    correo: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7.5L12 13l7.5-5.5"/>',
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    ojoNo: '<path d="M4 4l16 16M9.5 6A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6 8a16 16 0 0 0-3.5 4S6 18.5 12 18.5a9 9 0 0 0 3.5-.7"/>',
    mas: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
    basura: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    duplicar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    agarre: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
    paleta: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.5-2-.7-1.5.3-2.5 1.8-2.5h2.2a3 3 0 0 0 3-3c0-5.3-4-9.5-8.5-9.5z"/><path d="M7.5 12h.01M10 8h.01M15 8.5h.01" stroke-width="2.6"/>',
    marca: '<circle cx="12" cy="12" r="8.5"/><path d="M9 8v8h5"/>',
    reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    descarga: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', subir: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    salir: '<path d="M14 4.5H6v15h8M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>',
    movil: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
    pantalla: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>'
  };
  LMA.iconos = Object.keys(P);
  LMA.iconosContenido = ['gente', 'clubes', 'calendario', 'libro', 'album', 'corazon', 'hoja', 'taza', 'foto', 'voto', 'globo', 'inicio', 'mano', 'perfil', 'reloj'];
  LMA.ic = (n, t = 20, g = 1.7) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- Color ---------- */
  const lum = (h) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  LMA.esColor = (h) => /^#[0-9a-f]{6}$/i.test(h || '');
  LMA.contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  LMA.papeles = [
    ['fondo', 'Fondo'], ['superficie', 'Tarjetas'], ['linea', 'Líneas'], ['tinta', 'Texto'], ['suave', 'Texto secundario'],
    ['marca', 'Bloque oscuro'], ['sobre-marca', 'Texto claro'], ['acento', 'Color principal'], ['sec', 'Color secundario'],
    ['c1', 'Literatura'], ['c2', 'Inglés'], ['c3', 'Ecológico']
  ];
  // Escribe la paleta como variables CSS y calcula qué texto va encima de cada color
  LMA.varsPaleta = (pal) => {
    const c = {};
    LMA.papeles.forEach(([k]) => { const v = pal.colores[k]; c[k] = LMA.esColor(v) ? v : LMA.PALETAS[0].colores[k]; });
    const encima = (k) => (LMA.contraste(c[k], c.tinta) >= LMA.contraste(c[k], c['sobre-marca']) ? c.tinta : c['sobre-marca']);
    let s = Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';');
    ['acento', 'sec', 'c1', 'c2', 'c3'].forEach((k) => { s += `;--sobre-${k}:${encima(k)}`; });
    return s;
  };
  LMA.paleta = (doc, id) => (doc.paletas || []).find((p) => p.id === id) || LMA.PALETAS.find((p) => p.id === id) || LMA.PALETAS[0];

  /* ---------- Registro de bloques ----------
     Cada bloque dice cómo se llama, qué disposiciones tiene, qué textos se
     editan y cómo se dibuja. El administrador arma sus formularios leyendo
     esto: agregar un bloque o una disposición no obliga a tocar el panel. */
  LMA.bloques = {};
  LMA.bloque = (def) => { LMA.bloques[def.tipo] = def; };
  LMA.nuevoBloque = (tipo, contenido = {}, diseno = {}) => {
    const d = LMA.bloques[tipo];
    return {
      id: LMA.id(), tipo, visible: true,
      diseno: Object.assign({ variante: d.variantes[0].id, paleta: '', fondo: d.fondo || 'fondo', espacio: 'normal', titulo: 'normal', alineacion: 'izquierda' }, diseno),
      contenido: Object.assign(LMA.copiar(d.inicial || {}), LMA.copiar(contenido))
    };
  };
  LMA.FONDOS = [['fondo', 'Crema'], ['superficie', 'Claro'], ['acento', 'Color principal'], ['sec', 'Color secundario'], ['marca', 'Oscuro']];
  LMA.ESPACIOS = [['compacto', 'Compacto'], ['normal', 'Normal'], ['amplio', 'Amplio']];
  LMA.TITULOS = [['pequeno', 'Pequeño'], ['normal', 'Normal'], ['grande', 'Grande']];
  LMA.ALINEACIONES = [['izquierda', 'Izquierda'], ['centro', 'Centro']];

  /* ---------- Destinos ----------
     «pagina:slug», «bloque:tipo», «encuesta:id» o una dirección completa. */
  LMA.href = (destino, ctx) => {
    destino = String(destino || '');
    if (destino.startsWith('pagina:')) { const s = destino.slice(7); return s === 'inicio' ? '#/' : '#/' + encodeURIComponent(s); }
    if (destino.startsWith('bloque:')) {
      const tipo = destino.slice(7);
      const tiene = (p) => p && p.bloques.some((b) => b.tipo === tipo && b.visible);
      const p = tiene(ctx.pagina) ? ctx.pagina : ctx.doc.paginas.find(tiene);
      if (!p) return '';
      return '#/' + (p.slug === 'inicio' ? 'inicio' : encodeURIComponent(p.slug)) + '/' + tipo;
    }
    if (destino.startsWith('encuesta:')) return '#/encuesta/' + encodeURIComponent(destino.slice(9));
    if (destino === 'whatsapp') return LMA.whatsapp(ctx.doc);
    return LMA.urlSegura(destino);
  };
  LMA.whatsapp = (doc, texto) => {
    const n = String(doc.marca.whatsapp || '').replace(/\D/g, '');
    return n ? `https://wa.me/${n}${texto ? '?text=' + encodeURIComponent(texto) : ''}` : '';
  };
  LMA.enlace = (texto, destino, ctx, clase = 'enlace', extra = '') => {
    const h = LMA.href(destino, ctx);
    if (!texto || !h) return '';
    return `<a class="${clase}" href="${LMA.esc(h)}"${/^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : ''}>${LMA.esc(texto)}${extra}</a>`;
  };

  /* ---------- Logo ---------- */
  LMA.logo = (doc, cual = 'principal') => {
    const l = (doc.marca.logos || {})[cual] || {};
    const base = (doc.marca.logos || {}).principal || {};
    const url = LMA.imagenSegura(l.url || base.url);
    const alto = +l.alto || 56, movil = +l.altoMovil || 48;
    const st = `--alto:${alto}px;--alto-movil:${movil}px`;
    if (url) return `<img class="logo" style="${st}" src="${LMA.esc(url)}" alt="${LMA.esc(doc.marca.nombre)}">`;
    // Logo provisional mientras se sube el definitivo. Siempre lima y café.
    return `<svg class="logo" style="${st}" viewBox="0 0 100 100" role="img" aria-label="${LMA.esc(doc.marca.nombre)}"><circle cx="50" cy="50" r="50" fill="#C8D94A"/><g fill="#3B1F16" font-family="'LMA Texto',sans-serif" text-anchor="middle"><text x="42" y="51" font-size="29" font-weight="700">Lee</text><text x="50" y="74" font-size="17" letter-spacing="2.5">ALMA</text></g><path d="M66 22h15a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-7l-5 5v-5h-3a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z" fill="#3B1F16"/><text x="73.5" y="35.5" font-size="12" font-weight="700" fill="#C8D94A" font-family="'LMA Texto',sans-serif" text-anchor="middle">mi</text></svg>`;
  };

  /* ---------- Portadas ----------
     Con imagen, la real. Sin imagen, un dibujo pastel con título y autor. */
  const TONOS = [['#F6C1CC', '#4A1430', '#D8452E'], ['#CFE0C3', '#23402A', '#F2A08F'], ['#F7DDA4', '#4A2A10', '#D8452E'], ['#C5DDE8', '#17344A', '#FFF5EF'], ['#F2B8A4', '#4A1A10', '#7A2414'], ['#DCD3EE', '#2F2350', '#F6C1CC'], ['#E9D7C2', '#3B1F16', '#8FA67E'], ['#BFDCD0', '#14403A', '#F7DDA4']];
  const FORMAS = {
    sol: (c) => `<circle cx="50" cy="150" r="58" fill="${c}"/>`,
    luna: (c) => `<circle cx="66" cy="84" r="22" fill="${c}"/><path d="M0 118q25-14 50 0t50 0v32H0z" fill="${c}" opacity=".45"/>`,
    ojo: (c) => `<path d="M12 92q38-40 76 0-38 40-76 0z" fill="${c}"/><circle cx="50" cy="92" r="12" fill="#FFF5EF"/>`,
    hoja: (c) => `<path d="M50 136V74" stroke="${c}" stroke-width="3"/><path d="M50 100c-4-22-20-26-30-26 0 16 10 28 30 26zM50 116c4-22 20-26 30-26 0 16-10 28-30 26z" fill="${c}"/>`,
    rombo: (c) => `<path d="M50 62l28 34-28 34-28-34z" fill="${c}"/>`,
    aves: (c) => `<path d="M18 84q10-12 18 0 8-12 18 0M46 104q10-12 18 0 8-12 18 0M22 122q8-9 14 0 6-9 14 0" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
    dos: (c) => `<circle cx="38" cy="98" r="24" fill="${c}"/><circle cx="62" cy="98" r="24" fill="${c}" opacity=".55"/>`,
    rayas: (c) => [66, 80, 94, 108, 122].map((y) => `<rect x="14" y="${y}" width="72" height="5" rx="2.5" fill="${c}"/>`).join('')
  };
  LMA.formasPortada = Object.keys(FORMAS); LMA.tonosPortada = TONOS;
  LMA.portada = (l, o = {}) => {
    // La que suba el equipo manda sobre la encontrada en internet
    const url = LMA.imagenSegura(l.portada) || LMA.imagenSegura(l.portada_web);
    const alt = `${l.titulo}${l.autor ? ', de ' + l.autor : ''}`;
    let dentro;
    if (url) dentro = `<img src="${LMA.esc(url)}" alt="${o.boton ? '' : LMA.esc(alt)}" loading="${o.pronto ? 'eager' : 'lazy'}">`;
    else {
      let n = 0; for (const ch of String(l.id)) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
      const a = l.arte || {}; const t = TONOS[(a.tono == null ? n : a.tono) % TONOS.length];
      const f = FORMAS[a.forma] || FORMAS[LMA.formasPortada[(n >>> 4) % LMA.formasPortada.length]];
      dentro = `<span class="arte" style="background:${t[0]};color:${t[1]}"><svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${f(t[2])}</svg><span class="arte-t">${LMA.esc(l.titulo)}</span><span class="arte-a">${LMA.esc(l.autor || '')}</span></span>`;
    }
    const cl = `portada ${o.clase || ''}`;
    if (o.boton) return `<button type="button" class="${cl}" data-libro="${LMA.esc(l.id)}" aria-label="Ver la ficha de ${LMA.esc(alt)}">${dentro}</button>`;
    return `<span class="${cl}"${url ? '' : ` role="img" aria-label="${LMA.esc(alt)}"`}>${dentro}</span>`;
  };

  /* ---------- Libros y clubes ---------- */
  LMA.librosDe = (ctx, estado, club) => {
    const orden = [];
    ctx.lecturas.forEach((x) => { if (x.estado === estado && (!club || x.club === club)) { const l = ctx.libros.find((y) => y.id === x.libro); if (l) orden.push({ libro: l, club: ctx.clubes.find((c) => c.id === x.club), cuando: x.cuando }); } });
    return orden.filter((x) => x.club);
  };
  LMA.cabecera = (b, ctx, extra = '') => {
    const c = b.contenido;
    if (!c.titulo && !c.texto && !extra) return '';
    return `<header class="cab"><div class="cab-t">${c.titulo ? `<h2 class="t-seccion">${LMA.linea(c.titulo)}</h2>` : ''}${c.texto ? `<p class="entrada">${LMA.linea(c.texto)}</p>` : ''}</div>${extra}</header>`;
  };
  LMA.vacio = (ctx, texto) => (ctx.vista ? `<p class="vacio">${LMA.esc(texto)}</p>` : '');
})();
