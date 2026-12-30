/* «Qué correos recibo»: se abre desde el pie de cada correo, sin contraseña, con la llave de cada persona. */
(function () {
  const L = window.LMA;
  const caja = (dentro) => `<section class="bloque fondo-fondo esp-amplio"><div class="dentro"><div class="in-caja co-caja"><h1 class="t-seccion">Qué correos recibes</h1>${dentro}</div></div></section>`;
  L.correos = {
    dibujar: () => caja('<p role="status">Un momento…</p>'),
    async activar(main, llave) {
      const el = main.querySelector('.co-caja'), poner = (t) => { if (el.isConnected) el.innerHTML = '<h1 class="t-seccion">Qué correos recibes</h1>' + t; };
      try {
        if (!llave) llave = await L.cuenta.llave();
        const p = /^[0-9a-f-]{36}$/i.test(llave) ? await L.datos.rpc('correo_preferencias', { p_llave: llave }, 15000) : null;
        if (!p) return poner('<p>Abre esta página desde el enlace que está al final de cualquiera de nuestros correos, o entra a tu cuenta.</p><div class="acciones"><a class="boton" href="#/ingresar">Ingresar</a></div>');
        const op = (n, t, d, si) => `<label class="autoriza"><input type="checkbox" name="${n}"${si ? ' checked' : ''}><span><strong>${t}</strong><br>${d}</span></label>`;
        poner(`<p>Para ${L.esc(p.correo)}</p><form novalidate>${op('noticias', 'Noticias de la comunidad', 'Libros, encuestas, clubes que abren y encuentros.', p.noticias)}${op('avisos', 'Avisos de mi club', 'Cambios de salón, fechas y materiales, cuando estás en un grupo.', p.avisos)}<p class="error" role="alert" hidden></p><button type="submit" class="boton ancho">Guardar</button><button type="button" class="enlace co-no">No quiero recibir ninguno</button></form><p class="nota" role="status"></p>`);
        const f = el.querySelector('form'), er = f.querySelector('.error'), ok = el.querySelector('[role=status]'), b = f.querySelector('[type=submit]');
        const guardar = async (e) => {
          if (e) e.preventDefault(); er.hidden = true; ok.textContent = ''; b.disabled = true;
          const n = f.noticias.checked, a = f.avisos.checked;
          try { if (!await L.datos.rpc('correo_preferir', { p_llave: llave, p_noticias: n, p_avisos: a }, 15000)) throw 0; ok.textContent = n || a ? 'Guardado. Puedes cambiarlo cuando quieras.' : 'Listo: no te enviaremos más correos de la comunidad. Si tienes cuenta, sigue igual.'; }
          catch (x) { er.textContent = 'No pudimos guardar el cambio. Inténtalo de nuevo en un momento.'; er.hidden = false; }
          b.disabled = false;
        };
        f.addEventListener('submit', guardar); f.querySelector('.co-no').addEventListener('click', () => { f.noticias.checked = f.avisos.checked = false; guardar(); });
      } catch (e) { poner('<p>No pudimos abrir tus preferencias. Revisa tu conexión y vuelve a cargar la página.</p>'); }
    }
  };
})();
