/* Iniciar sesión en el sitio. La librería de Supabase pesa, así que solo se
   carga si alguien va a entrar o ya había entrado. La sesión es la misma del
   administrador: se entra una sola vez. */
(function () {
  const L = window.LMA, C = window.LMA_CONFIG || {};
  const AUTORIZA = 'Autorizo a Lee mi alma a guardar mis datos y a escribirme sobre los clubes, los libros y los encuentros.';
  let sb = null, cargando = null, yo = null;
  const clave = () => { try { return 'sb-' + new URL(C.url).hostname.split('.')[0] + '-auth-token'; } catch (e) { return ''; } };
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
  const leer = async () => {
    const s = (await sb.auth.getSession()).data.session;
    if (!s) { yo = null; return; }
    let r = await sb.rpc('mi_cuenta');
    if (r.error) r = await sb.from('perfiles').select('nombre,rol').eq('id', s.user.id).maybeSingle(); // antes de correr 03-cuentas.sql
    const p = r.data || {};
    yo = { correo: s.user.email, nombre: p.nombre || '', admin: p.rol === 'admin' && p.activo !== false, pendiente: !!p.pendiente, autorizar: p.autorizo === false && p.rol !== 'admin' };
  };
  L.cuenta = {
    yo: () => yo,
    async revisar() { let hay = false; try { hay = !!localStorage.getItem(clave()); } catch (e) { /* bloqueado */ } if (!hay) return false; try { await cliente(); await leer(); } catch (e) { yo = null; } return !!yo; },
    async entrar(email, password) {
      await cliente();
      const r = await sb.auth.signInWithPassword({ email, password });
      if (r.error) throw new Error(/invalid login/i.test(r.error.message) ? 'El correo o la contraseña no coinciden.' : /banned/i.test(r.error.message) ? 'Esta cuenta está desactivada. Escríbenos si crees que es un error.' : /not confirmed/i.test(r.error.message) ? 'Falta confirmar tu correo. Busca el mensaje que te enviamos.' : /rate|too many/i.test(r.error.message) ? 'Van muchos intentos seguidos. Espera un minuto y prueba otra vez.' : 'No pudimos entrar. Revisa tu conexión e inténtalo de nuevo.');
      await leer();
    },
    async salir() { await cliente(); await sb.auth.signOut({ scope: 'local' }); yo = null; },

    /* La página #/ingresar */
    dibujar(ctx) {
      const caja = (t, d) => `<section class="bloque fondo-fondo esp-normal b-ingresar"><div class="dentro"><div class="un-f in-caja"><h1 class="t-seccion">${t}</h1>${d}</div></div></section>`;
      const pol = ctx.doc.paginas.some((p) => p.slug === 'politica-de-datos') ? ' <a class="enlace" href="#/politica-de-datos">Lee la política de datos</a>.' : '';
      const nueva = `<div class="campo"><label for="in-n">Tu contraseña nueva</label><input id="in-n" name="nueva" type="password" autocomplete="new-password" maxlength="200"><p class="nota">Mínimo 8 caracteres.</p></div>`;
      if (yo && (yo.pendiente || yo.autorizar)) return caja(yo.pendiente ? 'Crea tu contraseña.' : 'Un último paso.', `<p>${yo.pendiente ? 'Entraste con una clave temporal. Pon una que solo tú conozcas.' : 'Necesitamos tu autorización para guardar tus datos.'}</p><form novalidate data-f="completar">${yo.pendiente ? nueva : ''}${yo.autorizar ? `<label class="autoriza"><input type="checkbox" name="autoriza"><span>${AUTORIZA}${pol}</span></label>` : ''}<p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Guardar y seguir</button></form><button type="button" class="enlace in-salir">Cerrar sesión</button>`);
      if (yo) return caja(yo.nombre ? `Hola, ${L.esc(yo.nombre.split(' ')[0])}.` : 'Ya entraste.', `<p>Entraste con ${L.esc(yo.correo)}.</p><div class="acciones">${yo.admin ? '<a class="boton" href="admin/">Ir al administrador</a>' : '<a class="boton" href="#/">Ir al inicio</a>'}<button type="button" class="enlace in-salir">Cerrar sesión</button></div><details><summary>Cambiar mi contraseña</summary><form novalidate data-f="cambiar">${nueva}<p class="error" role="alert" hidden></p><button type="submit" class="boton">Guardar contraseña</button></form></details>`);
      const unirse = L.enlace('Únete a la comunidad', 'bloque:unete', ctx);
      return caja('Ingresar', `<form novalidate><div class="campo"><label for="in-c">Tu correo</label><input id="in-c" name="correo" type="email" autocomplete="username" inputmode="email" maxlength="160"></div><div class="campo"><label for="in-p">Tu contraseña</label><input id="in-p" name="clave" type="password" autocomplete="current-password" maxlength="200"></div><p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Entrar</button></form><p class="nota">¿Todavía no tienes cuenta? Muy pronto podrás crear la tuya, gratis.${unirse ? ` Mientras tanto: ${unirse}.` : ''}</p>`);
    },
    activar(el, listo) {
      const f = el.querySelector('.in-caja form'), salir = el.querySelector('.in-salir');
      if (salir) salir.addEventListener('click', async () => { salir.disabled = true; try { await L.cuenta.salir(); } catch (e) { /* ya no había sesión */ } listo(); });
      if (!f) return;
      const err = f.querySelector('.error'), bt = f.querySelector('button');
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
