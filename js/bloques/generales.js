/* Bloques que sirven en cualquier página: texto, invitación, app y pie. */
(function () {
  const L = window.LMA;

  L.bloque({
    tipo: 'texto', nombre: 'Texto', que: 'Título y párrafos, para cualquier página.', icono: 'menu', fondo: 'fondo',
    colores: [['c1', 'Viñetas']],
    variantes: [{ id: 'columna', nombre: 'Una columna' }, { id: 'lado', nombre: 'Título al lado' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo', alto: 10, ayuda: 'Deja una línea en blanco entre párrafos. «## » hace un subtítulo y «- » una lista.' }],
    inicial: { titulo: 'Un título', texto: 'Escribe aquí.' },
    dibujar: (b, ctx) => `<div class="dentro tx tx-${L.esc(b.diseno.variante)}">${b.contenido.titulo ? `<h2 class="t-seccion">${L.linea(b.contenido.titulo)}</h2>` : ''}<div class="prosa">${L.parrafos(b.contenido.texto)}</div></div>`
  });

  L.bloque({
    tipo: 'llamada', nombre: 'Invitación', que: 'Una frase y un botón.', icono: 'corazon', fondo: 'acento',
    colores: [['tarjeta', 'Tarjeta', 'tarjeta'], ['sobreTarjeta', 'Texto de la tarjeta', 'tarjeta']],
    variantes: [{ id: 'franja', nombre: 'Franja completa' }, { id: 'tarjeta', nombre: 'Tarjeta' }],
    campos: [{ id: 'titulo', nombre: 'Frase', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'boton', nombre: 'Botón', tipo: 'texto' }, { id: 'destino', nombre: '¿A dónde lleva?', tipo: 'destino' }],
    inicial: { titulo: '¿Te sumas a la próxima lectura?', texto: '', boton: 'Haz parte', destino: 'pagina:haz-parte' },
    dibujar: (b, ctx) => `<div class="dentro ll ll-${L.esc(b.diseno.variante)}"><div><h2 class="t-seccion">${L.linea(b.contenido.titulo)}</h2>${b.contenido.texto ? `<p class="entrada">${L.linea(b.contenido.texto)}</p>` : ''}</div>${L.enlace(b.contenido.boton, b.contenido.destino, ctx, 'boton')}</div>`
  });

  /* La app: el botón instala donde el navegador lo permite; si no, explica cómo. */
  let instalador = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalador = e; });
  L.bloque({
    tipo: 'app', nombre: 'La app en el bolsillo', que: 'Invita a instalar el sitio en el celular.', icono: 'movil', fondo: 'fondo',
    colores: [['celular', 'Marco del celular', 'celular']],
    variantes: [{ id: 'celular', nombre: 'Con el celular' }, { id: 'franja', nombre: 'Solo texto' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'boton', nombre: 'Botón', tipo: 'texto' }],
    inicial: { titulo: 'Tu club, en el bolsillo.', texto: 'Instala Lee mi alma en tu celular, como una app. No ocupa casi nada y se abre de una, sin pasar por la tienda.', boton: 'Instalar la app' },
    dibujar(b, ctx) {
      const c = b.contenido, libros = L.librosDe(ctx, 'leyendo').slice(0, 3);
      return `<div class="dentro ap ap-${L.esc(b.diseno.variante)}"><div class="ap-t"><h2 class="t-seccion">${L.linea(c.titulo)}</h2><p class="entrada">${L.linea(c.texto)}</p>${c.boton ? `<button type="button" class="boton" data-instalar>${L.esc(c.boton)}</button>` : ''}<p class="ap-como" role="status" hidden></p></div>${b.diseno.variante === 'celular' ? `<div class="ap-cel" aria-hidden="true"><div class="ap-pant"><div class="ap-cab">${L.logo({ marca: Object.assign({}, ctx.doc.marca, { logos: { principal: Object.assign({}, ctx.doc.marca.logos.principal, { cualMovil: '' }) } }), apariencia: ctx.doc.apariencia, paletas: ctx.doc.paletas }, 'principal', L.paletaDe(ctx.doc, b.diseno).colores.fondo)}</div><p class="ap-h">Lo que estamos leyendo</p>${libros.map((x) => `<div class="ap-l">${L.portada(x.libro)}<span><b>${L.esc(x.club.nombre)}</b><em>${L.esc(x.libro.titulo)}</em></span></div>`).join('')}<div class="ap-tabs">${['inicio', 'clubes', 'mano', 'album'].map((i, n) => `<span${n ? '' : ' class="on"'}>${L.ic(i, 18)}</span>`).join('')}</div></div></div>` : ''}</div>`;
    },
    activar(el) {
      const bt = el.querySelector('[data-instalar]'), como = el.querySelector('.ap-como'); if (!bt) return;
      if (window.matchMedia('(display-mode: standalone)').matches) { bt.hidden = true; return; }
      bt.addEventListener('click', async () => {
        if (instalador) { const i = instalador; instalador = null; i.prompt(); return; }
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), android = /android/i.test(navigator.userAgent);
        como.textContent = ios ? 'En Safari, toca el botón de compartir y elige «Agregar a inicio».' : android ? 'Abre el menú del navegador (los tres puntos) y elige «Instalar app» o «Agregar a la pantalla de inicio».' : 'Abre esta página en tu celular. En iPhone: compartir y «Agregar a inicio». En Android: menú del navegador e «Instalar app».';
        como.hidden = false;
      });
    }
  });

  L.bloque({
    tipo: 'pie', nombre: 'Pie de página', que: 'El cierre de todas las páginas.', icono: 'abajo', fondo: 'acento', global: true,
    colores: [['icono', 'Íconos']],
    variantes: [{ id: 'banda', nombre: 'Banda con frase' }, { id: 'columnas', nombre: 'Logo y enlaces' }],
    campos: [{ id: 'titulo', nombre: 'Frase', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'texto' }, { id: 'enlaces', nombre: 'Enlaces', tipo: 'lista', max: 10, uno: 'enlace', campos: [{ id: 'texto', nombre: 'Texto', tipo: 'texto' }, { id: 'destino', nombre: '¿A dónde lleva?', tipo: 'destino' }] }, { id: 'legal', nombre: 'Última línea', tipo: 'texto' }],
    inicial: { titulo: 'Nos vemos en el próximo encuentro.', texto: '', enlaces: [{ texto: 'Clubes', destino: 'bloque:clubes' }, { texto: 'Biblioteca', destino: 'pagina:biblioteca' }, { texto: 'Haz parte', destino: 'pagina:haz-parte' }, { texto: 'Política de datos', destino: 'pagina:politica-de-datos' }], legal: 'Lee mi alma · Comunidad de clubes de lectura en Medellín' },
    dibujar(b, ctx) {
      const c = b.contenido, ig = String(ctx.doc.marca.instagram || '').replace(/^@/, '').replace(/[^\w.]/g, ''), wa = L.whatsapp(ctx.doc);
      return `<div class="dentro pi pi-${L.esc(b.diseno.variante)}"><div class="pi-a"><div class="pi-t">${L.logo(ctx.doc, 'pie', L.estiloBloque(ctx.doc, b).fondo)}${c.titulo ? `<p class="t-seccion">${L.linea(c.titulo)}</p>` : ''}${c.texto ? `<p>${L.linea(c.texto)}</p>` : ''}</div><nav aria-label="Pie de página"><ul>${(c.enlaces || []).map((x) => L.enlace(x.texto, x.destino, ctx)).filter(Boolean).map((x) => `<li>${x}</li>`).join('')}${ig ? `<li><a class="enlace" href="https://www.instagram.com/${ig}/" target="_blank" rel="noopener">${L.ic('insta')}@${ig}</a></li>` : ''}${wa ? `<li><a class="enlace" href="${L.esc(wa)}" target="_blank" rel="noopener">${L.ic('whatsapp')}WhatsApp</a></li>` : ''}</ul></nav></div><p class="nota">© ${new Date().getFullYear()} ${L.esc(c.legal)}</p></div>`;
    }
  });
})();
