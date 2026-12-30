/* Mensajes: escribir un correo, elegir a quién, probarlo, programarlo y ver qué pasó. */
(function () {
  const L = window.LMA, U = L.ui, K = L.comunidad, { h, ic, bt, ib } = U, { V, formulario, intentar, cuantas } = K;
  let M = null, tG = null, guardando = null, pend = null, tSigue = null, tAlcance = null;

  /* ---------- A quién ---------- */
  const PARTES = () => [['Personas', [['filtro', { relacion: '' }], ['filtro', { relacion: 'cuenta' }], ['filtro', { relacion: 'noticias' }], ['filtro', { relacion: 'matriculada' }], ['filtro', { relacion: 'sin' }], ['filtro', { relacion: 'antes' }], ['filtro', { relacion: 'equipo' }]]],
    ['Clubes y grupos', K.E.clubes.flatMap((c) => { const g = K.D.grupos.filter((x) => x.club === c.id); return g.length ? [['filtro', { donde: 'club:' + c.id }], ...g.map((x) => ['filtro', { donde: 'grupo:' + x.id }])] : []; })],
    ['Listas', K.D.listas.map((l) => ['lista', l.id])]].map(([t, xs]) => [t, xs.map(([k, v]) => (k === 'lista' ? { t: k, id: v } : { t: k, f: v }))]);
  const nombreParte = (x) => (x.t === 'lista' ? 'Lista: ' + ((K.D.listas.find((l) => l.id === x.id) || {}).nombre || 'borrada') : x.t === 'persona' ? (K.D.por.get(x.id) || { nombre: 'Persona borrada' }).nombre : K.enPalabras(x.f || {}));
  const resumen = (partes) => { const s = partes.filter((x) => x.t === 'persona'), o = partes.filter((x) => x.t !== 'persona').map(nombreParte); return [...o, ...(s.length > 3 ? [`${s.length} personas elegidas`] : s.map(nombreParte))].join(', ') || 'Nadie todavía'; };

  /* ---------- Guardar ---------- */
  const COLS = ['id', 'formato', 'tipo', 'asunto', 'vista', 'doc', 'para'];
  const fila = (c) => Object.assign(Object.fromEntries(COLS.map((k) => [k, L.copiar(c[k])])), { html: L.correo.html(c, K.E.doc), texto: L.correo.texto(c, K.E.doc), actualizado: new Date().toISOString() });
  const guardar = async () => { clearTimeout(tG); if (guardando) await guardando; const c = pend; pend = null; if (!c) return true; guardando = (async () => { try { await L.adm.poner('correos', fila(c)); decir('Borrador guardado'); return true; } catch (e) { pend = pend || c; decir('Sin guardar', true); U.aviso(e.message, true); return false; } })(); const r = await guardando; guardando = null; return r; };
  const decir = (t, mal) => { const e = document.querySelector('.ed-est'); if (e) { e.textContent = t; e.classList.toggle('ojo', !!mal); } };
  window.addEventListener('beforeunload', (e) => { if (pend || guardando) { e.preventDefault(); e.returnValue = ''; } });

  const nuevo = async (o = {}) => {
    const c = Object.assign({ id: L.id('correo'), formato: 'corto', tipo: 'noticias', asunto: '', vista: '', doc: L.correo.nuevo(M && M.ajustes.firma), para: { incluye: [], excluye: [] }, estado: 'borrador' }, o);
    if (!await intentar(() => L.adm.poner('correos', fila(c)))) return;
    V.pest = 'mensajes'; V.correo = c.id; await cargar(); K.dibujar();
  };
  // Desde Personas, un grupo, una lista o una ficha
  K.escribir = async (partes, tipo) => { if (!M && !await intentar(cargar)) return; const s = partes.every((x) => x.t === 'persona') && partes.length <= 10; await nuevo({ tipo: tipo || (s ? 'personal' : 'noticias'), para: { incluye: partes, excluye: [] } }); };

  /* ---------- Editor ---------- */
  const editor = (c) => {
    const marco = h('iframe', { title: 'Vista previa del correo', sandbox: '' }), alcance = h('p', { class: 'alcance', role: 'status' }), asunto = h('b', {}), personal = c.tipo === 'personal', nota = h('p', { class: 'ayuda' }, NOTA[c.tipo]);
    const ver = () => { marco.srcdoc = L.correo.muestra(L.correo.html(c, K.E.doc)); asunto.textContent = c.asunto || 'Sin asunto'; };
    let tV; const cambio = () => { pend = c; decir('Sin guardar'); clearTimeout(tG); tG = setTimeout(guardar, 900); clearTimeout(tV); tV = setTimeout(ver, 200); };
    const contar = () => {
      clearTimeout(tAlcance); if (!c.para.incluye.length) { alcance.textContent = 'Elige a quién le llega.'; return; } alcance.textContent = 'Contando…';
      tAlcance = setTimeout(async () => { try { const r = await L.adm.rpc('correo_alcance', { p_para: c.para, p_tipo: c.tipo }); alcance.replaceChildren(h('b', {}, `Le llega a ${cuantas(r.llega)}.`), ...[r.baja && ` ${r.baja === 1 ? '1 se dio' : r.baja + ' se dieron'} de baja.`, r.autorizacion && ` A ${r.autorizacion} le${r.autorizacion === 1 ? '' : 's'} falta autorizar.`, r.matricula && ` ${r.matricula === 1 ? '1 no tiene' : r.matricula + ' no tienen'} matrícula vigente.`].filter(Boolean)); } catch (e) { alcance.textContent = e.message; } }, 150);
    };
    const destinatarios = (k, nombre) => {
      const caja = h('div', { class: 'campo' });
      const pintar = () => {
        const xs = c.para[k], sueltas = xs.filter((x) => x.t === 'persona'), juntas = sueltas.length > 3, op = PARTES(), poner = () => { cambio(); contar(); pintar(); };
        const s = h('select', { 'aria-label': nombre, onchange: () => { const [i, j] = s.value.split(','), x = op[i][1][j]; if (!xs.some((y) => JSON.stringify(y) === JSON.stringify(x))) xs.push(L.copiar(x)); poner(); } }, h('option', { value: '' }, xs.length ? 'Agregar otro…' : 'Elegir…'), op.map(([t, ys], i) => ys.length > 0 && h('optgroup', { label: t }, ys.map((y, j) => h('option', { value: `${i},${j}` }, nombreParte(y))))));
        const chip = (t, quitar) => h('span', { class: 'para' }, t, ib('Quitar: ' + t, 'cerrar', quitar));
        caja.replaceChildren(h('span', { class: 'rotulo' }, nombre), h('div', { class: 'paras' }, xs.filter((x) => !juntas || x.t !== 'persona').map((x) => chip(nombreParte(x), () => { xs.splice(xs.indexOf(x), 1); poner(); })), juntas && chip(`${sueltas.length} personas elegidas`, () => { c.para[k] = xs.filter((x) => x.t !== 'persona'); poner(); })), ...(personal ? [] : [s]));
      }; pintar(); return caja;
    };
    const d = c.doc, dc = (k) => (v) => { d[k] = v; cambio(); }, g = 'col' + c.id; d.boton = d.boton || { texto: '', destino: '' };
    ver(); contar();
    return [h('div', { class: 'ed-bar' }, bt('Todos los mensajes', 'chevIzq', async () => { if (await guardar()) { V.correo = null; await cargar(); K.dibujar(); } }, 'plano'), h('span', { class: 'ed-est ayuda', role: 'status' }, 'Borrador guardado'), h('div', { class: 'fila envuelve' },
      ib('Borrar el borrador', 'basura', async () => { if (await U.confirmar('¿Borrar este borrador?', 'No se puede deshacer.', 'Borrar')) { pend = null; clearTimeout(tG); if (guardando) await guardando; if (await intentar(() => L.adm.quitar('correos', { id: c.id }))) { V.correo = null; await cargar(); K.dibujar(); } } }),
      bt('Enviarme una prueba', null, async (e) => { const b = e.currentTarget; pend = c; if (!await guardar()) return; b.disabled = true; try { const r = await L.adm.correo('probar', { id: c.id }); c.probado = true; U.aviso('Prueba enviada a ' + r.correo); } catch (x) { U.aviso(x.message, true); } b.disabled = false; }), bt(personal ? 'Enviar' : 'Enviar o programar', 'correo', async () => { pend = c; if (await guardar()) enviar(c); }, 'fuerte'))),
      h('div', { class: 'ed' }, h('div', { class: 'cuerpo' },
        !personal && U.segmentos('¿Qué es?', c.tipo, [['noticias', 'Noticias'], ['avisos', 'Aviso del club']], (v) => { c.tipo = v; cambio(); contar(); nota.textContent = NOTA[v]; }), !personal && nota,
        destinatarios('incluye', 'Para'), !personal && destinatarios('excluye', 'Menos a'), alcance,
        U.texto('Asunto', c.asunto, (v) => { c.asunto = v; cambio(); }, { max: 150, ejemplo: 'Lo primero que se lee' }), U.texto('Frase que acompaña al asunto', c.vista, (v) => { c.vista = v; cambio(); }, { max: 150, ayuda: 'Sale en gris en la bandeja de entrada.' }),
        h('div', { class: 'aparte' }, U.texto('Título', d.titulo, dc('titulo'), { max: 140 }), U.si('Empezar con «Hola, Ana:»', d.saludo, dc('saludo'), 'Usa el nombre de cada persona.'),
          U.largo('Mensaje', d.texto, dc('texto'), { alto: 12, ayuda: 'Deja una línea en blanco entre párrafos. **negrita**, *cursiva*, [texto](https://enlace), «## » para un subtítulo y «- » para una lista. {nombre} pone el nombre.' }),
          h('div', { class: 'fila dos' }, U.texto('Botón (opcional)', d.boton.texto, (v) => { d.boton.texto = v; cambio(); }, { max: 40, ejemplo: 'Ver la encuesta' }), U.destino('¿A dónde lleva?', d.boton.destino, (v) => { d.boton.destino = v; cambio(); }, K.E.doc)),
          U.imagen('Imagen de arriba (opcional)', d.imagen, dc('imagen'), { carpeta: 'correos', maximo: 1160, formato: 'image/jpeg' }), U.texto('Qué muestra la imagen', d.alt, dc('alt'), { max: 160, ayuda: 'Para quien no la ve o la tiene bloqueada.' }),
          U.largo('Firma', d.firma, dc('firma'), { alto: 2 }),
          h('fieldset', { class: 'campo' }, h('legend', {}, 'Color'), h('div', { class: 'tonos' }, Object.entries(L.correo.COLORES).map(([k, [t, col]]) => h('label', { title: t }, h('input', { type: 'radio', name: g, 'aria-label': t, checked: d.color === k, onchange: () => dc('color')(k) }), h('span', { style: 'background:' + col }))))))),
      h('div', { class: 'ed-v' }, h('div', { class: 'ed-as' }, h('span', { class: 'ayuda' }, 'Asunto'), asunto), marco))];
  };
  const NOTA = { noticias: 'Lo reciben quienes quieren noticias de la comunidad.', avisos: 'Solo para quienes tienen matrícula vigente: cambios de salón, fechas o materiales. Les llega aunque no reciban noticias.' };

  /* ---------- Enviar ---------- */
  const enviar = async (c) => {
    let a; try { a = await L.adm.rpc('correo_alcance', { p_para: c.para, p_tipo: c.tipo }); } catch (e) { return U.aviso(e.message, true); }
    const d = c.doc, falta = [!a.llega && 'Este correo no le llega a nadie: revisa los destinatarios.', !c.asunto.trim() && 'Falta el asunto.', !d.texto.trim() && !d.titulo.trim() && 'El mensaje está vacío.', !!(d.boton.texto.trim()) !== !!L.correo.enlace(d.boton.destino, K.E.doc) && 'El botón necesita un texto y un enlace que funcione.'].filter(Boolean);
    if (falta.length) return U.confirmar('Todavía falta algo', falta.join(' '), 'Entendido');
    const personal = c.tipo === 'personal', ojo = [!c.probado && 'No te has enviado una prueba.', !personal && !c.vista.trim() && 'No tiene frase que acompañe al asunto.', d.imagen && !(d.alt || '').trim() && 'La imagen no tiene descripción.', !M.ajustes.responder && 'Quien responda le escribe a hola@leemialma.com. Si nadie revisa ese correo, cámbialo en Ajustes.'].filter(Boolean);
    let modo = 'ya', cuando = '', tandas = false, por = 100; const zona = h('div', { class: 'cuerpo' }), dice = h('p', { class: 'ayuda' });
    const contar = () => { const n = Math.ceil(a.llega / por); dice.textContent = por >= 1 ? n === 1 ? 'Alcanza a salir todo el primer día.' : `Sale en ${n} días seguidos, a la misma hora.` : ''; };
    const pintar = () => { contar(); zona.replaceChildren(...[modo === 'fecha' && U.texto('Fecha y hora de Colombia', cuando, (v) => { cuando = v; }, { tipo: 'datetime-local' }), !personal && a.llega > 1 && U.si('Repartir en varios días', tandas, (v) => { tandas = v; pintar(); }, 'Recomendado para los primeros envíos grandes: el dominio es nuevo y así se cuida de caer en spam.'), tandas && U.texto('Personas por día', String(por), (v) => { por = parseInt(v, 10) || 0; contar(); }, { tipo: 'number' }), tandas && dice].filter(Boolean)); }; pintar();
    formulario('Enviar', [h('p', {}, h('b', {}, `Le llega a ${cuantas(a.llega)}: `), resumen(c.para.incluye) + (c.para.excluye.length ? `, menos ${resumen(c.para.excluye)}` : '') + '.'), ojo.length > 0 && h('ul', { class: 'ojos' }, ojo.map((x) => h('li', {}, x))), U.segmentos('¿Cuándo?', modo, [['ya', 'Ahora'], ['fecha', 'En una fecha']], (v) => { modo = v; pintar(); }), zona], personal ? 'Enviar' : `Enviar a ${cuantas(a.llega)}`, async () => {
      let t = null; if (modo === 'fecha') { t = new Date(cuando + ':00-05:00'); if (!cuando || isNaN(t)) throw new Error('Elige la fecha y la hora.'); if (t < new Date()) throw new Error('Esa hora ya pasó.'); }
      if (tandas && !(por >= 1 && por <= 1000)) throw new Error('Las personas por día van de 1 a 1.000.');
      await L.adm.rpc('correo_programar', { p_id: c.id, p_cuando: t ? t.toISOString() : null, p_por_dia: tandas ? por : null });
      if (!t) empujar(); U.aviso(t ? 'Correo programado.' : 'El correo está saliendo.'); await cargar(); K.dibujar();
    });
  };
  // Pide que salga ya; si algo falla, el reloj lo intenta en el siguiente minuto
  const empujar = () => L.adm.correo('latido', {}).catch((e) => U.aviso(e.message, true)).then(refrescar);
  const refrescar = async () => { try { await cargar(); if (V.pest === 'mensajes' && !(V.correo && uno() && uno().estado === 'borrador') && !document.querySelector('dialog[open]')) K.dibujar(); } catch (e) { /* la próxima */ } };
  // Mientras algo está saliendo, la lista se actualiza sola
  const seguir = () => { clearTimeout(tSigue); if (M && M.correos.some((c) => c.estado === 'enviando' || (c.estado === 'programado' && new Date(c.cuando) <= new Date()))) tSigue = setTimeout(() => (document.querySelector('[data-m]') ? refrescar() : 0), 5000); };

  /* ---------- Un correo que ya salió o está por salir ---------- */
  const hora = (f) => new Date(f).toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const estado = (c) => {
    const t = c.tandas > 1 ? `Día ${c.tanda} de ${c.tandas}. ` : '';
    return { borrador: 'Borrador', enviando: t + 'Saliendo…', enviado: `Enviado a ${cuantas(c.enviados)}`, detenido: `Detenido. Le llegó a ${cuantas(c.enviados)}`, fallo: 'No salió', programado: new Date(c.cuando) <= new Date() ? 'Por salir…' : c.enviados ? `Ya le llegó a ${c.enviados} de ${c.total}. Sigue el ${hora(c.cuando)}` : 'Sale el ' + hora(c.cuando) }[c.estado];
  };
  const detalle = (c) => {
    const marco = h('iframe', { title: 'Así se ve el correo', sandbox: '', class: 'alto' }); L.adm.correoHtml(c.id).then((t) => { marco.srcdoc = L.correo.muestra(t); }).catch((e) => U.aviso(e.message, true));
    const dato = (t, v) => v && h('div', {}, h('dt', {}, t), h('dd', {}, v)), vivo = ['programado', 'enviando', 'fallo'].includes(c.estado);
    const hacer = (f, ok) => async () => { if (await intentar(f, ok)) { await cargar(); K.dibujar(); } };
    return [h('div', { class: 'volver' }, bt('Todos los mensajes', 'chevIzq', () => { V.correo = null; K.dibujar(); }, 'plano')),
      h('header', { class: 'pn-cab' }, h('div', {}, h('h2', { class: 'tit-g' }, c.asunto), h('p', {}, estado(c))), h('div', { class: 'fila envuelve' }, c.estado === 'fallo' && bt('Reintentar', null, async () => { if (await intentar(() => L.adm.rpc('correo_reintentar', { p_id: c.id }))) { empujar(); await cargar(); K.dibujar(); } }, 'chico fuerte'),
        vivo && bt(c.enviados ? 'Detener' : 'Volver a borrador', null, async () => { if (c.enviados && !await U.confirmar('¿Detener este envío?', 'A quienes faltan ya no les llega.', 'Detener')) return; hacer(() => L.adm.rpc('correo_detener', { p_id: c.id }), c.enviados ? 'Envío detenido.' : 'Volvió a borrador: ya no va a salir.')(); }, 'chico'),
        bt('Duplicar', 'duplicar', () => nuevo({ tipo: c.tipo, asunto: c.asunto, vista: c.vista, doc: L.copiar(c.doc), para: L.copiar(c.para) }), 'chico'))),
      c.error && h('p', { class: 'avisos' }, c.error),
      h('div', { class: 'ed' }, h('dl', { class: 'ficha-datos' }, dato('Para', resumen(c.para.incluye)), dato('Menos a', c.para.excluye.length > 0 && resumen(c.para.excluye)), dato('Qué es', { noticias: 'Noticias', avisos: 'Aviso del club', personal: 'Mensaje personal' }[c.tipo]), dato('Le llegó a', c.enviados > 0 && cuantas(c.enviados)), dato('Resend no aceptó', c.errores > 0 && `${cuantas(c.errores)}: revisa si su correo está bien escrito`), dato('Último envío', c.enviado && hora(c.enviado)), dato('Lo envió', c.quien)), h('div', { class: 'ed-v' }, marco))];
  };

  /* ---------- La lista ---------- */
  const ajustes = () => {
    const a = L.copiar(M.ajustes); formulario('Ajustes de los correos', [U.texto('Quién escribe', a.nombre, (v) => { a.nombre = v; }, { max: 60, ayuda: 'El nombre que se ve en la bandeja de entrada. Sale desde hola@leemialma.com.' }), U.texto('Las respuestas llegan a', a.responder, (v) => { a.responder = v.trim(); }, { tipo: 'email', max: 160, ayuda: 'Un correo que alguien revise. Lo ve quien responda.' }), U.largo('Firma de siempre', a.firma, (v) => { a.firma = v; }, { alto: 2 })], 'Guardar', async () => {
      if (!a.nombre.trim()) throw new Error('Escribe quién envía.'); if (a.responder && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(a.responder)) throw new Error('Revisa el correo de las respuestas.');
      await L.adm.correoAjustes(a); await cargar(); U.aviso('Ajustes guardados.'); K.dibujar();
    });
  };
  const uno = () => M && M.correos.find((c) => c.id === V.correo);
  const lista = () => {
    const c = uno(); if (c) return c.estado === 'borrador' ? editor(c) : detalle(c);
    const grupo = (t, xs) => xs.length > 0 && h('section', { class: 'club-g' }, h('h2', {}, t), h('ul', { class: 'renglones' }, xs.map((x) => h('li', {}, h('button', { type: 'button', class: 'gr', onclick: () => { V.correo = x.id; K.dibujar(); } }, h('span', {}, h('b', {}, x.asunto || 'Sin asunto'), h('small', {}, resumen(x.para.incluye))), h('span', { class: 'gr-n est' + (x.estado === 'fallo' ? ' ojo' : '') }, x.estado === 'borrador' ? h('small', {}, 'Editado ' + hora(x.actualizado)) : estado(x), x.estado === 'enviado' && h('small', {}, hora(x.enviado))), ic('chev', 18))))));
    const por = (...e) => M.correos.filter((x) => e.includes(x.estado)), salen = por('programado', 'enviando', 'fallo').sort((a, b) => (a.cuando < b.cuando ? -1 : 1));
    return [h('div', { class: 'fila entre centro' }, h('p', { class: 'ayuda' }, 'Correos para la comunidad, un club o una lista.'), h('div', { class: 'fila' }, bt('Ajustes', null, ajustes, 'chico'), bt('Mensaje nuevo', 'mas', () => nuevo(), 'chico fuerte'))),
      !M.reloj && h('p', { class: 'avisos' }, 'El reloj de Supabase no está encendido: los correos programados no salen solos. Vuelve a correr 11-correos.sql.'),
      grupo('Por salir', salen), grupo('Borradores', por('borrador')), grupo('Enviados', por('enviado', 'detenido')), !M.correos.length && h('p', { class: 'nada' }, 'Todavía no hay mensajes.')];
  };
  const cargar = async () => { M = await L.adm.correos(); seguir(); };
  K.pestana('mensajes', 'Mensajes', () => {
    const caja = h('div', { class: 'cuerpo com', 'data-m': '' }), pintar = () => caja.replaceChildren(...lista().flat(3).filter(Boolean));
    if (M) pintar(); else { caja.append(h('p', { class: 'ayuda' }, 'Cargando los mensajes…')); cargar().then(pintar).catch((e) => caja.replaceChildren(h('p', { class: 'avisos' }, e.message))); }
    return [caja];
  }, () => guardar(), () => { M = null; });
})();
