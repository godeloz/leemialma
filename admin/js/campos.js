/* Piezas del panel: crear elementos y dibujar cada tipo de campo. */
(function () {
  const L = window.LMA, U = (L.ui = {});
  const h = (U.h = (et, at, ...hijos) => {
    const e = document.createElement(et);
    Object.entries(at || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v; else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    hijos.flat(9).forEach((x) => { if (x != null && x !== false) e.append(x); });
    return e;
  });
  const ic = (U.ic = (n, t = 20) => h('span', { class: 'i', html: L.ic(n, t) }));
  U.bt = (texto, icono, fn, clase = '') => h('button', { type: 'button', class: 'bt ' + clase, onclick: fn }, icono && ic(icono, 18), texto);
  U.ib = (nombre, icono, fn, at = {}) => h('button', Object.assign({ type: 'button', class: 'ib', 'aria-label': nombre, title: nombre, onclick: fn }, at), ic(icono, 18));
  let tAviso; U.aviso = (t, mal) => { const a = document.getElementById('aviso'); a.textContent = t; if (a.showPopover) { a.popover = 'manual'; if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } /* por encima de los cuadros abiertos */ a.className = 'on' + (mal ? ' mal' : ''); clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = ''; }, mal ? 7000 : 3200); };
  U.confirmar = (titulo, texto, si) => new Promise((fin) => {
    const d = h('dialog', { class: 'dialogo', 'aria-label': titulo }, h('h2', {}, titulo), h('p', {}, texto), h('div', { class: 'fila fin' }, U.bt('Cancelar', null, () => d.close()), U.bt(si, null, () => { d.returnValue = 'si'; d.close('si'); }, 'fuerte')));
    d.addEventListener('close', () => { fin(d.returnValue === 'si'); d.remove(); }); document.body.append(d); d.showModal();
  });

  let n = 0;
  const con = (nombre, ayuda, control) => { const id = 'c' + ++n; (control.matches('input,select,textarea') ? control : control.querySelector('input,select,textarea') || control).id = id; return h('div', { class: 'campo' }, h('label', { for: id }, nombre), control, ayuda && h('p', { class: 'ayuda' }, ayuda)); };
  U.texto = (nombre, valor, fn, o = {}) => con(nombre, o.ayuda, h('input', { type: o.tipo || 'text', value: valor || '', placeholder: o.ejemplo, maxlength: o.max || 300, oninput: (e) => fn(e.target.value) }));
  U.largo = (nombre, valor, fn, o = {}) => con(nombre, o.ayuda, h('textarea', { rows: o.alto || 4, value: valor || '', oninput: (e) => fn(e.target.value) }));
  U.lista = (nombre, valor, opciones, fn, o = {}) => { const s = h('select', { onchange: (e) => fn(e.target.value) }, opciones.map(([v, t]) => h('option', { value: v }, t))); s.value = valor == null ? '' : valor; return con(nombre, o.ayuda, s); };
  U.si = (nombre, valor, fn, ayuda) => h('label', { class: 'si' }, h('input', { type: 'checkbox', checked: !!valor, onchange: (e) => fn(e.target.checked, e) }), h('span', { class: 'palanca' }), h('span', {}, nombre, ayuda && h('small', {}, ayuda)));
  U.segmentos = (nombre, valor, opciones, fn) => {
    const g = 's' + ++n;
    return h('fieldset', { class: 'campo' }, h('legend', {}, nombre), h('div', { class: 'seg' }, opciones.map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: g, value: v, checked: v === valor, onchange: () => fn(v) }), h('span', {}, t)))));
  };
  // Barra para lo grueso y botones − / + para el ajuste fino
  U.tamano = (nombre, valor, min, max, fn) => {
    const id = 't' + ++n, sal = h('output', { for: id }, valor + ' px'), r = h('input', { id, type: 'range', min, max, step: 1, value: valor, oninput: () => poner(+r.value) });
    const poner = (v) => { v = Math.max(min, Math.min(max, v)); r.value = v; sal.textContent = v + ' px'; fn(v); };
    return h('div', { class: 'campo' }, h('div', { class: 'fila entre' }, h('label', { for: id }, nombre), sal), h('div', { class: 'fila tam' }, U.ib('Más pequeño', 'menos', () => poner(+r.value - 2)), r, U.ib('Más grande', 'mas', () => poner(+r.value + 2))));
  };
  U.imagen = (nombre, valor, fn, o = {}) => {
    const caja = h('div', { class: 'img' + (o.clase ? ' ' + o.clase : '') }), entrada = h('input', { type: 'file', accept: 'image/svg+xml,image/png,image/jpeg,image/webp', class: 'oculto', tabindex: -1, 'aria-hidden': 'true' });
    const pintar = (u, ocupado) => {
      const url = L.imagenSegura(u); caja.replaceChildren(url ? h('img', { src: url.startsWith('assets/') ? '../' + url : url, alt: '' }) : h('span', { class: 'img-no' }, ic('foto', 26)), h('div', { class: 'fila' }, h('button', { type: 'button', class: 'bt', disabled: ocupado, onclick: () => entrada.click() }, ic('subir', 18), ocupado ? 'Subiendo…' : url ? 'Cambiar' : 'Subir imagen'), url && !ocupado && U.ib('Quitar imagen', 'basura', () => { valor = ''; pintar(''); fn(''); })));
    };
    entrada.addEventListener('change', async () => {
      const f = entrada.files[0]; entrada.value = ''; if (!f) return; pintar(valor, true);
      try { valor = await L.adm.subir(f, o.carpeta || 'fotos', o.maximo, o.formato); fn(valor); } catch (e) { U.aviso(e.message, true); }
      pintar(valor);
    });
    pintar(valor);
    return h('div', { class: 'campo' }, h('span', { class: 'rotulo' }, nombre), caja, entrada, o.ayuda && h('p', { class: 'ayuda' }, o.ayuda));
  };

  const destinos = (doc) => [['', 'Sin enlace'], ...doc.paginas.map((p) => ['pagina:' + p.slug, 'Página: ' + p.titulo]), ...[...new Set(doc.paginas.flatMap((p) => p.bloques.map((b) => b.tipo)))].map((t) => ['bloque:' + t, 'Bloque: ' + L.bloques[t].nombre]), ...(U.encuestas || []).map((x) => ['encuesta:' + x.id, 'Encuesta: ' + x.titulo]), ['whatsapp', 'WhatsApp (el de Marca)'], ['otro', 'Otra dirección…']];
  U.destino = (nombre, valor, fn, doc) => {
    const op = destinos(doc), fuera = valor && !op.some(([v]) => v === valor) || valor === 'otro';
    const caja = h('div', {}), url = h('input', { type: 'url', placeholder: 'https://…', 'aria-label': 'Dirección', value: fuera && valor !== 'otro' ? valor : '', hidden: !fuera, oninput: () => fn(url.value.trim()) });
    const s = h('select', { onchange: () => { url.hidden = s.value !== 'otro'; if (s.value === 'otro') { url.focus(); fn(url.value.trim()); } else fn(s.value); } }, op.map(([v, t]) => h('option', { value: v }, t)));
    s.value = fuera ? 'otro' : valor || ''; caja.append(s, url); return con(nombre, '', caja);
  };
  U.icono = (nombre, valor, fn) => {
    const g = 'i' + ++n;
    return h('fieldset', { class: 'campo' }, h('legend', {}, nombre), h('div', { class: 'iconos' }, L.iconosContenido.map((x) => h('label', { title: x }, h('input', { type: 'radio', name: g, checked: x === valor, 'aria-label': x, onchange: () => fn(x) }), ic(x, 22)))));
  };

  /* Lista que se ordena, se agrega y se quita */
  U.repetir = (def, valores, cambio, dibujar) => {
    const caja = h('div', { class: 'rep' });
    const pintar = (abierto) => {
      caja.replaceChildren(...valores.map((v, i) => {
        const resumen = h('span', {}); const titulo = () => { resumen.textContent = v.texto || v.cifra || v[def.campos && def.campos[0].id] || `${def.uno} ${i + 1}`; if (def.campos && def.campos[0].tipo === 'imagen') resumen.textContent = v.texto || `Foto ${i + 1}`; }; titulo();
        const mover = (d) => { const [x] = valores.splice(i, 1); valores.splice(i + d, 0, x); cambio(); pintar(-1); };
        return h('details', { open: abierto === i }, h('summary', {}, resumen, h('span', { class: 'fila' }, U.ib('Subir', 'arriba', (e) => { e.preventDefault(); mover(-1); }, { disabled: i === 0 }), U.ib('Bajar', 'abajo', (e) => { e.preventDefault(); mover(1); }, { disabled: i === valores.length - 1 }), U.ib('Quitar', 'basura', (e) => { e.preventDefault(); valores.splice(i, 1); cambio(); pintar(-1); }))), h('div', { class: 'rep-c' }, dibujar(v, () => { titulo(); cambio(); })));
      }), valores.length < (def.max || 50) ? U.bt('Agregar ' + (def.uno || 'elemento'), 'mas', () => { valores.push(def.nuevo ? def.nuevo() : Object.fromEntries(def.campos.map((c) => [c.id, c.tipo === 'icono' ? 'libro' : '']))); cambio(); pintar(valores.length - 1); }) : '');
    };
    pintar(-1);
    return h('fieldset', { class: 'campo' }, h('legend', {}, def.nombre), caja);
  };

  /* Un campo según lo que declara el bloque */
  U.campo = (c, obj, cambio, E) => {
    const v = obj[c.id], fn = (x) => { obj[c.id] = x; cambio(); };
    switch (c.tipo) {
      case 'largo': return U.largo(c.nombre, v, fn, c);
      case 'imagen': return U.imagen(c.nombre, v, fn, c);
      case 'destino': return U.destino(c.nombre, v, fn, E.doc);
      case 'icono': return U.icono(c.nombre, v, fn);
      case 'club': return U.lista(c.nombre, v, [...(c.obligatorio ? [] : [['', 'De todos']]), ...E.clubes.map((x) => [x.id, x.nombre])], fn);
      case 'si': return U.si(c.nombre, v !== false, fn, c.ayuda);
      case 'opcion': return U.lista(c.nombre, v, c.opciones, fn, c);
      case 'encuesta': return U.lista(c.nombre, v, [['', 'Todas las que estén visibles'], ...E.encuestas.map((x) => [x.id, x.titulo])], fn);
      case 'lista': if (!Array.isArray(v)) obj[c.id] = []; return U.repetir(c, obj[c.id], cambio, (x, avisar) => c.campos.map((s) => U.campo(s, x, avisar, E)));
      default: return U.texto(c.nombre, v, fn, c);
    }
  };
})();
