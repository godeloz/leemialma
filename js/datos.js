/* Lectura pública y formulario. Usa fetch directo a Supabase para no cargar
   la librería completa en el sitio de lectura. */
(function () {
  const L = window.LMA, C = window.LMA_CONFIG || {}, GUARDADO = 'lma:sitio:1';
  const rpc = async (nombre, cuerpo, espera = 8000) => {
    if (!C.url || !C.clave) throw new Error('sin-conexion');
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), espera);
    try {
      const r = await fetch(`${C.url}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: { apikey: C.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo || {}), signal: corte.signal });
      const j = await r.json().catch(() => null);
      if (!r.ok) { const e = new Error((j && j.message) || 'error'); e.codigo = j && j.code; throw e; }
      return j;
    } finally { clearTimeout(t); }
  };
  const inicial = () => ({ doc: L.docInicial(), clubes: L.CLUBES, libros: L.LIBROS, lecturas: L.LECTURAS, encuestas: [], categorias: [], estantes: [] });
  // Completa lo que falte, por si lo publicado es de una versión anterior del sitio
  L.completar = (doc) => {
    const base = L.docInicial();
    if (!doc || !Array.isArray(doc.paginas)) return base;
    const d = L.copiar(doc);
    ['marca', 'apariencia', 'menu'].forEach((k) => { d[k] = Object.assign({}, base[k], d[k]); });
    d.marca.logos = Object.assign({}, base.marca.logos, d.marca.logos);
    d.paletas = d.paletas && d.paletas.length ? d.paletas : base.paletas;
    d.estilos = d.estilos || []; d.pie = d.pie || base.pie;
    const sano = (b) => { const def = L.bloques[b.tipo]; b.contenido = Object.assign(L.copiar(def.inicial || {}), b.contenido); b.diseno = Object.assign(L.nuevoBloque(b.tipo).diseno, b.diseno); if (!def.variantes.some((v) => v.id === b.diseno.variante)) b.diseno.variante = def.variantes[0].id; return b; };
    // Versión 2: «Haz parte» reemplaza a «Me apunto». Se hace una sola vez;
    // un texto que el equipo haya cambiado se respeta.
    if (!(d.version >= 2)) {
      d.version = 2;
      if (!d.paginas.some((p) => p.slug === 'haz-parte')) { const i = d.paginas.findIndex((p) => p.slug === 'politica-de-datos'); d.paginas.splice(i < 0 ? d.paginas.length : i, 0, base.paginas.find((p) => p.slug === 'haz-parte')); }
      const pasar = (o, texto = 'texto', destino = 'destino') => { if (o && o[destino] === 'bloque:unete') { o[destino] = 'pagina:haz-parte'; if (['Me apunto', 'Unirme', 'Únete'].includes(o[texto])) o[texto] = 'Haz parte'; } };
      d.menu = L.copiar(d.menu); pasar(d.menu.boton); (d.menu.items || []).forEach((x) => pasar(x)); ((d.pie.contenido || {}).enlaces || []).forEach((x) => pasar(x));
      d.paginas.forEach((p) => (p.bloques || []).forEach((b) => {
        const c = b.contenido || {};
        if (b.tipo === 'portada') { pasar(c, 'boton'); pasar(c, 'boton2', 'destino2'); }
        if (b.tipo === 'llamada') pasar(c, 'boton');
        if (b.tipo === 'unete' && c.boton === 'Me apunto') c.boton = 'Recibir noticias';
      }));
    }
    // Versión 3: las encuestas llegan al inicio, y la política cuenta qué datos piden
    if (!(d.version >= 3)) {
      d.version = 3;
      const ini = d.paginas.find((p) => p.slug === 'inicio');
      if (ini && !(ini.bloques || []).some((b) => b.tipo === 'encuestas')) { const i = ini.bloques.findIndex((b) => b.tipo === 'portada'); ini.bloques.splice(i + 1, 0, Object.assign(L.nuevoBloque('encuestas'), { id: 'inicio-encuestas' })); }
      const pol = d.paginas.find((p) => p.slug === 'politica-de-datos'), t = pol && (pol.bloques || []).find((b) => b.tipo === 'texto' && /## Para qué los usamos/.test((b.contenido || {}).texto) && !/cédula/i.test(b.contenido.texto));
      if (t) t.contenido.texto = t.contenido.texto.replace('## Para qué los usamos', L.POLITICA_ENCUESTAS + '\n\n## Para qué los usamos');
    }
    // Versión 4: la política cuenta qué se guarda al matricularse
    if (!(d.version >= 4)) {
      d.version = 4;
      const pol = d.paginas.find((p) => p.slug === 'politica-de-datos'), t = pol && (pol.bloques || []).find((b) => b.tipo === 'texto' && /## Para qué los usamos/.test((b.contenido || {}).texto) && !/te matriculas/i.test(b.contenido.texto));
      if (t) t.contenido.texto = t.contenido.texto.replace('## Para qué los usamos', L.POLITICA_MATRICULA + '\n\n## Para qué los usamos');
    }
    // Versión 5: logo elegible y paleta de la marca. Un logo que el equipo ya subió se conserva.
    if (!(d.version >= 5)) {
      d.version = 5;
      const g = d.marca.logos = L.copiar(d.marca.logos), subido = (l, id, nombre) => { if (!l || !l.url) return false; d.marca.biblioteca = [...(d.marca.biblioteca || []), { id, nombre, url: l.url }]; l.cual = id; l.url = ''; return true; };
      const tenia = subido(g.principal, 'subido', 'El que ya estaba'); subido(g.pie, 'subido-pie', 'El del pie');
      if (tenia) g.principal.modo = g.principal.conNombre === false ? 'logo' : 'ambos';
      if (g.icono && g.icono.url) d.marca.icono = Object.assign({}, d.marca.icono, { figura: 'propio' });
      if (!d.paletas.some((p) => p.id === L.PALETA_MARCA.id)) d.paletas = [L.copiar(L.PALETA_MARCA), ...d.paletas];
    }
    // Versión 6: el álbum pasa a ser la Biblioteca. Los textos que el equipo cambió se respetan.
    if (!(d.version >= 6)) {
      d.version = 6;
      const p = d.paginas.find((x) => x.slug === 'album'), nueva = () => Object.assign(L.nuevoBloque('biblioteca'), { id: 'biblioteca' });
      if (!d.paginas.some((x) => x.slug === 'biblioteca')) {
        if (p) {
          p.slug = 'biblioteca'; p.fija = true; if (/^álbum/i.test(p.titulo)) p.titulo = 'Biblioteca';
          const i = (p.bloques = p.bloques || []).findIndex((b) => b.tipo === 'leidos'); if (i < 0) p.bloques.unshift(nueva()); else p.bloques.splice(i, 1, nueva());
        } else d.paginas.splice(1, 0, base.paginas.find((x) => x.slug === 'biblioteca'));
        const pasar = (o) => { if (!o || typeof o !== 'object') return; Object.keys(o).forEach((k) => { if (o[k] === 'pagina:album') { o[k] = 'pagina:biblioteca'; const t = 'texto' + k.slice(7), bt = 'boton' + k.slice(7); [t, bt].forEach((x) => { if (o[x] === 'Álbum') o[x] = 'Biblioteca'; if (o[x] === 'Ver todo el álbum') o[x] = 'Ver toda la biblioteca'; }); } else pasar(o[k]); }); };
        d.menu = L.copiar(d.menu); pasar(d.menu); pasar(d.pie); pasar(d.paginas);
      }
    }
    // Versión 7: la política cuenta qué se guarda en Mis libros
    if (!(d.version >= 7)) {
      d.version = 7;
      const pol = d.paginas.find((p) => p.slug === 'politica-de-datos'), t = pol && (pol.bloques || []).find((b) => b.tipo === 'texto' && /## Para qué los usamos/.test((b.contenido || {}).texto) && !/Mis libros/.test(b.contenido.texto));
      if (t) t.contenido.texto = t.contenido.texto.replace('## Para qué los usamos', L.POLITICA_LIBROS + '\n\n## Para qué los usamos');
    }
    ['principal', 'pie'].forEach((k) => { d.marca.logos[k] = Object.assign({}, base.marca.logos[k], d.marca.logos[k]); });
    d.menu.estilo = Object.assign({}, base.menu.estilo, d.menu.estilo);
    d.paginas.forEach((p) => { p.bloques = (p.bloques || []).filter((b) => L.bloques[b.tipo]).map(sano); });
    sano(d.pie);
    return d;
  };
  const armar = (j) => {
    const i = inicial(), hay = j && Array.isArray(j.clubes) && j.clubes.length;
    return { doc: L.completar(j && j.doc), clubes: hay ? j.clubes.filter((c) => c.visible) : i.clubes, libros: hay ? j.libros : i.libros, lecturas: hay ? j.lecturas : i.lecturas, encuestas: (j && j.encuestas) || [], categorias: (j && j.categorias) || [], estantes: (j && j.estantes) || [], promedios: (j && j.promedios) || null };
  };
  const memoria = { leer() { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch (e) { return null; } }, poner(t) { try { localStorage.setItem(GUARDADO, t); } catch (e) { /* sin espacio o bloqueado */ } } };

  L.datos = {
    rpc, armar, inicial,
    /* Muestra de una lo guardado de la visita anterior y actualiza si cambió.
       En la primera visita espera la base; si no responde, usa el contenido inicial. */
    async cargar(pintar) {
      const antes = memoria.leer(); let pintado = false;
      if (antes) { pintar(armar(antes)); pintado = true; }
      const plazo = pintado ? null : setTimeout(() => { if (!pintado) { pintado = true; pintar(inicial()); } }, 2500);
      try {
        const j = await rpc('sitio_publico'); clearTimeout(plazo);
        const t = JSON.stringify(j);
        if (!pintado || t !== JSON.stringify(antes)) { pintado = true; pintar(armar(j)); }
        memoria.poner(t);
      } catch (e) { clearTimeout(plazo); if (!pintado) { pintado = true; pintar(inicial()); } }
    },
    async unirse(d) {
      try { await rpc('unirse', { p_nombre: d.nombre, p_correo: d.correo, p_temas: d.temas, p_autorizacion: d.autorizacion, p_origen: d.origen, p_trampa: d.trampa || '' }, 15000); }
      catch (e) {
        if (e.codigo === 'P0001') throw new Error(e.message);
        throw new Error('No pudimos guardar tus datos. Revisa tu conexión e inténtalo de nuevo en un momento.');
      }
    }
  };
})();
