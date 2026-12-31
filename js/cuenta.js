/* Iniciar sesión en el sitio. La librería de Supabase pesa, así que solo se
   carga si alguien va a entrar o ya había entrado. La sesión es la misma del
   administrador: se entra una sola vez. */
(function () {
  const L = window.LMA, C = window.LMA_CONFIG || {};
  const AUTORIZA = 'Autorizo a Lee mi alma a guardar mis datos y a escribirme sobre los clubes, los libros y los encuentros.';
  let sb = null, cargando = null, yo = null, abrirClave = false;
  const CORREO = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/, ESPERA = 60;
  /* Lo escrito antes del código. En el celular, ir a mirar el correo puede
     recargar la página: se guarda en esta pestaña hasta terminar. */
  let paso = null;
  const tramite = {
    leer() { if (!paso) { try { paso = JSON.parse(sessionStorage.getItem('lma:registro')); } catch (e) { /* bloqueado */ } } return paso; },
    poner(t) { paso = t; try { if (t) sessionStorage.setItem('lma:registro', JSON.stringify(t)); else sessionStorage.removeItem('lma:registro'); } catch (e) { /* bloqueado */ } }
  };
  const pedirCodigo = async (t) => {
    await cliente();
    const crear = t.modo === 'crear';
    const r = await sb.auth.signInWithOtp({ email: t.correo, options: Object.assign({ shouldCreateUser: crear }, crear ? { data: { nombre: `${t.nombres} ${t.apellidos}`, origen: 'sitio' } } : {}) });
    if (r.error) {
      const m = r.error.message, c = r.error.code || '';
      // Al recuperar no se revela si el correo tiene cuenta
      if (!crear && (c === 'otp_disabled' || /signups not allowed/i.test(m))) { /* sigue igual */ }
      else if (r.error.status === 429 || /rate|security purposes/i.test(m)) throw new Error('Ya pedimos un código hace poco. Espera un minuto y prueba otra vez.');
      else if (/banned/i.test(m)) throw new Error('Esta cuenta está desactivada. Escríbenos si crees que es un error.');
      else if (/invalid/i.test(m)) throw new Error('Revisa el correo: algo no está bien.');
      else throw new Error('No pudimos enviar el código. Inténtalo de nuevo en unos minutos.');
    }
    tramite.poner(Object.assign({}, t, { enviado: Date.now() }));
  };
  const clave = () => { try { return 'sb-' + new URL(C.url).hostname.split('.')[0] + '-auth-token'; } catch (e) { return ''; } };
  const haySesion = () => { try { return !!localStorage.getItem(clave()); } catch (e) { return false; } };
  let abriendo = haySesion();
  const cliente = () => {
    if (sb) return Promise.resolve(sb);
    if (!C.url || !C.clave) return Promise.reject(new Error('El inicio de sesión no está disponible.'));
    cargando = cargando || new Promise((si, no) => {
      const s = document.createElement('script'); s.src = 'admin/js/supabase-2.121.0.js';
      s.onload = () => { sb = window.supabase.createClient(C.url, C.clave); si(sb); };
      s.onerror = () => { cargando = null; s.remove(); no(new Error('No pudimos abrir el inicio de sesión. Revisa tu conexión.')); };
      document.head.append(s);
    });
    return cargando;
  };
  /* Entrar con Google. El botón lo dibuja Google y nos devuelve un comprobante
     firmado; Supabase lo revisa. Su código solo se carga en estas páginas. */
  const ID_GOOGLE = /^[\w-]+\.apps\.googleusercontent\.com$/;
  // Google no deja entrar desde el navegador interno de estas aplicaciones
  const DENTRO_DE_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|LinkedInApp|; wv\)/i.test(navigator.userAgent);
  let gsi = null;
  const cargarGoogle = () => (gsi = gsi || new Promise((si, no) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=es';
    s.onload = () => (window.google && google.accounts ? si(google.accounts.id) : no(new Error('google'))); s.onerror = () => { gsi = null; s.remove(); no(new Error('google')); };
    document.head.append(s);
  }));
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const comprobante = (t) => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0)))); } catch (e) { return {}; } };
  const botonGoogle = async (caja, listo) => {
    const lugar = caja.querySelector('.in-google-b'), err = caja.querySelector('.error');
    try {
      const id = await cargarGoogle(); if (!lugar.isConnected) return;
      const nonce = hex(crypto.getRandomValues(new Uint8Array(16))), huella = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
      id.initialize({ client_id: caja.dataset.cliente, nonce: huella, callback: async (g) => {
        err.hidden = true; caja.classList.add('va');
        try {
          await cliente();
          const r = await sb.auth.signInWithIdToken({ provider: 'google', token: g.credential, nonce });
          if (r.error) throw new Error(/banned/i.test(r.error.message) ? 'Esta cuenta está desactivada. Escríbenos si crees que es un error.' : 'No pudimos entrar con Google. Inténtalo de nuevo o usa tu correo.');
          await leer(); const d = comprobante(g.credential);
          tramite.poner(yo.nueva ? { modo: 'google', correo: yo.correo.toLowerCase(), nombres: d.given_name || '', apellidos: d.family_name || '' } : null);
          history.replaceState(null, '', '#/ingresar'); listo(true);
        } catch (x) { caja.classList.remove('va'); err.textContent = x.message; err.hidden = false; }
      } });
      id.renderButton(lugar, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', locale: 'es', width: Math.min(400, Math.max(200, Math.floor(lugar.clientWidth))) });
    } catch (e) { caja.hidden = true; } // sin Google queda el camino del correo
  };
  const leer = async () => {
    const s = (await sb.auth.getSession()).data.session;
    if (!s) { yo = null; return; }
    let r = await sb.rpc('mi_cuenta');
    if (r.error) r = await sb.from('perfiles').select('nombre,rol').eq('id', s.user.id).maybeSingle(); // antes de correr 03-cuentas.sql
    if (r.error) throw new Error('No pudimos abrir tu cuenta. Inténtalo de nuevo.');
    const p = r.data || {};
    yo = { nueva: !r.data, google: ((s.user.app_metadata || {}).providers || []).includes('google'), correo: s.user.email, nombre: p.nombre || '', admin: p.rol === 'admin' && p.activo !== false, pendiente: !!p.pendiente, temas: p.temas || [], datos: p.datos || null, noticias: p.noticias, autorizar: p.autorizo === false && p.rol !== 'admin' };
  };
  L.cuenta = {
    yo: () => yo,
    abriendo: () => abriendo,
    async revisar() { if (!haySesion()) { abriendo = false; return false; } try { await cliente(); await leer(); } catch (e) { yo = null; } abriendo = false; return !!yo; },
    // Llama a la base con la sesión de la persona, si la tiene
    async rpc(nombre, cuerpo) {
      if (!sb || !yo) return L.datos.rpc(nombre, cuerpo, 15000);
      const r = await sb.rpc(nombre, cuerpo); if (r.error) { const e = new Error(r.error.message); e.codigo = r.error.code; throw e; } return r.data;
    },
    async entrar(email, password) {
      await cliente();
      const r = await sb.auth.signInWithPassword({ email, password });
      if (r.error) throw new Error(/invalid login/i.test(r.error.message) ? 'El correo o la contraseña no coinciden.' : /banned/i.test(r.error.message) ? 'Esta cuenta está desactivada. Escríbenos si crees que es un error.' : /not confirmed/i.test(r.error.message) ? 'Falta confirmar tu correo. Busca el mensaje que te enviamos.' : /rate|too many/i.test(r.error.message) ? 'Van muchos intentos seguidos. Espera un minuto y prueba otra vez.' : 'No pudimos entrar. Revisa tu conexión e inténtalo de nuevo.');
      await leer();
    },
    // La llave de su página «Qué correos recibo»
    async llave() { if (!haySesion()) return ''; await cliente(); const r = await sb.rpc('mi_llave'); return (!r.error && r.data) || ''; },
    async salir() { await cliente(); await sb.auth.signOut({ scope: 'local' }); yo = null; if (L.mis) L.mis.salir(); abrirClave = false; tramite.poner(null); },

    /* La página #/ingresar */
    dibujar(ctx, donde) {
      const caja = (t, d) => `<section class="bloque fondo-fondo esp-normal b-ingresar"><div class="dentro"><div class="un-f in-caja"><h1 class="t-seccion">${t}</h1>${d}</div></div></section>`;
      const pol = ctx.doc.paginas.some((p) => p.slug === 'politica-de-datos') ? ' <a class="enlace" href="#/politica-de-datos">Lee la política de datos</a>.' : '';
      const nueva = `<div class="campo"><label for="in-n">Tu contraseña nueva</label><input id="in-n" name="nueva" type="password" autocomplete="new-password" maxlength="200"><p class="nota">Mínimo 8 caracteres.</p></div>`;
      const autoriza = `<label class="autoriza"><input type="checkbox" name="autoriza"><span>${AUTORIZA}${pol}</span></label>`, error = '<p class="error" role="alert" hidden></p>';
      const campo = (id, rotulo, atrib) => `<div class="campo"><label for="${id}">${rotulo}</label><input id="${id}" ${atrib}></div>`;
      const elCorreo = (v) => campo('in-c', 'Tu correo', `name="correo" type="email" autocomplete="email" inputmode="email" maxlength="160" value="${L.esc(v || '')}"`);
      const nombres = (d) => `<div class="in-dos">${campo('in-m', 'Nombres', `name="nombres" autocomplete="given-name" maxlength="60" value="${L.esc((d && d.nombres) || '')}"`)}${campo('in-a', 'Apellidos', `name="apellidos" autocomplete="family-name" maxlength="60" value="${L.esc((d && d.apellidos) || '')}"`)}</div>`;
      const hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      const resto = (d) => `${L.campoCelular(d && d.celular)}<div class="campo"><label for="in-d">Dirección</label><input id="in-d" name="direccion" autocomplete="street-address" maxlength="200" value="${L.esc((d && d.direccion) || '')}"><p class="nota">Escribe también el barrio y la ciudad.</p></div>${campo('in-f', 'Fecha de nacimiento', `name="nacimiento" type="date" autocomplete="bday" min="1900-01-01" max="${hoy}" value="${L.esc((d && d.nacimiento) || '')}"`)}`;
      const abierto = !!(ctx.doc.menu.ingresar || {}).registro, t = tramite.leer();
      const idGoogle = String((ctx.doc.menu.ingresar || {}).google || '').trim();
      const google = !abierto || ctx.vista || !ID_GOOGLE.test(idGoogle) ? '' : DENTRO_DE_APP ? '<p class="nota">Para entrar con Google, abre esta página en Safari o Chrome. Aquí puedes seguir con tu correo.</p>' : `<div class="in-google" data-cliente="${L.esc(idGoogle)}"><div class="in-google-b"></div><p class="error" role="alert" hidden></p><p class="in-o"><span>o con tu correo</span></p></div>`;
      // Confirmó el correo y le falta su perfil
      if (yo && yo.nueva) {
        const ya = t && t.modo === 'crear' && t.nombres && t.apellidos && t.correo === yo.correo.toLowerCase();
        const conG = yo.google, puestos = t && t.modo === 'google' && t.correo === yo.correo.toLowerCase() ? t : null;
        return caja('Completa tus datos.', `<p>${conG ? `Entraste con Google como ${L.esc(yo.correo)}. Nos faltan estos datos para crear tu cuenta.</p><p>Con ella también recibes las noticias de la comunidad. Puedes apagarlas cuando quieras.` : `Confirmamos tu correo, ${L.esc(yo.correo)}. Con esto terminas.`}</p><form novalidate data-f="nueva"><input type="email" name="usuario" autocomplete="username" value="${L.esc(yo.correo)}" hidden>${ya ? '' : nombres(puestos)}${resto()}${conG ? '' : nueva}${ya ? '' : autoriza}${error}<button type="submit" class="boton ancho">Crear mi cuenta</button></form><button type="button" class="enlace in-salir">Cancelar</button>`);
      }
      if (!yo && abierto && donde === 'codigo' && t) return caja('Escribe el código.', `<p>${t.modo === 'crear' ? `Lo enviamos a <strong>${L.esc(t.correo)}</strong>.` : `Si <strong>${L.esc(t.correo)}</strong> tiene cuenta, le llega un código en un momento.`} Si no lo ves, busca en correo no deseado.</p><form novalidate data-f="codigo">${campo('in-k', 'Código', 'name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="12" class="in-codigo"')}${error}<button type="submit" class="boton ancho">Confirmar</button></form><div class="in-mas"><button type="button" class="enlace in-otra">Enviar otro código</button><a class="enlace" href="#/ingresar/${t.modo === 'crear' ? 'crear' : 'clave'}">Cambiar el correo</a></div><p class="nota in-aviso" role="status"></p>`);
      if (!yo && abierto && donde === 'crear') return caja('Crea tu cuenta.', `<p>Es gratis. Te enviamos un código para confirmar tu correo y después completas tus datos.</p><p>Con tu cuenta también recibes las noticias de la comunidad. Puedes apagarlas cuando quieras.</p>${google}<form novalidate data-f="crear">${nombres(t)}${elCorreo(t && t.correo)}${autoriza}${error}<button type="submit" class="boton ancho">Enviarme el código</button></form><p>¿Ya tienes cuenta? <a class="enlace" href="#/ingresar">Entra</a>.</p>${ctx.doc.paginas.some((p) => p.slug === 'haz-parte') ? '<p class="nota"><a class="enlace" href="#/haz-parte/noticias">Solo quiero recibir noticias</a></p>' : ''}`);
      if (!yo && abierto && donde === 'clave') return caja('Entra con un código.', `<p>Escribe tu correo y te enviamos un código. Al entrar puedes poner una contraseña nueva.</p><form novalidate data-f="olvide">${elCorreo(t && t.correo)}${error}<button type="submit" class="boton ancho">Enviarme el código</button></form><p><a class="enlace" href="#/ingresar">Volver a Ingresar</a></p>`);
      if (yo && (yo.pendiente || yo.autorizar)) return caja(yo.pendiente ? 'Crea tu contraseña.' : 'Un último paso.', `<p>${yo.pendiente ? 'Tienes una clave temporal. Cámbiala por una que solo tú conozcas.' : 'Necesitamos tu autorización para guardar tus datos.'}</p><form novalidate data-f="completar">${yo.pendiente ? nueva : ''}${yo.autorizar ? `<label class="autoriza"><input type="checkbox" name="autoriza"><span>${AUTORIZA}${pol}</span></label>` : ''}<p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Guardar y seguir</button></form><button type="button" class="enlace in-salir">Cerrar sesión</button>`);
      const gustos = () => `<fieldset><legend>¿Qué te gusta leer? <span class="nota">Puedes elegir varios</span></legend><div class="chips">${L.chips(L.temas(ctx.doc), yo.temas)}</div></fieldset>`;
      if (yo && donde === 'gustos' && typeof yo.noticias === 'boolean') return caja(`¡Ya haces parte${yo.nombre ? `, ${L.esc(yo.nombre.split(' ')[0])}` : ''}!`, `<p>Tu cuenta está lista. Una última cosa, si quieres:</p><form novalidate data-f="gustos">${gustos()}${error}<button type="submit" class="boton ancho">Guardar</button></form><p><a class="enlace" href="#/">Ahora no</a></p>`);
      if (yo) return caja(yo.nombre ? `Hola, ${L.esc(yo.nombre.split(' ')[0])}.` : 'Ya entraste.', `<p>Entraste con ${L.esc(yo.correo)}.</p>${ctx.promedios ? '<a class="ml-puerta" href="#/mis-libros"><span><b>Mis libros</b><span>Lo que has leído, lo que quieres leer y tus reseñas</span></span>' + L.ic('flecha', 22) + '</a>' : ''}<div class="acciones">${yo.admin ? '<a class="boton" href="admin/">Ir al administrador</a>' : ctx.promedios ? '' : '<a class="boton" href="#/">Ir al inicio</a>'}<button type="button" class="enlace in-salir">Cerrar sesión</button></div><details${abrirClave ? ' open' : ''}><summary>${yo.google ? 'Poner o cambiar mi contraseña' : 'Cambiar mi contraseña'}</summary><form novalidate data-f="cambiar">${nueva}<p class="error" role="alert" hidden></p><button type="submit" class="boton">Guardar contraseña</button></form></details>${yo.datos ? `<details><summary>Mis datos</summary><form novalidate data-f="datos">${nombres(yo.datos.nombres ? yo.datos : { nombres: yo.nombre })}${resto(yo.datos)}${error}<button type="submit" class="boton">Guardar mis datos</button></form></details>` : ''}${typeof yo.noticias === 'boolean' ? `<details><summary>Lo que me gusta leer</summary><form novalidate data-f="gustos">${gustos()}${error}<button type="submit" class="boton">Guardar</button></form></details><label class="autoriza in-noticias"><input type="checkbox"${yo.noticias ? ' checked' : ''}><span>Quiero recibir por correo las noticias de la comunidad.</span></label><p class="nota in-aviso" role="status"></p><p><a class="enlace" href="#/correos">Elegir qué correos recibo</a></p>` : ''}`);
      const unirse = L.enlace('Únete a la comunidad', 'bloque:unete', ctx);
      return caja('Ingresar', `${google}<form novalidate><div class="campo"><label for="in-c">Tu correo</label><input id="in-c" name="correo" type="email" autocomplete="username" inputmode="email" maxlength="160"></div><div class="campo"><label for="in-p">Tu contraseña</label><input id="in-p" name="clave" type="password" autocomplete="current-password" maxlength="200"></div><p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Entrar</button></form>${abierto ? '<p><a class="enlace" href="#/ingresar/clave">Olvidé mi contraseña</a></p><p>¿Todavía no tienes cuenta? <a class="enlace" href="#/ingresar/crear">Créala gratis</a>.</p>' : `<p class="nota">¿Todavía no tienes cuenta? Muy pronto podrás crear la tuya, gratis.${unirse ? ` Mientras tanto: ${unirse}.` : ''}</p>`}`);
    },
    activar(el, listo) {
      const g = el.querySelector('.in-google'); if (g) botonGoogle(g, listo);
      el.querySelectorAll('[data-f=gustos]').forEach((g) => g.addEventListener('submit', async (e) => {
        e.preventDefault(); const b = g.querySelector('button'), er = g.querySelector('.error'), temas = [...g.querySelectorAll('[name=temas]:checked')].map((x) => x.value); er.hidden = true; b.disabled = true;
        const r = await sb.rpc('guardar_mis_gustos', { p_temas: temas }); b.disabled = false;
        if (r.error) { er.textContent = 'No pudimos guardar tus gustos. Inténtalo de nuevo.'; er.hidden = false; return; }
        yo.temas = temas; const ok = document.createElement('p'); ok.setAttribute('role', 'status'); ok.innerHTML = '<strong>Guardado.</strong> Puedes cambiarlo cuando quieras desde tu cuenta.'; g.replaceWith(ok);
        const no = el.querySelector('a[href="#/"].enlace'); if (no) no.textContent = 'Ir al inicio';
      }));
      /* Lee y revisa los datos de un formulario. La base los vuelve a revisar. */
      const leerDatos = (g, falla) => {
        const c = g.elements, t = tramite.leer() || {}, d = { nombres: c.nombres ? c.nombres.value.trim() : t.nombres, apellidos: c.apellidos ? c.apellidos.value.trim() : t.apellidos, celular: L.leerCelular(g), direccion: c.direccion.value.trim(), nacimiento: c.nacimiento.value };
        if (d.nombres.length < 2) return falla('Escribe tus nombres.', c.nombres);
        if (d.apellidos.length < 2) return falla('Escribe tus apellidos.', c.apellidos);
        if (!d.celular) return falla(c.pais.value === 'CO' ? 'Revisa el celular: en Colombia tiene diez números y empieza por 3.' : 'Revisa el celular: algo no está bien.', c.celular);
        if (d.direccion.length < 5) return falla('Escribe tu dirección.', c.direccion);
        const n = d.nacimiento && new Date(d.nacimiento + 'T12:00:00');
        if (!n || isNaN(n) || n.getFullYear() < 1900 || n > new Date()) return falla('Revisa tu fecha de nacimiento.', c.nacimiento);
        n.setFullYear(n.getFullYear() + 18); if (n > new Date()) return falla('Por ahora las cuentas son para mayores de 18 años.', c.nacimiento);
        return d;
      };
      const fd = el.querySelector('[data-f=datos]');
      if (fd) fd.addEventListener('submit', async (e) => {
        e.preventDefault(); const er = fd.querySelector('.error'), b = fd.querySelector('button'); er.hidden = true;
        const no = (m, c) => { er.textContent = m; er.hidden = false; if (c) c.focus(); }, d = leerDatos(fd, no); if (!d) return;
        b.disabled = true; const r = await sb.rpc('guardar_mis_datos', { p_datos: d }); b.disabled = false;
        if (r.error) return no(r.error.code === 'P0001' ? r.error.message : 'No pudimos guardar tus datos. Inténtalo de nuevo.');
        try { await leer(); } catch (x) { /* ya quedó guardado */ }
        const ok = document.createElement('p'); ok.setAttribute('role', 'status'); ok.innerHTML = '<strong>Datos guardados.</strong>'; fd.replaceWith(ok);
      });
      const nt = el.querySelector('.in-noticias input');
      if (nt) nt.addEventListener('change', async () => {
        const a = el.querySelector('.in-aviso'), si = nt.checked; nt.disabled = true;
        const r = await sb.rpc('recibir_noticias', { p_si: si }); nt.disabled = false;
        if (r.error) { nt.checked = !si; a.textContent = 'No pudimos guardar el cambio. Inténtalo de nuevo.'; } else { yo.noticias = si; a.textContent = si ? 'Listo: vuelves a recibir las noticias.' : 'Listo: no te enviaremos más noticias. Tu cuenta sigue igual.'; }
      });
      const f = el.querySelector('.in-caja form:not([data-f=gustos]):not([data-f=datos])'), salir = el.querySelector('.in-salir');
      if (salir) salir.addEventListener('click', async () => { salir.disabled = true; try { await L.cuenta.salir(); } catch (e) { /* ya no había sesión */ } listo(); });
      if (!f) return;
      const err = f.querySelector('.error'), bt = f.querySelector('button');
      const falla = (m, campo) => { err.textContent = m; err.hidden = false; if (campo) campo.focus(); };
      const alInicio = () => { history.replaceState(null, '', '#/ingresar'); listo(true); };
      const otra = el.querySelector('.in-otra');
      if (otra) {
        const aviso = el.querySelector('.in-aviso');
        const contar = () => { if (!otra.isConnected) return; const t = tramite.leer(), s = t ? Math.ceil(ESPERA - (Date.now() - t.enviado) / 1000) : 0; otra.disabled = s > 0; otra.textContent = s > 0 ? `Enviar otro código en ${s} s` : 'Enviar otro código'; if (s > 0) setTimeout(contar, 1000); };
        contar();
        otra.addEventListener('click', async () => { otra.disabled = true; err.hidden = true; try { await pedirCodigo(tramite.leer()); aviso.textContent = 'Te enviamos otro código. El anterior ya no sirve.'; contar(); } catch (x) { falla(x.message); otra.disabled = false; } });
      }
      const pasos = {
        async crear() {
          const { nombres, apellidos, correo, autoriza } = f.elements, n = nombres.value.trim(), a = apellidos.value.trim(), c = correo.value.trim().toLowerCase();
          if (n.length < 2) return falla('Escribe tus nombres.', nombres);
          if (a.length < 2) return falla('Escribe tus apellidos.', apellidos);
          if (!CORREO.test(c)) return falla('Revisa el correo: algo le falta.', correo);
          if (!autoriza.checked) return falla('Marca la autorización para seguir.', autoriza);
          await pedirCodigo({ modo: 'crear', nombres: n, apellidos: a, correo: c }); location.hash = '#/ingresar/codigo'; return true;
        },
        async olvide() {
          const c = f.elements.correo.value.trim().toLowerCase();
          if (!CORREO.test(c)) return falla('Revisa el correo: algo le falta.', f.elements.correo);
          await pedirCodigo({ modo: 'clave', correo: c }); location.hash = '#/ingresar/codigo'; return true;
        },
        async codigo() {
          const k = f.elements.codigo, token = k.value.replace(/\D/g, ''), t = tramite.leer();
          if (token.length < 6) return falla('Escribe el código completo, tal como llegó al correo.', k);
          await cliente();
          const r = await sb.auth.verifyOtp({ email: t.correo, token, type: 'email' });
          if (r.error) return falla(r.error.status === 429 ? 'Van muchos intentos seguidos. Espera un minuto y prueba otra vez.' : /banned/i.test(r.error.message) ? 'Esta cuenta está desactivada. Escríbenos si crees que es un error.' : /expired|invalid/i.test(r.error.message) ? 'El código no coincide o ya venció. Revísalo o pide otro.' : 'No pudimos confirmar el código. Revisa tu conexión e inténtalo de nuevo.', k);
          await leer(); abrirClave = t.modo === 'clave'; if (!yo.nueva) tramite.poner(null); alInicio(); return true;
        },
        async nueva() {
          const { nueva, autoriza } = f.elements, d = leerDatos(f, falla);
          if (!d) return false;
          if (nueva && nueva.value.length < 8) return falla('Usa por lo menos 8 caracteres.', nueva);
          if (autoriza && !autoriza.checked) return falla('Marca la autorización para seguir.', autoriza);
          const r = await sb.auth.updateUser({ ...(nueva ? { password: nueva.value } : {}), data: { nombre: `${d.nombres} ${d.apellidos}`, origen: 'sitio' } });
          // Repetir la misma no es un error: el intento anterior pudo quedar a medias
          if (r.error && !/different/i.test(r.error.message)) return falla(/weak|pwned/i.test(r.error.message) ? 'Esa contraseña es muy fácil de adivinar. Prueba con otra.' : 'No pudimos guardar tu contraseña. Inténtalo de nuevo.', nueva);
          const q = await sb.rpc('registrar_mi_cuenta', { p_datos: d, p_autorizacion: AUTORIZA });
          if (q.error) return falla(q.error.code === 'P0001' ? q.error.message : 'No pudimos terminar. Inténtalo de nuevo.');
          tramite.poner(null); await leer(); history.replaceState(null, '', '#/ingresar/gustos'); listo(true); return true;
        }
      };
      if (pasos[f.dataset.f]) {
        f.addEventListener('submit', async (e) => {
          e.preventDefault(); err.hidden = true; bt.disabled = true; let bien = false;
          try { bien = await pasos[f.dataset.f](); } catch (x) { falla(x.message); }
          if (!bien) bt.disabled = false;
        });
        return;
      }
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); err.hidden = true;
        if (f.dataset.f) {
          const n = f.elements.nueva, a = f.elements.autoriza, no = (m, c2) => { err.textContent = m; err.hidden = false; if (c2) c2.focus(); };
          if (n && n.value.length < 8) return no('Usa por lo menos 8 caracteres.', n);
          if (a && !a.checked) return no('Marca la autorización para seguir.', a);
          bt.disabled = true;
          try {
            if (n) { const r = await sb.auth.updateUser({ password: n.value }); if (r.error && !(yo.pendiente && f.dataset.clave)) throw new Error(/different/i.test(r.error.message) ? 'Elige una distinta a la que ya tienes.' : /weak|pwned/i.test(r.error.message) ? 'Esa contraseña es muy fácil de adivinar. Prueba con otra.' : 'No pudimos guardarla. Inténtalo de nuevo.'); f.dataset.clave = '1'; }
            if (f.dataset.f === 'completar') { const r = await sb.rpc('completar_cuenta', { p_autorizacion: a ? AUTORIZA : '' }); if (r.error) throw new Error('No pudimos terminar. Inténtalo de nuevo.'); await leer(); return listo(true); }
            f.innerHTML = '<p role="status"><strong>Contraseña cambiada.</strong></p>';
          } catch (x) { no(x.message); bt.disabled = false; }
          return;
        }
        const c = f.elements.correo.value.trim(), p = f.elements.clave.value;
        const mal = (m, campo) => { err.textContent = m; err.hidden = false; if (campo) campo.focus(); };
        if (!c) return mal('Escribe tu correo.', f.elements.correo);
        if (!p) return mal('Escribe tu contraseña.', f.elements.clave);
        bt.disabled = true; bt.textContent = 'Entrando…';
        try { await L.cuenta.entrar(c, p); listo(true); } catch (x) { mal(x.message); bt.disabled = false; bt.textContent = 'Entrar'; }
      });
    }
  };
})();
