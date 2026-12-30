/* Encuestas: el bloque que invita a votar y lo que comparten el sitio y el
   administrador (tipos, colores y fechas). La votación está en encuesta.js. */
(function () {
  const L = window.LMA;
  const CAMPOS = [['fondo', 'Fondo'], ['superficie', 'Tarjetas y botones suaves'], ['linea', 'Líneas'], ['tinta', 'Texto'], ['suave', 'Texto secundario'], ['e-si', 'Botón «Quiero leerlo»'], ['e-si-t', 'Texto de «Quiero leerlo»'], ['e-no', 'Botón «No quiero»'], ['e-no-t', 'Texto de «No quiero»'], ['e-barra', 'Barra de avance'], ['e-cor', 'Corazón de los resultados']];
  const juego = (nombre, v) => ({ nombre, colores: Object.fromEntries(CAMPOS.map(([k], i) => [k, v[i]])) });
  const JUEGOS = [
    juego('Blanco', ['#FFFFFF', '#F5F5F7', '#E3E3E8', '#1D1D1F', '#66666C', '#C93A24', '#FFFFFF', '#EDEDF0', '#1D1D1F', '#C93A24', '#C93A24']),
    juego('Crema', ['#FBF3EC', '#FFFAF6', '#E9CFC4', '#3B1F16', '#6B4A40', '#3B1F16', '#FFF5EF', '#F6C1CC', '#3B1F16', '#3B1F16', '#C93A24']),
    juego('Noche', ['#121214', '#232327', '#38383E', '#F5F5F7', '#ACACB4', '#F6C1CC', '#3B1F16', '#2E2E34', '#F5F5F7', '#F6C1CC', '#F6C1CC'])
  ];
  const colores = (e) => { const c = Object.assign({}, JUEGOS[0].colores); CAMPOS.forEach(([k]) => { const v = (e.colores || {})[k]; if (L.esColor(v)) c[k] = v; }); if (!L.esColor((e.colores || {})['e-cor'])) c['e-cor'] = c['e-si']; return c; }; // sin corazón elegido, el del botón «Quiero leerlo»
  const zona = { timeZone: 'America/Bogota' };
  const N = (L.encuestas = {
    TIPOS: { quiero: ['Quiero / no quiero', 'Se responde libro por libro, deslizando cartas. Ganan los que más gente quiere leer.'], una: ['Una sola opción', 'Un sondeo corto: cada persona elige una respuesta.'], varias: ['Varias opciones', 'Un sondeo en el que se puede marcar más de una respuesta.'] },
    CAMPOS, JUEGOS, colores,
    vars: (e) => Object.entries(colores(e)).map(([k, v]) => `--${k}:${v}`).join(';'),
    fase: (e) => (new Date(e.abre) > new Date() ? 'antes' : e.cierra && new Date(e.cierra) < new Date() ? 'cerrada' : 'abierta'),
    dia: (f, conSemana = true) => new Date(f).toLocaleDateString('es-CO', Object.assign(conSemana ? { weekday: 'long' } : {}, { day: 'numeric', month: 'long' }, zona)).replace(',', ''),
    iso: (f) => (f ? new Date(f).toLocaleDateString('sv-SE', zona) : ''),
    href: (e, vista) => `#/encuesta/${encodeURIComponent(e.id)}${vista ? '/' + vista : ''}`
  });

  L.bloque({
    tipo: 'encuestas', nombre: 'Encuestas abiertas', que: 'Invita a votar. Sale solo cuando hay una encuesta visible.', icono: 'voto', fondo: 'superficie',
    colores: ['clubes', ['tarjeta', 'Tarjetas'], ['sobreTarjeta', 'Texto de las tarjetas']], tarjetaDe: 'fondo', columnas: true,
    variantes: [{ id: 'tarjetas', nombre: 'Tarjetas con portadas' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'encuesta', nombre: '¿Cuál encuesta?', tipo: 'encuesta' }],
    inicial: { titulo: '¿Qué leemos este año?', texto: 'Cuéntanos qué quieres leer. Vota todo el que quiera, aunque no esté en un club.', encuesta: '' },
    dibujar(b, ctx) {
      // Las cerradas se quedan 30 días, para quien vuelve a ver los resultados
      const lista = (ctx.encuestas || []).filter((e) => (b.contenido.encuesta ? e.id === b.contenido.encuesta : !e.cierra || new Date(e.cierra) > Date.now() - 30 * 864e5));
      if (!lista.length) return ctx.vista ? `<div class="dentro">${L.cabecera(b, ctx)}${L.vacio(ctx, 'No hay encuestas visibles. Créalas en la sección Encuestas.')}</div>` : '';
      const tarjeta = (e) => {
        const f = N.fase(e), y = L.encuesta && !ctx.vista ? L.encuesta.resumen(e) : { hechos: 0 }, total = e.opciones.length, club = ctx.clubes.find((c) => c.id === e.club);
        const tapas = e.opciones.filter((o) => o.libro).slice(0, 3), va = e.tipo === 'quiero' && y.hechos > 0 && y.hechos < total, fin = y.hechos > 0 && !va;
        const cuando = f === 'antes' ? `Abre el ${N.dia(e.abre)}.` : f === 'cerrada' ? `Cerró el ${N.dia(e.cierra)}.` : `${e.tipo === 'quiero' ? `${total} libros. ` : ''}${e.cierra ? `Cierra el ${N.dia(e.cierra)}.` : ''}`;
        const boton = f === 'antes' ? '' : `<a class="boton ancho" href="${L.esc(N.href(e))}">${f === 'cerrada' ? 'Ver resultados' : fin ? 'Ver mis respuestas' : va ? 'Seguir votando' : 'Votar'}</a>`;
        return `<article class="ev">${club ? `<p class="lb-club"><span class="punto" style="background:var(--${L.esc(club.color)})"></span>${L.esc(club.largo || club.nombre)}</p>` : ''}<div class="ev-t"><h3 class="t-tarjeta">${L.linea(e.titulo)}</h3><p class="nota">${L.esc(cuando)}</p></div>${tapas.length === 3 ? `<div class="ev-ab" aria-hidden="true">${tapas.map((o) => L.portada(Object.assign({}, o, { id: o.libro }))).join('')}</div>` : ''}${va && f === 'abierta' ? `<div><p class="nota">Vas en ${y.hechos} de ${total}.</p><div class="ev-av"><i style="width:${(y.hechos / total) * 100}%"></i></div></div>` : ''}${boton}</article>`;
      };
      return `<div class="dentro">${L.cabecera(b, ctx)}<div class="ev-g${lista.length === 1 ? ' ev-una' : ''}">${lista.map(tarjeta).join('')}</div></div>`;
    }
  });
})();
