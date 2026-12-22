/* Bloques de la comunidad: cifras, unirse, quién está detrás y galería. */
(function () {
  const L = window.LMA;

  L.bloque({
    tipo: 'cifras', nombre: 'La comunidad en cifras', que: 'Hasta cuatro datos reales de la comunidad.', icono: 'gente', fondo: 'fondo',
    variantes: [{ id: 'tarjetas', nombre: 'Tarjetas con ícono' }, { id: 'linea', nombre: 'En una línea, sin ícono' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'lista', nombre: 'Datos', tipo: 'lista', max: 4, uno: 'dato', campos: [{ id: 'cifra', nombre: 'Dato', tipo: 'texto' }, { id: 'texto', nombre: 'Qué cuenta', tipo: 'texto' }, { id: 'icono', nombre: 'Ícono', tipo: 'icono' }] }],
    inicial: { titulo: '', texto: '', lista: [{ cifra: '400', texto: 'personas en la comunidad', icono: 'gente' }, { cifra: '3 clubes', texto: 'literatura, inglés y ecológico', icono: 'libro' }, { cifra: 'Cada semana', texto: 'nos encontramos a conversar', icono: 'taza' }, { cifra: 'Cada mes', texto: 'empieza un ciclo nuevo', icono: 'calendario' }] },
    dibujar: (b, ctx) => `<div class="dentro">${L.cabecera(b, ctx)}<ul class="cf-g cf-${L.esc(b.diseno.variante)}">${(b.contenido.lista || []).map((x) => `<li>${b.diseno.variante === 'tarjetas' ? L.ic(x.icono, 34, 1.4) : ''}<span class="cf-n">${L.esc(x.cifra)}</span><span class="cf-t">${L.esc(x.texto)}</span></li>`).join('')}</ul></div>`
  });

  L.bloque({
    tipo: 'unete', nombre: 'Únete a la comunidad', que: 'Formulario para dejar nombre, correo y temas. No crea una cuenta.', icono: 'mano', fondo: 'fondo',
    variantes: [{ id: 'panel', nombre: 'Panel de color y formulario' }, { id: 'tarjeta', nombre: 'Texto y tarjeta' }, { id: 'sencillo', nombre: 'Solo el formulario' }],
    campos: [
      { id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' },
      { id: 'beneficios', nombre: 'Beneficios', tipo: 'lista', max: 4, uno: 'beneficio', campos: [{ id: 'texto', nombre: 'Texto', tipo: 'texto' }] },
      { id: 'formulario', nombre: 'Título del formulario', tipo: 'texto' },
      { id: 'pregunta', nombre: 'Pregunta de los temas', tipo: 'texto' },
      { id: 'temas', nombre: 'Temas para elegir', tipo: 'lista', max: 20, uno: 'tema', campos: [{ id: 'texto', nombre: 'Tema', tipo: 'texto' }] },
      { id: 'boton', nombre: 'Botón', tipo: 'texto' },
      { id: 'autoriza', nombre: 'Texto de la autorización de datos', tipo: 'largo', ayuda: 'El enlace a la política se agrega solo.' },
      { id: 'graciasTitulo', nombre: 'Título al terminar', tipo: 'texto' }, { id: 'gracias', nombre: 'Mensaje al terminar', tipo: 'largo' },
      { id: 'whatsapp', nombre: 'Texto del enlace de WhatsApp', tipo: 'texto', ayuda: 'Sale solo si hay un número en Marca.' }
    ],
    inicial: {
      titulo: 'Únete a la comunidad.', texto: 'Deja tu nombre y tu correo, y te vamos contando. Es gratis y no tienes que crear una cuenta.',
      beneficios: [{ texto: 'Sabes qué va a leer cada club' }, { texto: 'Te avisamos cuando empieza un ciclo' }, { texto: 'Nos cuentas qué te gusta leer' }],
      formulario: 'Tus datos', pregunta: '¿Qué te gusta leer?',
      temas: ['Novela', 'Cuento', 'Poesía', 'Crónica', 'Ensayo', 'Autoras latinoamericanas', 'Libros en inglés', 'Naturaleza y ecología', 'Ciencia', 'Clásicos', 'Fantasía y ciencia ficción', 'Memorias'].map((texto) => ({ texto })),
      boton: 'Me apunto', autoriza: 'Autorizo a Lee mi alma a guardar mis datos y a escribirme sobre los clubes, los libros y los encuentros.',
      graciasTitulo: '¡Ya haces parte!', gracias: 'Guardamos tus datos. Te escribimos cuando haya algo bueno que contarte.', whatsapp: 'Escríbenos por WhatsApp'
    },
    dibujar(b, ctx) {
      const c = b.contenido, v = b.diseno.variante, k = L.esc(b.id), wa = L.whatsapp(ctx.doc, 'Hola, quiero unirme a Lee mi alma.');
      const pol = ctx.doc.paginas.some((p) => p.slug === 'politica-de-datos') ? ' <a class="enlace" href="#/politica-de-datos">Lee la política de datos</a>.' : '';
      const h = v === 'sencillo' ? 'h2' : 'h3';
      const lado = v === 'sencillo' ? '' : `<div class="un-a"><h2 class="t-seccion">${L.linea(c.titulo)}</h2><p class="entrada">${L.linea(c.texto)}</p><ul class="un-b">${(c.beneficios || []).map((x) => `<li>${L.ic('check', 20, 2.2)}<span>${L.linea(x.texto)}</span></li>`).join('')}</ul></div>`;
      return `<div class="dentro un un-${L.esc(v)}">${lado}<div class="un-f"><form novalidate>
<${h} class="t-tarjeta">${L.linea(v === 'sencillo' ? c.titulo : c.formulario)}</${h}>
<div class="campo"><label for="${k}-n">Tu nombre</label><input id="${k}-n" name="nombre" type="text" autocomplete="name" maxlength="80" required><p class="error" id="${k}-ne" hidden></p></div>
<div class="campo"><label for="${k}-c">Tu correo</label><input id="${k}-c" name="correo" type="email" autocomplete="email" inputmode="email" maxlength="160" required><p class="error" id="${k}-ce" hidden></p></div>
${(c.temas || []).length ? `<fieldset><legend>${L.esc(c.pregunta)} <span class="nota">Puedes elegir varios</span></legend><div class="chips">${c.temas.filter((t) => t.texto).map((t) => `<label class="chip"><input type="checkbox" name="temas" value="${L.esc(t.texto)}">${L.ic('check', 16, 2.2)}<span>${L.esc(t.texto)}</span></label>`).join('')}</div></fieldset>` : ''}
<p class="trampa" aria-hidden="true"><label>No llenes esto<input name="sitio_web" tabindex="-1" autocomplete="off"></label></p>
<div class="campo"><label class="autoriza"><input type="checkbox" name="autoriza" required><span>${L.linea(c.autoriza)}${pol}</span></label><p class="error" id="${k}-ae" hidden></p></div>
<p class="error" data-general role="alert" hidden></p>
<button type="submit" class="boton ancho">${L.esc(c.boton || 'Me apunto')}</button>
${wa && c.whatsapp ? `<a class="enlace centro" href="${L.esc(wa)}" target="_blank" rel="noopener">${L.esc(c.whatsapp)}</a>` : ''}</form></div></div>`;
    },
    activar(el, b, ctx) {
      const f = el.querySelector('form'); if (!f) return;
      const marcar = (campo, id, msj) => {
        const p = el.querySelector(`#${CSS.escape(b.id + '-' + id)}`); p.textContent = msj || ''; p.hidden = !msj;
        if (msj) { campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', p.id); } else { campo.removeAttribute('aria-invalid'); campo.removeAttribute('aria-describedby'); }
        return !msj;
      };
      const general = f.querySelector('[data-general]');
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault(); general.hidden = true;
        const { nombre, correo, autoriza } = f.elements;
        const ok = [
          marcar(nombre, 'ne', nombre.value.trim().length < 2 ? 'Escribe tu nombre.' : ''),
          marcar(correo, 'ce', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo.value.trim()) ? '' : 'Revisa el correo: algo le falta.'),
          marcar(autoriza, 'ae', autoriza.checked ? '' : 'Necesitamos tu autorización para guardar tus datos.')
        ];
        if (ok.includes(false)) { f.querySelector('[aria-invalid]').focus(); return; }
        if (ctx.vista) { general.textContent = 'Estás en la vista previa: aquí no se guardan datos.'; general.hidden = false; return; }
        const bt = f.querySelector('[type=submit]'), antes = bt.textContent; bt.disabled = true; bt.textContent = 'Guardando…';
        try {
          await L.datos.unirse({ nombre: nombre.value.trim(), correo: correo.value.trim(), temas: [...f.querySelectorAll('[name=temas]:checked')].map((x) => x.value), autorizacion: b.contenido.autoriza, origen: ctx.pagina.slug, trampa: f.elements.sitio_web.value });
          const g = document.createElement('div'); g.className = 'gracias'; g.tabIndex = -1;
          g.innerHTML = `${L.ic('corazon', 44, 1.4)}<h3 class="t-tarjeta">${L.linea(b.contenido.graciasTitulo)}</h3><p>${L.linea(b.contenido.gracias)}</p>`;
          f.replaceWith(g); g.focus();
        } catch (e) { general.textContent = e.message; general.hidden = false; bt.disabled = false; bt.textContent = antes; }
      });
    }
  });

  L.bloque({
    tipo: 'detras', nombre: 'Quién está detrás', que: 'Foto y texto en primera persona: el espacio de la marca personal.', icono: 'perfil', fondo: 'superficie',
    variantes: [{ id: 'izquierda', nombre: 'Foto a la izquierda' }, { id: 'derecha', nombre: 'Foto a la derecha' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'imagen', nombre: 'Foto', tipo: 'imagen' }, { id: 'imagenTexto', nombre: 'Describe la foto', tipo: 'texto' }, { id: 'boton', nombre: 'Enlace', tipo: 'texto' }, { id: 'destino', nombre: '¿A dónde lleva?', tipo: 'destino' }],
    inicial: { titulo: 'Quién está detrás', texto: '', imagen: '', imagenTexto: '', boton: '', destino: '' },
    dibujar(b, ctx) {
      const c = b.contenido, u = L.imagenSegura(c.imagen);
      if (!c.texto && !u && !ctx.vista) return '';
      return `<div class="dentro dt dt-${L.esc(b.diseno.variante)}"><div class="dt-f">${u ? `<img src="${L.esc(u)}" alt="${L.esc(c.imagenTexto)}" loading="lazy">` : L.vacio(ctx, 'Aquí va la foto.')}</div><div class="dt-t"><h2 class="t-seccion">${L.linea(c.titulo)}</h2>${c.texto ? `<div class="prosa">${L.parrafos(c.texto)}</div>` : L.vacio(ctx, 'Escribe quién está detrás de Lee mi alma.')}${L.enlace(c.boton, c.destino, ctx)}</div></div>`;
    }
  });

  L.bloque({
    tipo: 'galeria', nombre: 'Galería', que: 'Fotos de los encuentros.', icono: 'foto', fondo: 'fondo',
    variantes: [{ id: 'mosaico', nombre: 'Mosaico' }, { id: 'fila', nombre: 'Fila que se desliza' }],
    campos: [{ id: 'titulo', nombre: 'Título', tipo: 'texto' }, { id: 'texto', nombre: 'Texto', tipo: 'largo' }, { id: 'fotos', nombre: 'Fotos', tipo: 'lista', max: 24, uno: 'foto', campos: [{ id: 'imagen', nombre: 'Foto', tipo: 'imagen' }, { id: 'texto', nombre: 'Qué se ve', tipo: 'texto' }] }],
    inicial: { titulo: 'Así son los encuentros', texto: '', fotos: [] },
    dibujar(b, ctx) {
      const fotos = (b.contenido.fotos || []).filter((x) => L.imagenSegura(x.imagen));
      if (!fotos.length && !ctx.vista) return '';
      return `<div class="dentro">${L.cabecera(b, ctx)}${fotos.length ? `<div class="gl gl-${L.esc(b.diseno.variante)}"${b.diseno.variante === 'fila' ? ' tabindex="0" role="group" aria-label="Fotos"' : ''}>${fotos.map((x) => `<img src="${L.esc(L.imagenSegura(x.imagen))}" alt="${L.esc(x.texto)}" loading="lazy">`).join('')}</div>` : L.vacio(ctx, 'Agrega fotos de los encuentros.')}</div>`;
    }
  });
})();
