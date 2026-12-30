/* Bloques de libros: lo que se lee ahora y lo que ya se leyó. */
(function () {
  const L = window.LMA;
  const campoClub = { id: 'club', nombre: '¿De qué club?', tipo: 'club' };
  const ficha = (x, conClub = true) => `<article class="lb">${conClub ? `<h3 class="lb-club"><span class="punto" style="background:var(--${L.esc(x.club.color)})"></span>${L.esc(x.club.nombre)}</h3>` : ''}${L.portada(x.libro, { boton: true })}<div><p class="t-libro">${L.esc(x.libro.titulo)}</p><p class="nota">${L.esc(x.libro.autor)}${x.cuando ? ` · ${L.esc(x.cuando)}` : ''}</p></div></article>`;

  L.bloque({
    tipo: 'leyendo', nombre: 'Lo que estamos leyendo', que: 'El libro actual de cada club. Se llena desde la sección Libros.', icono: 'libro', fondo: 'fondo',
    colores: ['clubes'], columnas: true,
    variantes: [{ id: 'columnas', nombre: 'Uno por club' }, { id: 'fichas', nombre: 'Fichas con sinopsis' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, campoClub],
    inicial: { titulo: 'Lo que estamos leyendo', texto: '', club: '' },
    dibujar(b, ctx) {
      const club = b.contenido.club || '', lista = L.librosDe(ctx, 'leyendo', club);
      if (!lista.length && !ctx.vista) return '';
      const cuerpo = !lista.length ? L.vacio(ctx, 'Ningún libro está marcado como «leyendo». Márcalo en la sección Libros.')
        : b.diseno.variante === 'fichas' || club
          ? `<div class="lf-g">${lista.map((x) => `<article class="lf">${L.portada(x.libro, { boton: true })}<div class="lf-t">${club ? '' : `<p class="lb-club"><span class="punto" style="background:var(--${L.esc(x.club.color)})"></span>${L.esc(x.club.nombre)}</p>`}<h3 class="t-tarjeta"><em>${L.esc(x.libro.titulo)}</em></h3><p class="nota">${L.esc(x.libro.autor)}</p>${x.libro.sinopsis ? `<p>${L.linea(x.libro.sinopsis)}</p>` : ''}</div></article>`).join('')}</div>`
          : `<div class="lb-g lb-ahora">${lista.map((x) => ficha(x)).join('')}</div>`;
      return `<div class="dentro">${L.cabecera(b, ctx)}${cuerpo}</div>`;
    }
  });

  L.bloque({
    tipo: 'leidos', nombre: 'Lo que hemos leído', que: 'Los libros que han pasado por los clubes, con filtro por club.', icono: 'album', fondo: 'superficie',
    colores: ['clubes'], columnas: 'rejilla',
    variantes: [{ id: 'fila', nombre: 'Fila que se desliza' }, { id: 'rejilla', nombre: 'Rejilla' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, campoClub, { id: 'boton', nombre: 'Enlace', tipo: 'texto' }, { id: 'destino', nombre: '¿A dónde lleva?', tipo: 'destino' }],
    inicial: { titulo: 'Lo que hemos leído', texto: '', club: '', boton: '', destino: '' },
    dibujar(b, ctx) {
      const club = b.contenido.club || '', lista = L.librosDe(ctx, 'leido', club);
      if (!lista.length && !ctx.vista) return '';
      const con = ctx.clubes.filter((c) => lista.some((x) => x.club.id === c.id));
      const filtros = !club && con.length > 1 ? `<div class="chips" role="group" aria-label="Filtrar por club"><button type="button" class="chip" data-filtro="" aria-pressed="true">Todos</button>${con.map((c) => `<button type="button" class="chip" data-filtro="${L.esc(c.id)}" aria-pressed="false">${L.esc(c.nombre)}</button>`).join('')}</div>` : '';
      return `<div class="dentro">${L.cabecera(b, ctx, L.enlace(b.contenido.boton, b.contenido.destino, ctx))}${filtros}${lista.length ? `<div class="${b.diseno.variante === 'rejilla' ? 'lb-g lb-rejilla' : 'lb-fila'}" ${b.diseno.variante === 'fila' ? 'tabindex="0" role="group" aria-label="Libros leídos"' : ''}>${lista.map((x) => `<div data-club="${L.esc(x.club.id)}">${ficha(x, !club)}</div>`).join('')}</div>` : L.vacio(ctx, 'Todavía no hay libros marcados como leídos.')}</div>`;
    },
    activar(el) {
      el.querySelectorAll('[data-filtro]').forEach((bt) => bt.addEventListener('click', () => {
        el.querySelectorAll('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === bt)));
        el.querySelectorAll('[data-club]').forEach((x) => { x.hidden = !!bt.dataset.filtro && x.dataset.club !== bt.dataset.filtro; });
      }));
    }
  });
})();
