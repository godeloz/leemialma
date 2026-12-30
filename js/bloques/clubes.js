/* Los clubes en el home y la cabecera de la página de cada club. */
(function () {
  const L = window.LMA;
  const actual = (ctx, c) => (L.librosDe(ctx, 'leyendo', c.id)[0] || L.librosDe(ctx, 'leido', c.id)[0] || {}).libro;
  const ruta = (ctx, c) => L.href('pagina:' + (c.pagina || ''), ctx);
  const existe = (ctx, c) => ctx.doc.paginas.some((p) => p.slug === c.pagina);
  const caja = (ctx, c, clase, dentro) => (existe(ctx, c) ? `<a class="${clase}" href="${L.esc(ruta(ctx, c))}" style="--col:var(--${L.esc(c.color)});--sobre:var(--sobre-${L.esc(c.color)})">${dentro}</a>` : `<article class="${clase}" style="--col:var(--${L.esc(c.color)});--sobre:var(--sobre-${L.esc(c.color)})">${dentro}</article>`);

  L.bloque({
    tipo: 'clubes', nombre: 'Tarjetas de clubes', que: 'Cada tarjeta lleva a la página de su club.', icono: 'clubes', fondo: 'fondo',
    colores: ['clubes', ['tarjeta', 'Tarjetas', 'tapas'], ['sobreTarjeta', 'Texto de las tarjetas', 'tapas'], ['linea', 'Líneas', 'lista']], columnas: 'tapas,cuadernos',
    variantes: [{ id: 'tapas', nombre: 'Tapas de color' }, { id: 'cuadernos', nombre: 'Cuadernos' }, { id: 'lista', nombre: 'Lista' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'enlace', nombre: 'Texto del enlace', tipo: 'texto' }],
    inicial: { titulo: 'Tres clubes, una misma mesa.', texto: 'Cada club tiene sus grupos, su día y su libro. Puedes estar en uno o en los tres.', enlace: 'Conoce el club' },
    dibujar(b, ctx) {
      const v = b.diseno.variante;
      const ir = (c) => (existe(ctx, c) && b.contenido.enlace ? `<span class="cl-ir">${L.esc(b.contenido.enlace)}${L.ic('flecha', 18)}</span>` : '');
      const t = (c) => {
        const l = actual(ctx, c), port = l ? L.portada(l, {}) : '';
        if (v === 'lista') return caja(ctx, c, 'cl cl-lista', `${port}<div class="cl-cuerpo"><h3 class="t-tarjeta">${L.esc(c.nombre)}</h3><p>${L.linea(c.texto)}</p>${ir(c)}</div>`);
        if (v === 'cuadernos') return caja(ctx, c, 'cl cl-cuaderno', `<div class="cl-tapa"><h3>${L.esc(c.nombre)}</h3>${port}<span class="cl-resorte"></span></div><div class="cl-cuerpo"><p>${L.linea(c.texto)}</p>${ir(c)}</div>`);
        return caja(ctx, c, 'cl cl-tapas', `<div class="cl-tapa"><span class="cl-circulo"></span><h3>${L.esc(c.nombre)}</h3>${port}</div><div class="cl-cuerpo"><p>${L.linea(c.texto)}</p>${c.modalidad ? `<p class="nota">${L.esc(c.modalidad)}</p>` : ''}${ir(c)}</div>`);
      };
      return `<div class="dentro">${L.cabecera(b, ctx)}<div class="cl-g cl-g-${v}">${ctx.clubes.map(t).join('')}</div></div>`;
    }
  });

  L.bloque({
    tipo: 'club-cabecera', nombre: 'Cabecera de un club', que: 'Abre la página de un club: nombre, de qué se trata y su libro.', icono: 'clubes', fondo: 'fondo',
    colores: ['clubes', ['icono', 'Ícono']],
    variantes: [{ id: 'color', nombre: 'Con el color del club' }, { id: 'clara', nombre: 'Clara' }],
    campos: [{ id: 'club', nombre: 'Club', tipo: 'club', obligatorio: true }, { id: 'titulo', nombre: 'Título (vacío: el nombre del club)', tipo: 'texto' }, { id: 'texto', nombre: 'Texto (vacío: la descripción del club)', tipo: 'largo' }, { id: 'boton', nombre: 'Botón', tipo: 'texto' }, { id: 'destino', nombre: '¿A dónde lleva?', tipo: 'destino' }, { id: 'whatsapp', nombre: 'Texto del botón de WhatsApp', tipo: 'texto', ayuda: 'Sale solo si hay un número en Marca.' }],
    inicial: { club: '', titulo: '', texto: '', boton: 'Quiero saber más', destino: 'bloque:unete', whatsapp: 'Escríbenos por WhatsApp' },
    dibujar(b, ctx) {
      const c = ctx.clubes.find((x) => x.id === b.contenido.club) || (ctx.vista ? ctx.clubes[0] : null);
      if (!c) return '';
      const l = actual(ctx, c), k = b.contenido, wa = L.whatsapp(ctx.doc, `Hola, quiero saber más del ${(c.largo || c.nombre).toLowerCase()}.`);
      return `<div class="dentro cc cc-${L.esc(b.diseno.variante)}" style="--col:var(--${L.esc(c.color)});--sobre:var(--sobre-${L.esc(c.color)})"><div class="cc-caja"><div class="cc-t"><h1 class="t-portada">${L.linea(k.titulo || c.largo || c.nombre)}</h1><p class="entrada">${L.linea(k.texto || c.texto)}</p>${c.modalidad ? `<p class="cc-mod">${L.ic('calendario', 20)}${L.esc(c.modalidad)}</p>` : ''}<div class="acciones">${L.enlace(k.boton, k.destino, ctx, 'boton')}${wa && k.whatsapp ? `<a class="enlace" href="${L.esc(wa)}" target="_blank" rel="noopener">${L.esc(k.whatsapp)}</a>` : ''}</div></div>${l ? `<div class="cc-l">${L.portada(l, { boton: true, pronto: true })}</div>` : ''}</div></div>`;
    }
  });
})();
