/* Módulo principal: lo primero que se ve. */
(function () {
  const L = window.LMA;
  const estrella = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z"/></svg>';
  const trio = (ctx) => {
    let ids = L.librosDe(ctx, 'leyendo').map((x) => x);
    const vistos = new Set(); ids = ids.filter((x) => !vistos.has(x.libro.id) && vistos.add(x.libro.id));
    L.librosDe(ctx, 'leido').forEach((x) => { if (ids.length < 3 && !vistos.has(x.libro.id)) { vistos.add(x.libro.id); ids.push(x); } });
    return ids.slice(0, 3);
  };
  const textos = (b, ctx) => {
    const c = b.contenido;
    return `<div class="pt-txt">${c.titulo ? `<h1 class="t-portada">${L.linea(c.titulo)}</h1>` : ''}${c.texto ? `<p class="entrada">${L.linea(c.texto)}</p>` : ''}
<div class="acciones">${L.enlace(c.boton, c.destino, ctx, 'boton')}${L.enlace(c.boton2, c.destino2, ctx)}</div></div>`;
  };
  L.bloque({
    tipo: 'portada', nombre: 'Módulo principal', que: 'Lo primero que se ve: quiénes son y qué están leyendo.', icono: 'inicio', fondo: 'fondo',
    colores: [['tarjeta', 'Etiqueta', 'montadas'], ['sobreTarjeta', 'Texto de la etiqueta', 'montadas'], ['sec', 'Estrella', 'montadas'], ['acento', 'Círculo grande', 'montadas'], ['c1', 'Círculo pequeño', 'montadas']],
    variantes: [{ id: 'montadas', nombre: 'Portadas montadas' }, { id: 'centrada', nombre: 'Texto al centro y fila de portadas' }, { id: 'foto', nombre: 'Con una foto' }],
    campos: [
      { id: 'titulo', nombre: 'Titular', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' },
      { id: 'boton', nombre: 'Botón', tipo: 'texto' }, { id: 'destino', nombre: '¿A dónde lleva?', tipo: 'destino' },
      { id: 'boton2', nombre: 'Segundo enlace', tipo: 'texto' }, { id: 'destino2', nombre: '¿A dónde lleva?', tipo: 'destino' },
      { id: 'etiqueta', nombre: 'Etiqueta sobre la portada', tipo: 'texto', variantes: ['montadas'] },
      { id: 'imagen', nombre: 'Foto', tipo: 'imagen', variantes: ['foto'] }, { id: 'imagenTexto', nombre: 'Describe la foto', tipo: 'texto', variantes: ['foto'] }
    ],
    inicial: { titulo: 'Los libros se leen mejor en compañía.', texto: 'Somos una comunidad de clubes de lectura en Medellín. Cada semana nos encontramos a conversar lo que leemos: literatura, libros en inglés y lecturas sobre el planeta.', boton: 'Conoce los clubes', destino: 'bloque:clubes', boton2: 'Haz parte', destino2: 'pagina:haz-parte', etiqueta: 'Lo que estamos leyendo', imagen: '', imagenTexto: '' },
    dibujar(b, ctx) {
      const v = b.diseno.variante, libros = trio(ctx);
      if (v === 'centrada') return `<div class="dentro pt pt-centrada">${textos(b, ctx)}<div class="pt-fila">${libros.map((x) => L.portada(x.libro, { boton: true, pronto: true })).join('')}</div></div>`;
      if (v === 'foto') {
        const u = L.imagenSegura(b.contenido.imagen);
        return `<div class="dentro pt">${textos(b, ctx)}<div class="pt-foto">${u ? `<img src="${L.esc(u)}" alt="${L.esc(b.contenido.imagenTexto)}">` : L.vacio(ctx, 'Sube una foto de un encuentro para este espacio.')}</div></div>`;
      }
      // El primero de la lista va al centro
      const [centro, izq, der] = libros;
      return `<div class="dentro pt">${textos(b, ctx)}<div class="pt-comp">
<span class="conf" style="left:3%;top:6%;width:10%;color:var(--sec)">${estrella}</span><span class="conf redondo" style="right:4%;bottom:12%;width:11%;background:var(--acento)"></span><span class="conf redondo" style="left:7%;bottom:9%;width:6%;background:var(--c1)"></span>
${izq ? `<div class="pt-l pt-izq">${L.portada(izq.libro, { boton: true, pronto: true })}</div>` : ''}${der ? `<div class="pt-l pt-der">${L.portada(der.libro, { boton: true, pronto: true })}</div>` : ''}
${centro ? `<div class="pt-l pt-cen">${L.portada(centro.libro, { boton: true, pronto: true })}</div><div class="pt-etq"><span>${L.esc(b.contenido.etiqueta)}</span><strong>${L.esc(centro.club.largo || centro.club.nombre)}</strong></div>` : ''}</div></div>`;
    }
  });
})();
