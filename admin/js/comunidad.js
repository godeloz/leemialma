/* Comunidad: todas las personas, los grupos de cada club con sus matrículas y las listas. */
(function () {
  const L = window.LMA, U = L.ui, S = L.secciones, { h, ic, bt, ib } = U;
  const cabeza = (t, p, ...mas) => h('header', { class: 'pn-cab' }, h('div', {}, h('h1', {}, t), p && h('p', {}, p)), ...mas);
  const vacio = () => ({ relacion: '', q: '', donde: '', tema: '', correo: '', lista: '' });
  // Lo que se está viendo; al volver a entrar a la sección empieza limpio
  const V = { pest: 'personas', f: vacio(), sel: new Set(), grupo: null, lista: null, mes: null, correo: null };
  // Sin tildes ni signos, para buscar. Igual que texto_llano en la base.
  const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let D = null, yo = null, soySuper = false, E, caja, vez = 0;

  /* ---------- Meses, siempre como 2027-01-01 ---------- */
  const mesDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, hoyMes = () => mesDe(new Date());
  const correr = (m, n) => mesDe(new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1));
  const nMes = (m, corto) => new Date(m + 'T12:00:00').toLocaleDateString('es-CO', corto ? { month: 'short', year: 'numeric' } : { month: 'long', year: 'numeric' });
  const fecha = (f, largo) => (f ? new Date(String(f).length === 10 ? f + 'T12:00:00' : f).toLocaleDateString('es-CO', { day: 'numeric', month: largo ? 'long' : 'short', year: 'numeric' }) : '');
  const pesos = (n) => '$' + Number(n).toLocaleString('es-CO');
  const cuantas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;

  /* ---------- Quién es quién ---------- */
  const preparar = (d) => {
    const mes = hoyMes(); d.por = new Map(); d.g = new Map(d.grupos.map((g) => [g.id, g]));
    d.personas.forEach((p) => { p.vig = []; p.ant = []; p.listas = []; d.por.set(p.id, p); });
    d.matriculas.forEach((m) => { const p = d.por.get(m.contacto); if (p) (m.mes >= mes ? p.vig : p.ant).push(m); });
    d.listas.forEach((l) => l.personas.forEach((id) => { const p = d.por.get(id); if (p) p.listas.push(l.id); }));
    return d;
  };
  const RELACION = {
    '': ['Todas', () => true],
    cuenta: ['Con cuenta', (p) => !!p.usuario],
    noticias: ['Solo noticias', (p) => !p.usuario && !p.vig.length && !p.ant.length],
    matriculada: ['Matriculadas', (p) => p.vig.length > 0],
    sin: ['Con cuenta, sin matrícula', (p) => !!p.usuario && !p.vig.length && p.rol !== 'admin'],
    antes: ['Estuvieron antes', (p) => p.ant.length > 0 && !p.vig.length],
    equipo: ['Equipo', (p) => p.rol === 'admin']
  };
  const escribible = (p) => p.estado === 'activo' && p.autorizado;
  const CORREO = { '': ['Todas', () => true], si: ['Se le puede escribir', escribible], baja: ['Se dio de baja', (p) => p.estado === 'baja'], falta: ['Falta su autorización', (p) => p.estado === 'activo' && !p.autorizado] };
  // Un filtro guardado es el mismo objeto: así una lista automática siempre dice lo mismo que la tabla
  const filtrar = (f) => {
    const q = llano(f.q), [tipo, id] = (f.donde || '').split(':');
    return D.personas.filter((p) => RELACION[f.relacion || ''][1](p) && CORREO[f.correo || ''][1](p) && (!f.tema || p.temas.includes(f.tema)) && (!f.lista || p.listas.includes(f.lista))
      && (!tipo || (f.relacion === 'antes' ? p.ant : p.vig).some((m) => (tipo === 'grupo' ? m.grupo === id : (D.g.get(m.grupo) || {}).club === id)))
      && (!q || llano(p.nombre + ' ' + p.correo + ' ' + p.celular).includes(q)));
  };
  const club = (id) => (E.clubes.find((c) => c.id === id) || {}).nombre || id;
  const nGrupo = (id) => { const g = D.g.get(id); return g ? `${club(g.club)} · ${g.nombre}` : 'Grupo borrado'; };
  const enPalabras = (f) => {
    const [tipo, id] = (f.donde || '').split(':');
    return [f.relacion && RELACION[f.relacion][0], tipo && (tipo === 'grupo' ? nGrupo(id) : 'Club: ' + club(id)), f.tema && 'Le gusta: ' + f.tema, f.correo && CORREO[f.correo][0], f.lista && 'Lista: ' + ((D.listas.find((l) => l.id === f.lista) || {}).nombre || 'borrada'), f.q && `Busca «${f.q}»`].filter(Boolean).join(' · ') || 'Todas las personas';
  };
  const deLista = (l) => (l.tipo === 'auto' ? filtrar(l.filtro) : l.personas.map((id) => D.por.get(id)).filter(Boolean));

  /* ---------- Piezas ---------- */
  const dialogo = (nombre, hijos, clase = '') => {
    const d = h('dialog', { class: 'dialogo ' + clase, 'aria-label': nombre }, hijos);
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
  };
  // Formulario en un cuadro: muestra el error adentro y no se cierra si algo falla
  const formulario = (titulo, campos, si, hacer, clase) => {
    const err = h('p', { class: 'avisos', role: 'alert' }), b = h('button', { class: 'bt fuerte' }, si);
    const d = dialogo(titulo, h('form', { class: 'cuerpo', novalidate: true, onsubmit: async (e) => { e.preventDefault(); err.textContent = ''; b.disabled = true; try { await hacer(); d.close(); } catch (x) { err.textContent = x.message; } b.disabled = false; } }, h('h2', {}, titulo), campos, err, h('div', { class: 'fila fin' }, bt('Cancelar', null, () => d.close()), b)), clase);
    return d;
  };
  const intentar = async (fn, ok) => { try { await fn(); if (ok) U.aviso(ok); return true; } catch (e) { U.aviso(e.message, true); return false; } };
  const csv = (nombre, filas) => {
    const cel = (t) => { t = String(t ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const u = URL.createObjectURL(new Blob(['\ufeff' + filas.map((f) => f.map(cel).join(',')).join('\r\n')], { type: 'text/csv' }));
    h('a', { href: u, download: `${L.slug(nombre)}-${new Date().toISOString().slice(0, 10)}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
  const csvPersonas = (nombre, ps) => csv(nombre, [['Nombre', 'Correo', 'Celular', 'Tiene cuenta', 'Grupos', 'Le gusta', 'Se le puede escribir', 'Llegó'], ...ps.map((p) => [p.nombre, p.correo, p.celular, p.usuario ? 'sí' : 'no', p.vig.map((m) => `${nGrupo(m.grupo)} (${nMes(m.mes, true)})`).join('; '), p.temas.join(', '), escribible(p) ? 'sí' : 'no', p.creado.slice(0, 10)])]);
  const etiquetas = (p) => h('span', { class: 'ets' }, p.super ? h('span', { class: 'et' }, 'Superadministrador') : p.rol === 'admin' && h('span', { class: 'et' }, 'Administrador'), p.vig.length ? h('span', { class: 'et va' }, 'Matriculada') : p.ant.length > 0 && h('span', { class: 'et' }, 'Estuvo antes'), p.usuario ? h('span', { class: 'et cta' }, p.activo ? 'Con cuenta' : 'Cuenta desactivada') : !p.vig.length && !p.ant.length ? h('span', { class: 'et' }, 'Solo noticias') : h('span', { class: 'et' }, 'Sin cuenta'));
  const estadoCorreo = (p) => (p.estado === 'baja' ? (p.baja_por === 'equipo' ? 'La dio de baja el equipo' : 'Se dio de baja') : p.autorizado ? 'Sí' : 'Falta su autorización');
  const whatsapp = (p) => { const n = String(p.celular || '').replace(/\D/g, ''); return n.length >= 7 && h('a', { class: 'bt chico', href: 'https://wa.me/' + (n.length === 10 ? '57' + n : n), target: '_blank', rel: 'noopener' }, ic('whatsapp', 16), 'WhatsApp'); };

  // Buscar y marcar personas
  const escoger = (candidatas, marcadas) => {
    const ul = h('ul', { class: 'escoge' }), n = h('p', { class: 'ayuda', role: 'status' }); let q = '';
    const pintar = () => {
      const f = candidatas.filter((p) => !q || llano(p.nombre + ' ' + p.correo).includes(llano(q))), orden = [...f.filter((p) => marcadas.has(p.id)), ...f.filter((p) => !marcadas.has(p.id))];
      ul.replaceChildren(...orden.slice(0, 60).map((p) => h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: marcadas.has(p.id), onchange: (e) => { if (e.target.checked) marcadas.add(p.id); else marcadas.delete(p.id); decir(); } }), h('span', {}, p.nombre || p.correo, h('small', {}, p.correo))))), f.length > 60 ? h('li', { class: 'ayuda' }, `Hay ${f.length - 60} más. Busca por nombre o correo.`) : '', f.length ? '' : h('li', { class: 'ayuda' }, 'Nadie coincide. Si es alguien nuevo, primero agrégalo en Personas.'));
    };
    const decir = () => { n.textContent = marcadas.size ? cuantas(marcadas.size) + ' en total' : 'Marca a quienes quieras incluir.'; };
    pintar(); decir(); return [U.texto('Buscar persona', '', (v) => { q = v; pintar(); }, { tipo: 'search' }), ul, n];
  };

  /* ---------- Matricular ---------- */
  const PAGO = [['pendiente', 'Sin pagar'], ['pagado', 'Pagó'], ['cortesia', 'Cortesía']], MEDIO = [['', '¿Cómo pagó?'], ['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['wompi', 'Wompi'], ['otro', 'Otro']];
  const activos = () => D.grupos.filter((g) => g.activo);
  const matricular = (o) => {
    if (!activos().length) return U.aviso('Primero crea un grupo en «Clubes y grupos».', true);
    let grupo = o.grupo || activos()[0].id, mes = o.mes || hoyMes(), pago = 'pendiente'; const ids = new Set(o.ids || []), elegir = !!o.elegir;
    formulario(o.titulo || (elegir ? 'Matricular personas' : `Matricular a ${ids.size === 1 ? D.por.get([...ids][0]).nombre : cuantas(ids.size)}`), [
      o.grupo ? h('p', {}, `${nGrupo(grupo)}, ${nMes(mes)}.`) : U.lista('Grupo', grupo, activos().map((g) => [g.id, nGrupo(g.id)]), (v) => { grupo = v; }),
      !o.grupo && U.lista('Mes', mes, [-1, 0, 1, 2, 3].map((n) => correr(hoyMes(), n)).map((m) => [m, nMes(m)]), (v) => { mes = v; }),
      elegir && escoger(o.elegir, ids),
      U.segmentos('Pago', pago, PAGO, (v) => { pago = v; }), o.nota && h('p', { class: 'ayuda' }, o.nota)
    ], 'Matricular', async () => {
      if (!ids.size) throw new Error('Marca por lo menos a una persona.');
      const n = await L.adm.rpc('matricular', { p_grupo: grupo, p_mes: mes, p_contactos: [...ids], p_pago: pago }), ya = ids.size - n;
      U.aviso(`${n === 1 ? 'Quedó matriculada 1 persona' : `Quedaron matriculadas ${n} personas`}.${ya ? ` ${ya === 1 ? '1 ya estaba' : ya + ' ya estaban'}.` : ''}`); V.sel.clear(); await cargar(); if (o.despues) o.despues();
    }, elegir ? 'medio-d' : '');
  };

  /* ---------- Listas ---------- */
  const nuevaLista = async (nombre, filtro) => {
    nombre = nombre.trim(); if (!nombre) throw new Error('Escribe el nombre de la lista.');
    const l = { id: L.id('lista'), nombre: nombre.slice(0, 80), tipo: filtro ? 'auto' : 'fija', filtro: filtro || {} }; await L.adm.poner('listas', l); return l;
  };
  // Agregar a una lista que existe, a una nueva, o repartir en tandas
  const aLista = (ps, modo, base) => {
    const fijas = D.listas.filter((l) => l.tipo === 'fija'); let m = modo || (fijas.length ? 'existe' : 'nueva'), lista = fijas[0] && fijas[0].id, nombre = base || '', tam = 100;
    const pueden = ps.filter(escribible), zona = h('div', { class: 'cuerpo' });
    const pintar = () => zona.replaceChildren(...[
      m === 'existe' && U.lista('Lista', lista, fijas.map((l) => [l.id, `${l.nombre} (${l.personas.length})`]), (v) => { lista = v; }),
      m !== 'existe' && U.texto('Nombre', nombre, (v) => { nombre = v; partes(); }, { max: 60 }),
      m === 'tandas' && U.texto('Personas por lista', String(tam), (v) => { tam = Math.max(1, Math.min(1000, parseInt(v, 10) || 0)); partes(); }, { tipo: 'number' }), m === 'tandas' && dice].filter(Boolean));
    const dice = h('p', { class: 'ayuda' }), partes = () => { const n = Math.ceil(pueden.length / tam), c = ps.length - pueden.length; dice.textContent = !pueden.length ? 'A ninguna de estas personas se le puede escribir todavía.' : `Se ${n === 1 ? 'crea 1 lista' : `crean ${n} listas`} con ${cuantas(pueden.length)}.${c ? ` ${c === 1 ? 'Queda por fuera 1' : `Quedan por fuera ${c}`}: no se le${c === 1 ? '' : 's'} puede escribir.` : ''}`; };
    partes(); pintar();
    formulario(`Guardar ${cuantas(ps.length)}`, [U.segmentos('¿Dónde?', m, [...(fijas.length ? [['existe', 'Una lista que ya existe']] : []), ['nueva', 'Una lista nueva'], ['tandas', 'Repartir en tandas']], (v) => { m = v; pintar(); }), zona], 'Guardar', async () => {
      const poner = (id, xs) => L.adm.rpc('lista_agregar', { p_lista: id, p_contactos: xs.map((p) => p.id) });
      if (m === 'existe') { const n = await poner(lista, ps); U.aviso(n === ps.length ? 'Agregadas a la lista.' : `Se agregaron ${n}. Las demás ya estaban.`); }
      else if (m === 'nueva') { await poner((await nuevaLista(nombre)).id, ps); U.aviso('Lista creada.'); }
      else {
        if (!pueden.length) throw new Error('A ninguna de estas personas se le puede escribir todavía.');
        if (!nombre.trim()) throw new Error('Escribe el nombre.');
        const n = Math.ceil(pueden.length / tam); for (let i = 0; i < n; i++) await poner((await nuevaLista(`${nombre.trim()} · ${i + 1} de ${n}`)).id, pueden.slice(i * tam, (i + 1) * tam)); U.aviso(n === 1 ? 'Lista creada.' : `${n} listas creadas.`);
      }
      V.sel.clear(); await cargar();
    });
  };

  /* ---------- Cuentas ---------- */
  const entregar = (p, r) => {
    const dir = new URL('../#/ingresar', location.href).href, primero = p.nombre.split(' ')[0];
    const msj = r.existia ? `Hola, ${primero}. Ya tienes acceso al sitio de Lee mi alma. Entra en ${dir} con tu correo ${p.correo} y la contraseña que ya usas.` : `Hola, ${primero}. Ya tienes cuenta en Lee mi alma.\n\nEntra en ${dir}\nCorreo: ${p.correo}\nClave temporal: ${r.clave}\n\nAl entrar, creas tu propia contraseña.`;
    const cel = String(p.celular || '').replace(/\D/g, ''), num = cel.length === 10 ? '57' + cel : cel;
    const d = dialogo('Entregar la cuenta', [h('h2', {}, r.existia ? 'Ya tenía cuenta' : 'Cuenta lista'), h('p', {}, r.existia ? 'Le dimos acceso al sitio. Conserva su contraseña.' : 'Mándale este mensaje. La clave no se vuelve a mostrar; si se pierde, das otra.'), h('pre', { class: 'mensaje' }, msj),
      h('div', { class: 'fila fin' }, bt('Copiar', 'duplicar', async () => { try { await navigator.clipboard.writeText(msj); U.aviso('Mensaje copiado.'); } catch (e) { U.aviso('No se pudo copiar. Selecciónalo a mano.', true); } }), h('a', { class: 'bt', href: `https://wa.me/${num}?text=${encodeURIComponent(msj)}`, target: '_blank', rel: 'noopener' }, ic('whatsapp', 18), 'WhatsApp'), bt('Listo', null, () => d.close(), 'fuerte'))]);
  };
  const agregar = (inicial) => {
    const p = Object.assign({ nombre: '', correo: '', celular: '', rol: 'miembro' }, inicial); let modo = 'cuenta', autorizo = false; const zona = h('div', { class: 'cuerpo' });
    const pintar = () => zona.replaceChildren(...[
      h('p', { class: 'ayuda' }, modo === 'cuenta' ? 'Recibe una clave temporal y pone la suya al entrar. Una cuenta no la matricula en un grupo.' : 'Queda en la comunidad sin poder iniciar sesión. Más adelante puede crear su cuenta con el mismo correo.'),
      modo === 'cuenta' && soySuper && U.segmentos('Permiso', p.rol, [['miembro', 'Lector o lectora'], ['admin', 'Administrador']], (v) => { p.rol = v; }),
      modo === 'lista' && U.si('Me autorizó a guardar sus datos y a escribirle', autorizo, (v) => { autorizo = v; }, 'Márcalo solo si te lo dijo. Sin esto, no le llegan los correos de la comunidad.')].filter(Boolean));
    pintar();
    formulario(inicial ? 'Crear su cuenta' : 'Agregar una persona', [!inicial && U.segmentos('¿Cómo?', modo, [['cuenta', 'Con cuenta'], ['lista', 'Sin cuenta']], (v) => { modo = v; pintar(); }), U.texto('Nombre', p.nombre, (v) => { p.nombre = v; }, { max: 80 }), U.texto('Correo', p.correo, (v) => { p.correo = v; }, { tipo: 'email', max: 160 }), U.texto('Celular (opcional)', p.celular, (v) => { p.celular = v; }, { tipo: 'tel', max: 24 }), zona], inicial ? 'Crear cuenta' : 'Agregar', async () => {
      p.correo = p.correo.trim().toLowerCase();
      if (modo === 'cuenta') { const r = await L.adm.cuenta('crear', p); setTimeout(() => entregar(p, r)); } else { await L.adm.rpc('agregar_persona', { p_nombre: p.nombre, p_correo: p.correo, p_celular: p.celular, p_autorizo: autorizo }); U.aviso('Ya está en la comunidad.'); }
      await cargar();
    });
  };
  const borrarCuenta = (p, despues) => {
    let contacto = false;
    formulario('¿Borrar esta cuenta?', [h('p', {}, `${p.nombre || p.correo}${p.rol === 'admin' ? ', que es administrador,' : ''} pierde su cuenta y sus datos. No se puede deshacer. Si evaluó propuestas en la sala de revisión, también se borran sus respuestas.`), h('p', {}, 'Si solo quieres que no entre, desactívala.'),
      p.vig.length + p.ant.length ? h('p', { class: 'ayuda' }, 'Su nombre, su correo y sus matrículas se conservan en Comunidad.') : U.si('Quitar también su correo de la lista de noticias', false, (v) => { contacto = v; })], 'Borrar para siempre', async () => { try { await L.adm.cuenta('borrar', { id: p.usuario, contacto }); U.aviso('Cuenta borrada.'); } finally { await cargar(); } despues(); });
  };

  /* ---------- La ficha de una persona ---------- */
  const ficha = (id) => {
    const cont = h('div', { class: 'cuerpo' }), d = dialogo('Ficha de la persona', cont, 'medio-d'); let tN, pend = null;
    const guardarNota = async () => { clearTimeout(tN); const x = pend; pend = null; if (x) await intentar(() => L.adm.contacto(id, x)); };
    d.addEventListener('close', guardarNota);
    const pintar = () => {
      const p = D.por.get(id); if (!p) { d.close(); return; }
      const mia = yo && p.usuario === yo, puedo = p.usuario && !mia && !p.super && (soySuper || p.rol !== 'admin');
      const hacer = async (fn, ok) => { await guardarNota(); if (await intentar(fn, ok)) { await cargar(); pintar(); } };
      const cuenta = (accion, datos, ok) => hacer(() => L.adm.cuenta(accion, Object.assign({ id: p.usuario }, datos)), ok);
      const dato = (t, v) => h('div', {}, h('dt', {}, t), h('dd', {}, v || 'Sin dato'));
      const escribir = (k, v) => { p[k] = v; pend = Object.assign(pend || {}, { [k]: v }); clearTimeout(tN); tN = setTimeout(guardarNota, 700); };
      const permiso = () => { const s = h('select', { 'aria-label': 'Permiso', onchange: async () => { const v = s.value; s.value = p.rol; if (await U.confirmar(v === 'admin' ? '¿Hacer administrador?' : '¿Quitar el permiso de administrador?', v === 'admin' ? `${p.nombre} podrá cambiar todo el sitio, ver los datos de la comunidad y crear cuentas.` : `${p.nombre} ya no podrá entrar al administrador.`, v === 'admin' ? 'Hacer administrador' : 'Quitar permiso')) cuenta('rol', { rol: v }, 'Permiso cambiado.'); } }, [['miembro', 'Lector o lectora'], ...(p.rol === 'coordinador' ? [['coordinador', 'Coordinador']] : []), ['admin', 'Administrador']].map(([v, t]) => h('option', { value: v }, t))); s.value = p.rol; return s; };
      const fijas = D.listas.filter((l) => l.tipo === 'fija'), mats = [...p.vig, ...p.ant].sort((a, b) => (a.mes < b.mes ? 1 : -1));
      cont.replaceChildren(...[
        h('header', { class: 'fi-cab' }, h('div', {}, h('h2', {}, p.nombre || p.correo), etiquetas(p)), ib('Cerrar', 'cerrar', () => d.close())),
        p.usuario ? h('dl', { class: 'ficha-datos dos-c' }, dato('Correo', p.correo), dato('Celular', p.celular), dato('Dirección', p.direccion), dato('Fecha de nacimiento', fecha(p.nacimiento, true)), dato('Llegó', fecha(p.creado, true)), dato('Última entrada', p.ultima ? fecha(p.ultima, true) : 'No ha entrado'))
          : [h('dl', { class: 'ficha-datos dos-c' }, dato('Correo', p.correo), dato('Llegó', fecha(p.creado, true))), h('div', { class: 'fila dos' }, U.texto('Nombre', p.nombre, (v) => { if (v.trim().length > 1) escribir('nombre', v.trim()); }, { max: 80 }), U.texto('Celular', p.celular, (v) => escribir('celular', v), { tipo: 'tel', max: 24 }))],
        h('div', { class: 'fila envuelve' }, bt('Escribirle un correo', 'correo', async () => { await guardarNota(); d.close(); K.escribir([{ t: 'persona', id: p.id }]); }, 'chico'), whatsapp(p)),
        h('section', { class: 'aparte' }, h('div', { class: 'fila entre' }, h('h3', {}, 'Matrículas'), bt('Matricular', 'mas', () => matricular({ ids: [p.id], despues: pintar }), 'chico')),
          mats.length ? h('ul', { class: 'renglones' }, mats.map((m) => h('li', {}, h('span', {}, nGrupo(m.grupo), h('small', {}, `${nMes(m.mes)} · ${PAGO.find(([v]) => v === m.pago)[1]}`)), ib(`Quitar la matrícula de ${nMes(m.mes)}`, 'basura', async () => { if (await U.confirmar('¿Quitar esta matrícula?', `${p.nombre} sale de ${nGrupo(m.grupo)} en ${nMes(m.mes)}.`, 'Quitar')) hacer(() => L.adm.quitar('matriculas', { id: m.id })); })))) : h('p', { class: 'ayuda' }, 'No ha estado en ningún grupo.')),
        autorizacion(p, mia, hacer, pintar),
        h('section', { class: 'aparte' }, h('h3', {}, 'Correos'), h('p', {}, p.estado === 'baja' ? (p.baja_por === 'equipo' ? 'El equipo la dio de baja. No recibe noticias.' : 'Pidió no recibir noticias. Solo ella puede volver a activarlas, desde el sitio.') : p.autorizado ? 'Recibe las noticias de la comunidad.' : 'No le llegan correos de la comunidad hasta que autorice el uso de sus datos.'),
          recibidos(p), p.temas.length > 0 && h('p', { class: 'ayuda' }, 'Le gusta: ' + p.temas.join(', ')),
          p.estado === 'activo' ? h('div', {}, bt('Dar de baja', null, () => hacer(() => L.adm.contacto(p.id, { estado: 'baja' })), 'chico')) : p.baja_por === 'equipo' && h('div', {}, bt('Reactivar', null, () => hacer(() => L.adm.contacto(p.id, { estado: 'activo' })), 'chico')),
          fijas.length > 0 && h('fieldset', { class: 'campo' }, h('legend', {}, 'Está en estas listas'), h('div', { class: 'seg' }, fijas.map((l) => h('label', {}, h('input', { type: 'checkbox', checked: p.listas.includes(l.id), onchange: (e) => { const si = e.target.checked; hacer(() => (si ? L.adm.rpc('lista_agregar', { p_lista: l.id, p_contactos: [p.id] }) : L.adm.quitar('lista_personas', { lista: l.id, contacto: p.id }))); } }), h('span', {}, l.nombre)))))),
        h('section', { class: 'aparte' }, h('h3', {}, 'Cuenta'),
          !p.usuario ? h('div', { class: 'fila entre centro' }, h('p', {}, 'No tiene cuenta en el sitio.'), bt('Crear su cuenta', null, async () => { await guardarNota(); d.close(); agregar({ nombre: p.nombre, correo: p.correo, celular: p.celular }); }, 'chico'))
            : mia ? h('p', {}, 'Eres tú. Tus datos y tu contraseña se cambian en el sitio, en Mi cuenta.') : !puedo ? h('p', {}, 'Solo el superadministrador puede cambiar esta cuenta.')
              : [!p.activo && h('p', {}, 'Está desactivada: no puede entrar.'), p.pendiente && h('p', { class: 'ayuda' }, 'Falta que cree su contraseña.'), soySuper && h('div', { class: 'campo' }, h('span', { class: 'rotulo' }, 'Permiso'), permiso()),
                h('div', { class: 'fila envuelve' }, bt('Nueva clave', null, async () => { if (await U.confirmar('¿Dar una clave temporal?', `La contraseña actual de ${p.nombre} deja de servir.`, 'Dar clave')) hacer(async () => entregar(p, await L.adm.cuenta('clave', { id: p.usuario }))); }, 'chico'),
                  bt(p.activo ? 'Desactivar' : 'Activar', null, async () => { if (!p.activo || await U.confirmar('¿Desactivar esta cuenta?', `${p.nombre} no podrá entrar. No se borra nada y la puedes volver a activar.`, 'Desactivar')) cuenta('estado', { activo: !p.activo }); }, 'chico'),
                  soySuper && bt('Borrar cuenta', null, () => borrarCuenta(p, pintar), 'chico'))]),
        h('section', { class: 'aparte' }, U.largo('Notas del equipo', p.notas, (v) => escribir('notas', v.slice(0, 2000)), { alto: 3, ayuda: 'Solo las ven los administradores.' }),
          !p.usuario && h('div', {}, bt('Borrar a esta persona', 'basura', async () => { if (await U.confirmar('¿Borrar sus datos?', `${p.nombre} (${p.correo}) sale de la comunidad para siempre.`, 'Borrar')) { pend = null; clearTimeout(tN); hacer(() => L.adm.quitar('contactos', { id: p.id }), 'Datos borrados.'); } }, 'chico')))
      ].flat().filter(Boolean));
    };
    pintar();
  };
  /* Si autorizó el uso de sus datos, cuándo y cómo. El superadministrador puede
     registrar una autorización que ya recibió; la que dio la persona no se toca. */
  const autorizacion = (p, mia, hacer, pintar) => {
    const registrar = (si, como) => L.adm.rpc('autorizacion_registrar', { p_contacto: p.id, p_si: si, p_como: como || '' }), deEquipo = p.autorizo_equipo || (mia && p.autorizado), cuando = p.autorizado_el ? ' el ' + fecha(p.autorizado_el, true) : '';
    const dice = !p.autorizado ? `No ha autorizado el uso de sus datos.${p.usuario ? ' El sitio se lo pide al entrar en Ingresar.' : ''}` : p.autorizo_equipo ? `La registró ${(p.autorizo_nota.match(/equipo \((.+)\)\. Cómo la dio/) || [])[1] || 'el equipo'}${cuando}.` : p.autorizo_nota ? `La diste desde el administrador${cuando}.` : `La dio en el sitio${cuando}.`;
    const como = p.autorizo_equipo && (p.autorizo_nota.split('Cómo la dio: ')[1] || '');
    const marcar = async (si, e) => {
      e.target.checked = !si; // cambia solo cuando queda guardado
      if (mia && si) return hacer(() => registrar(true), 'Autorización guardada.');
      if (!si) { if (await U.confirmar('¿Quitar esta autorización?', `${mia ? 'Dejas' : p.nombre + ' deja'} de recibir los correos de la comunidad.`, 'Quitar')) hacer(() => registrar(false), 'Autorización retirada.'); return; }
      let medio = 'Por WhatsApp', nota = '';
      formulario('Registrar su autorización', [h('p', {}, `Confirma que ${p.nombre} te autorizó a guardar sus datos y a escribirle sobre los clubes, los libros y los encuentros.`), U.segmentos('¿Cómo te lo dijo?', medio, ['Por WhatsApp', 'Por correo', 'En persona', 'Por escrito'].map((t) => [t, t]), (v) => { medio = v; }), U.texto('Algún detalle (opcional)', '', (v) => { nota = v; }, { max: 120, ejemplo: 'Por ejemplo: en el encuentro del martes' }), h('p', { class: 'ayuda' }, 'Queda guardado que la registraste tú, con la fecha de hoy.')], 'Registrar', async () => {
        await registrar(true, medio + (nota.trim() ? '. ' + nota.trim() : '')); U.aviso('Autorización registrada.'); await cargar(); pintar();
      });
    };
    return h('section', { class: 'aparte' }, h('h3', {}, 'Autorización de datos'), soySuper && (!p.autorizado || deEquipo) ? U.si(p.autorizado ? 'Autorizó' : mia ? 'Autorizo el uso de mis datos' : 'Me autorizó a usar sus datos', p.autorizado, marcar, dice) : h('p', { class: p.autorizado ? '' : 'ojo' }, p.autorizado && ic('check', 18), dice), como && h('p', { class: 'ayuda' }, como));
  };
  // Se pide aparte, para que la ficha abra de una
  const recibidos = (p) => {
    const c = h('div', {}); L.adm.rpc('correos_de', { p_contacto: p.id }).then((r) => c.replaceChildren(...[r.avisos === false && h('p', { class: 'ayuda' }, 'Tampoco quiere los avisos de su club.'), r.correos.length > 0 && h('details', {}, h('summary', {}, `Ha recibido ${r.correos.length === 1 ? '1 correo' : r.correos.length + ' correos'}`), h('ul', { class: 'renglones' }, r.correos.slice(0, 30).map((x) => h('li', {}, h('span', {}, x.asunto, h('small', {}, fecha(x.momento)))))))].filter(Boolean))).catch(() => {}); return c;
  };
  const persona = (p) => h('button', { type: 'button', class: 'nom', onclick: () => ficha(p.id) }, p.nombre || p.correo);

  /* ---------- Pestaña: Personas ---------- */
  const personas = () => {
    const f = V.f, tabla = h('div', { class: 'tabla-c' }), barra = h('div', { class: 'sel-b' }), temas = {};
    D.personas.forEach((p) => p.temas.forEach((t) => { temas[t] = (temas[t] || 0) + 1; }));
    const orden = Object.entries(temas).sort((a, b) => b[1] - a[1]), fijas = D.listas.filter((l) => l.tipo === 'fija');
    const cambia = (k, v) => { f[k] = v; V.sel.clear(); pintar(); };
    const chips = h('div', { class: 'cifras-c', role: 'group', 'aria-label': 'Quiénes' }, Object.entries(RELACION).map(([k, [t, es]]) => h('button', { type: 'button', 'data-r': k, onclick: () => cambia('relacion', k) }, h('b', {}, String(D.personas.filter(es).length)), t)));
    const pintar = () => {
      const ps = filtrar(f), todas = ps.length > 0 && ps.every((p) => V.sel.has(p.id)), hay = ['q', 'donde', 'tema', 'correo', 'lista', 'relacion'].some((k) => f[k]);
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === f.relacion)));
      const elegidas = () => D.personas.filter((p) => V.sel.has(p.id)), n = V.sel.size; barra.classList.toggle('on', n > 0);
      barra.replaceChildren(...(n ? [h('b', {}, n === 1 ? '1 seleccionada' : `${n} seleccionadas`), bt('Agregar a una lista', null, () => aLista(elegidas()), 'chico'), bt('Escribirles', null, () => K.escribir([...V.sel].map((id) => ({ t: 'persona', id }))), 'chico'), bt('Matricular', null, () => matricular({ ids: [...V.sel] }), 'chico'), bt('Descargar CSV', null, () => csvPersonas('comunidad', elegidas()), 'chico'), bt('Quitar selección', null, () => { V.sel.clear(); pintar(); }, 'chico plano')]
        : [h('span', {}, cuantas(ps.length)), hay && bt('Quitar filtros', null, () => { V.f = vacio(); V.sel.clear(); dibujar(); }, 'chico plano'), h('span', { class: 'crece' }), hay && bt('Guardar como lista automática', null, () => { let nombre = ''; formulario('Lista automática', [h('p', {}, enPalabras(f) + '.'), h('p', { class: 'ayuda' }, 'Se actualiza sola: entra quien empiece a cumplir el filtro y sale quien deje de cumplirlo.'), U.texto('Nombre', '', (v) => { nombre = v; }, { max: 80 })], 'Guardar', async () => { await nuevaLista(nombre, Object.assign({}, f)); U.aviso('Lista guardada.'); await cargar(); }); }, 'chico'), bt('Descargar CSV', 'descarga', () => csvPersonas('comunidad', ps), 'chico')]).filter(Boolean));
      const marcar = (p) => h('input', { type: 'checkbox', 'aria-label': 'Seleccionar a ' + (p.nombre || p.correo), checked: V.sel.has(p.id), onchange: (e) => { if (e.target.checked) V.sel.add(p.id); else V.sel.delete(p.id); pintar(); const x = tabla.querySelector(`[data-p="${p.id}"] input`); if (x) x.focus(); } });
      tabla.replaceChildren(ps.length ? h('table', { class: 't-per' }, h('thead', {}, h('tr', {}, h('th', { class: 'ck' }, h('input', { type: 'checkbox', 'aria-label': `Seleccionar las ${ps.length}`, checked: todas, onchange: (e) => { ps.forEach((p) => (e.target.checked ? V.sel.add(p.id) : V.sel.delete(p.id))); pintar(); } })), ['Nombre', 'Quién es', 'Grupos', 'Se le puede escribir', 'Llegó'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, ps.slice(0, 300).map((p) => h('tr', { 'data-p': p.id }, h('td', { class: 'ck' }, marcar(p)), h('td', {}, persona(p), h('small', {}, p.correo)), h('td', {}, etiquetas(p)), h('td', {}, p.vig.length ? p.vig.map((m) => h('span', { class: 'renglon' }, `${nGrupo(m.grupo)}, ${nMes(m.mes, true)}`)) : '—'), h('td', { class: escribible(p) ? '' : 'ojo' }, estadoCorreo(p)), h('td', {}, fecha(p.creado))))))
        : h('p', { class: 'nada' }, D.personas.length ? 'Nadie coincide con esos filtros.' : 'Todavía no hay nadie. Cuando alguien se registre o pida noticias, aparece aquí.'), ps.length > 300 ? h('p', { class: 'ayuda' }, `Se ven 300 de ${ps.length}. Al seleccionar todas o descargar, se incluyen todas.`) : '');
    };
    pintar();
    return [chips, h('div', { class: 'fila filtros' }, h('div', { class: 'crece bus' }, U.texto('Buscar', f.q, (v) => cambia('q', v), { tipo: 'search', ejemplo: 'Nombre, correo o celular' })),
      D.grupos.length > 0 && U.lista('Club o grupo', f.donde, [['', 'Todos'], ...E.clubes.flatMap((c) => { const gs = D.grupos.filter((g) => g.club === c.id); return gs.length ? [['club:' + c.id, c.nombre], ...gs.map((g) => ['grupo:' + g.id, '– ' + g.nombre])] : []; })], (v) => cambia('donde', v)),
      U.lista('Le gusta', f.tema, [['', 'Todo'], ...orden.map(([t, n]) => [t, `${t} (${n})`])], (v) => cambia('tema', v)), U.lista('Correos', f.correo, Object.entries(CORREO).map(([k, [t]]) => [k, t]), (v) => cambia('correo', v)),
      fijas.length > 0 && U.lista('Lista', f.lista, [['', 'Todas'], ...fijas.map((l) => [l.id, l.nombre])], (v) => cambia('lista', v))), barra, tabla,
      orden.length > 0 && h('details', { class: 'aparte gustos' }, h('summary', {}, 'Lo que más les gusta leer'), h('div', { class: 'barras' }, orden.slice(0, 10).map(([t, n]) => h('div', { class: 'barra' }, h('span', {}, t), h('i', { style: `width:${(n / orden[0][1]) * 100}%` }), h('em', {}, String(n))))))];
  };

  /* ---------- Pestaña: Clubes y grupos ---------- */
  const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const cuando = (g) => [[g.dia, g.hora].filter(Boolean).join(', '), g.modalidad, g.lugar].filter(Boolean).join(' · ');
  const editarGrupo = (g, clubId) => {
    const x = g ? L.copiar(g) : { id: L.id('grupo'), club: clubId, nombre: '', dia: '', hora: '', modalidad: 'Presencial', lugar: '', cupo: null, activo: true, orden: D.grupos.length };
    formulario(g ? 'Editar el grupo' : 'Grupo nuevo', [U.texto('Nombre', x.nombre, (v) => { x.nombre = v; }, { max: 80, ejemplo: 'Por ejemplo: Martes en la noche' }), U.lista('Club', x.club, E.clubes.map((c) => [c.id, c.nombre]), (v) => { x.club = v; }),
      h('div', { class: 'fila dos' }, U.lista('Día', x.dia, DIAS.map((t) => [t, t || 'Por definir']), (v) => { x.dia = v; }), U.texto('Hora', x.hora, (v) => { x.hora = v; }, { max: 40, ejemplo: '6:30 p. m.' })),
      U.segmentos('Modalidad', x.modalidad, ['Presencial', 'Virtual', 'Mixta'].map((t) => [t, t]), (v) => { x.modalidad = v; }), U.texto('Lugar o enlace', x.lugar, (v) => { x.lugar = v; }, { max: 200 }),
      U.texto('Cupo', x.cupo == null ? '' : String(x.cupo), (v) => { x.cupo = v.trim() ? parseInt(v, 10) || 0 : null; }, { tipo: 'number', ayuda: 'Vacío si no hay límite. El equipo puede pasarse; solo avisa.' }), g && U.si('Grupo activo', x.activo, (v) => { x.activo = v; }, 'Apagado, conserva su historia y no recibe matrículas nuevas.')], 'Guardar', async () => {
      x.nombre = x.nombre.trim(); if (!x.nombre) throw new Error('Escribe el nombre del grupo.'); if (x.cupo != null && (x.cupo < 1 || x.cupo > 1000)) throw new Error('El cupo va de 1 a 1.000.');
      await L.adm.poner('grupos', x); if (!g) V.grupo = x.id; await cargar();
    });
  };
  const navMes = () => h('div', { class: 'mes' }, ib('Mes anterior', 'chevIzq', () => { V.mes = correr(V.mes, -1); dibujar(); }), h('b', { 'aria-live': 'polite' }, nMes(V.mes)), ib('Mes siguiente', 'chev', () => { V.mes = correr(V.mes, 1); dibujar(); }), V.mes !== hoyMes() && bt('Este mes', null, () => { V.mes = hoyMes(); dibujar(); }, 'chico'));
  const delMes = (g) => D.matriculas.filter((m) => m.grupo === g.id && m.mes === V.mes);
  const debe = (ms) => ms.filter((m) => m.pago === 'pendiente').length;
  const grupos = () => {
    const g = V.grupo && D.g.get(V.grupo); if (g) return unGrupo(g);
    return [h('div', { class: 'fila entre centro' }, navMes(), h('span', { class: 'ayuda' }, `${cuantas(new Set(D.matriculas.filter((m) => m.mes === V.mes).map((m) => m.contacto)).size)} en los clubes`)),
      E.clubes.map((c) => {
        const gs = D.grupos.filter((x) => x.club === c.id && (x.activo || delMes(x).length)), off = D.grupos.filter((x) => x.club === c.id && !gs.includes(x)), n = new Set(gs.flatMap((x) => delMes(x).map((m) => m.contacto))).size;
        return h('section', { class: 'club-g' }, h('div', { class: 'fila entre centro' }, h('div', {}, h('h2', {}, c.nombre), h('p', { class: 'ayuda' }, cuantas(n))), bt('Grupo nuevo', 'mas', () => editarGrupo(null, c.id), 'chico')),
          gs.length ? h('ul', { class: 'renglones' }, gs.map((x) => { const ms = delMes(x), d = debe(ms); return h('li', {}, h('button', { type: 'button', class: 'gr', onclick: () => { V.grupo = x.id; dibujar(); } }, h('span', {}, h('b', {}, x.nombre), h('small', {}, cuando(x) || 'Sin horario')), h('span', { class: 'gr-n' + (x.cupo && ms.length > x.cupo ? ' ojo' : '') }, x.cupo ? `${ms.length} de ${x.cupo}` : cuantas(ms.length), d > 0 && h('small', {}, `${d} sin pagar`)), ic('chev', 18))); })) : h('p', { class: 'ayuda' }, 'Todavía no tiene grupos.'),
          off.length > 0 && h('details', {}, h('summary', {}, `Grupos apagados (${off.length})`), h('ul', { class: 'renglones' }, off.map((x) => h('li', {}, h('button', { type: 'button', class: 'gr', onclick: () => { V.grupo = x.id; dibujar(); } }, h('span', {}, h('b', {}, x.nombre), h('small', {}, cuando(x))), ic('chev', 18)))))));
      })];
  };
  const unGrupo = (g) => {
    const ms = delMes(g).map((m) => [m, D.por.get(m.contacto)]).filter(([, p]) => p).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es')), sig = correr(V.mes, 1), estan = new Set(ms.map(([, p]) => p.id)), total = ms.reduce((s, [m]) => s + (m.pago === 'pagado' ? m.valor || 0 : 0), 0), d = debe(ms.map(([m]) => m));
    const cambiar = async (m, x) => { const antes = Object.assign({}, m); Object.assign(m, x); if (!await intentar(() => L.adm.matricula(m.id, x))) Object.assign(m, antes); dibujar(); };
    const sel = (nombre, v, op, fn) => { const s = h('select', { 'aria-label': nombre, onchange: () => fn(s.value) }, op.map(([k, t]) => h('option', { value: k }, t))); s.value = v; return s; };
    return [h('div', { class: 'volver' }, bt('Todos los grupos', 'chevIzq', () => { V.grupo = null; dibujar(); }, 'plano')),
      h('header', { class: 'pn-cab' }, h('div', {}, h('h2', { class: 'tit-g' }, `${club(g.club)} · ${g.nombre}`), h('p', {}, cuando(g) || 'Sin horario', !g.activo && ' · Apagado')), h('div', { class: 'fila' }, bt('Editar', null, () => editarGrupo(g), 'chico'), !D.matriculas.some((m) => m.grupo === g.id) && ib('Borrar el grupo', 'basura', async () => { if (await U.confirmar('¿Borrar este grupo?', 'No tiene matrículas. No se puede deshacer.', 'Borrar') && await intentar(() => L.adm.quitar('grupos', { id: g.id }))) { V.grupo = null; await cargar(); } }))),
      h('div', { class: 'fila entre centro envuelve' }, navMes(), h('div', { class: 'fila envuelve' }, ms.length > 0 && bt('Descargar CSV', 'descarga', () => csv(`${g.nombre}-${V.mes.slice(0, 7)}`, [['Nombre', 'Correo', 'Celular', 'Pago', 'Medio', 'Valor'], ...ms.map(([m, p]) => [p.nombre, p.correo, p.celular, PAGO.find(([v]) => v === m.pago)[1], m.medio, m.valor])]), 'chico'),
        ms.length > 0 && bt('Escribirles', 'correo', () => K.escribir([{ t: 'filtro', f: { donde: 'grupo:' + g.id } }], 'avisos'), 'chico'), ms.length > 0 && g.activo && bt(`Renovar para ${nMes(sig).split(' ')[0]}`, null, () => { const ya = new Set(D.matriculas.filter((m) => m.grupo === g.id && m.mes === sig).map((m) => m.contacto)), c = ms.map(([, p]) => p).filter((p) => !ya.has(p.id)); if (!c.length) return U.aviso(`Todas ya están en ${nMes(sig)}.`); matricular({ titulo: `Renovar para ${nMes(sig)}`, grupo: g.id, mes: sig, elegir: c, ids: c.map((p) => p.id), nota: 'Desmarca a quienes no siguen.', despues: () => { V.mes = sig; dibujar(); } }); }, 'chico'),
        g.activo && bt('Matricular', 'mas', () => matricular({ grupo: g.id, mes: V.mes, elegir: D.personas.filter((p) => !estan.has(p.id)) }), 'chico fuerte'))),
      ms.length ? h('p', {}, h('b', {}, g.cupo ? `${ms.length} de ${g.cupo} cupos` : cuantas(ms.length)), g.cupo && ms.length > g.cupo ? h('span', { class: 'ojo' }, ' · Se pasó del cupo') : '', d ? ` · ${d} sin pagar` : ' · Nadie debe', total ? ` · Recibido: ${pesos(total)}` : '') : '',
      ms.length ? h('div', { class: 'tabla-c' }, h('table', { class: 't-mat' }, h('thead', {}, h('tr', {}, ['Nombre', 'Celular', 'Pago', 'Medio', 'Valor', ''].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, ms.map(([m, p]) => h('tr', {}, h('td', {}, persona(p), h('small', {}, p.correo)), h('td', {}, p.celular || '—'),
        h('td', {}, sel('Pago de ' + p.nombre, m.pago, PAGO, (v) => cambiar(m, v === 'pagado' ? { pago: v } : { pago: v, medio: '', valor: null }))), h('td', {}, m.pago === 'pagado' ? sel('Medio de pago de ' + p.nombre, m.medio, MEDIO, (v) => cambiar(m, { medio: v })) : '—'),
        h('td', {}, m.pago === 'pagado' ? h('input', { type: 'number', min: 0, step: 1000, class: 'val', 'aria-label': 'Valor que pagó ' + p.nombre, value: m.valor ?? '', onchange: (e) => { const v = e.target.value.trim() ? Math.round(+e.target.value) : null; if (v != null && !(v >= 0 && v < 1e9)) return dibujar(); cambiar(m, { valor: v }); } }) : '—'),
        h('td', {}, ib(`Quitar a ${p.nombre} de este mes`, 'basura', async () => { if (await U.confirmar('¿Quitar esta matrícula?', `${p.nombre} sale de este grupo en ${nMes(V.mes)}. Los demás meses no cambian.`, 'Quitar') && await intentar(() => L.adm.quitar('matriculas', { id: m.id }))) cargar(); }))))))) : h('p', { class: 'nada' }, `Nadie está matriculado en ${nMes(V.mes)}.`)];
  };

  /* ---------- Pestaña: Listas ---------- */
  const listas = () => {
    const l = V.lista && D.listas.find((x) => x.id === V.lista); if (l) return unaLista(l);
    return [h('div', { class: 'fila entre centro' }, h('p', { class: 'ayuda' }, 'Sirven para reunir a las personas a las que les vas a escribir.'), bt('Lista nueva', 'mas', () => { let nombre = ''; formulario('Lista nueva', [U.texto('Nombre', '', (v) => { nombre = v; }, { max: 80 }), h('p', { class: 'ayuda' }, 'Después eliges a las personas. Para una lista que se actualice sola, filtra en Personas y toca «Guardar como lista automática».')], 'Crear', async () => { V.lista = (await nuevaLista(nombre)).id; await cargar(); }); }, 'chico fuerte')),
      D.listas.length ? h('ul', { class: 'renglones' }, D.listas.map((x) => { const ps = deLista(x), n = ps.filter(escribible).length; return h('li', {}, h('button', { type: 'button', class: 'gr', onclick: () => { V.lista = x.id; dibujar(); } }, h('span', {}, h('b', {}, x.nombre), h('small', {}, x.tipo === 'auto' ? 'Automática: ' + enPalabras(x.filtro) : 'Fija')), h('span', { class: 'gr-n' }, cuantas(ps.length), n < ps.length && h('small', {}, `Se le puede escribir a ${n}`)), ic('chev', 18))); })) : h('p', { class: 'nada' }, 'Todavía no hay listas.')];
  };
  const unaLista = (l) => {
    const ps = deLista(l), n = ps.filter(escribible).length, fija = l.tipo === 'fija';
    return [h('div', { class: 'volver' }, bt('Todas las listas', 'chevIzq', () => { V.lista = null; dibujar(); }, 'plano')),
      h('header', { class: 'pn-cab' }, h('div', {}, h('h2', { class: 'tit-g' }, l.nombre), h('p', {}, fija ? 'Lista fija' : 'Automática: ' + enPalabras(l.filtro))), h('div', { class: 'fila' }, bt('Cambiar nombre', null, () => { let v = l.nombre; formulario('Cambiar el nombre', U.texto('Nombre', v, (x) => { v = x; }, { max: 80 }), 'Guardar', async () => { if (!v.trim()) throw new Error('Escribe el nombre.'); await L.adm.poner('listas', { id: l.id, nombre: v.trim(), tipo: l.tipo, filtro: l.filtro }); await cargar(); }); }, 'chico'), ib('Borrar la lista', 'basura', async () => { if (await U.confirmar('¿Borrar esta lista?', 'Las personas siguen en la comunidad.', 'Borrar') && await intentar(() => L.adm.quitar('listas', { id: l.id }))) { V.lista = null; if (V.f.lista === l.id) V.f.lista = ''; await cargar(); } }))),
      h('div', { class: 'fila entre centro envuelve' }, h('p', {}, h('b', {}, cuantas(ps.length)), ps.length ? ` · Se le puede escribir a ${n}` : ''), h('div', { class: 'fila envuelve' }, ps.length > 0 && bt('Descargar CSV', 'descarga', () => csvPersonas(l.nombre, ps), 'chico'), ps.length > 0 && bt('Escribirles', 'correo', () => K.escribir([{ t: 'lista', id: l.id }]), 'chico'), ps.length > 1 && bt('Repartir en tandas', null, () => aLista(ps, 'tandas', l.nombre.slice(0, 60)), 'chico'),
        fija ? bt('Agregar personas', 'mas', () => { const m = new Set(), ya = new Set(l.personas); formulario('Agregar a la lista', escoger(D.personas.filter((p) => !ya.has(p.id)), m), 'Agregar', async () => { if (!m.size) throw new Error('Marca por lo menos a una persona.'); await L.adm.rpc('lista_agregar', { p_lista: l.id, p_contactos: [...m] }); await cargar(); }, 'medio-d'); }, 'chico fuerte') : bt('Ver en Personas', null, () => { V.f = Object.assign(vacio(), l.filtro); V.sel.clear(); V.pest = 'personas'; dibujar(); }, 'chico'))),
      ps.length ? h('div', { class: 'tabla-c' }, h('table', { class: 't-lis' }, h('thead', {}, h('tr', {}, ['Nombre', 'Quién es', 'Se le puede escribir', ''].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, ps.slice(0, 300).map((p) => h('tr', {}, h('td', {}, persona(p), h('small', {}, p.correo)), h('td', {}, etiquetas(p)), h('td', { class: escribible(p) ? '' : 'ojo' }, estadoCorreo(p)), h('td', {}, fija && ib(`Quitar a ${p.nombre} de la lista`, 'cerrar', async () => { if (await intentar(() => L.adm.quitar('lista_personas', { lista: l.id, contacto: p.id }))) cargar(); }))))))) : h('p', { class: 'nada' }, fija ? 'La lista está vacía.' : 'Nadie cumple este filtro por ahora.'), ps.length > 300 && h('p', { class: 'ayuda' }, `Se ven 300 de ${ps.length}.`)];
  };

  /* ---------- Armado ---------- */
  const PEST = { personas: ['Personas', personas], grupos: ['Clubes y grupos', grupos], listas: ['Listas', listas] };
  // Lo que usa mensajes.js, que agrega su propia pestaña
  const K = (L.comunidad = { V, get D() { return D; }, get E() { return E; }, enPalabras, filtrar, formulario, intentar, cuantas, dibujar: () => dibujar(), salir: async () => true, olvidar() {}, pestana(k, t, fn, salir, olvidar) { PEST[k] = [t, fn]; K.salir = salir; K.olvidar = olvidar; } });
  const dibujar = () => {
    if (!caja || !D) return;
    caja.replaceChildren(h('div', { class: 'pest', role: 'tablist' }, Object.entries(PEST).map(([k, [t]]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(V.pest === k), onclick: async () => { if (!await K.salir()) return; V.pest = k; V.grupo = V.lista = V.correo = null; dibujar(); } }, t))), h('div', { class: 'cuerpo com', role: 'tabpanel' }, ...PEST[V.pest][1]().flat(2).filter(Boolean)));
  };
  const cargar = async () => {
    const n = ++vez; let d, s; [d, s] = await Promise.all([L.adm.comunidad(), L.adm.sesion()]); if (n !== vez) return;
    D = preparar(d); yo = s && s.user.id; soySuper = D.personas.some((p) => p.usuario && p.usuario === yo && p.super);
    V.sel.forEach((id) => { if (!D.por.has(id)) V.sel.delete(id); }); dibujar();
  };
  S.comunidad.dibujar = (e) => {
    E = e; Object.assign(V, { f: vacio(), pest: 'personas', grupo: null, lista: null, correo: null, mes: hoyMes() }); K.salir(); K.olvidar(); V.sel.clear(); caja = h('div', { class: 'cuerpo' }, h('p', { class: 'ayuda' }, 'Cargando la comunidad…')); const mia = caja; D = null;
    cargar().catch((x) => { if (caja === mia) mia.replaceChildren(h('p', { class: 'avisos' }, x.message)); });
    return [cabeza('Comunidad', 'Todas las personas de Lee mi alma: quienes tienen cuenta, quienes están en un club y quienes solo reciben noticias.', bt('Agregar persona', 'mas', () => D && agregar(), 'fuerte')), caja];
  };
})();
