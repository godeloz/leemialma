/* Todo lo que el administrador lee y escribe en Supabase. */
(function () {
  const L = window.LMA, C = window.LMA_CONFIG, sb = C.clave && window.supabase ? window.supabase.createClient(C.url, C.clave) : null;
  const bien = (r) => {
    if (!r.error) return r.data;
    const c = r.error.code, m = r.error.message || '';
    if (c === 'PGRST202' || c === 'PGRST205' || c === '42P01') throw new Error('La base de datos todavía no está lista: falta correr 01-sitio.sql en Supabase.');
    if (/jwt|expired/i.test(m)) throw new Error('Tu sesión venció. Vuelve a entrar.');
    if (/fetch|network/i.test(m)) throw new Error('No hay conexión con Supabase. Revisa tu internet.');
    throw new Error(m || 'Algo falló al guardar.');
  };
  L.adm = {
    sb,
    async sesion() { return sb ? (await sb.auth.getSession()).data.session : null; },
    async entrar(email, password) {
      const r = await sb.auth.signInWithPassword({ email, password });
      if (r.error) throw new Error(/invalid login/i.test(r.error.message) ? 'El correo o la contraseña no coinciden.' : /fetch/i.test(r.error.message) ? 'No hay conexión con Supabase. Puede que el proyecto esté en pausa.' : r.error.message);
    },
    salir: () => sb.auth.signOut(),
    esAdmin: async () => bien(await sb.rpc('es_admin')),
    async cargar() {
      const [b, c, l, x, p] = await Promise.all([
        sb.from('sitio_borrador').select('doc,version').eq('id', 1).single(), sb.from('clubes').select('*').order('orden'),
        sb.from('libros').select('*').order('creado', { ascending: false }).order('id'), sb.from('lecturas').select('*').order('orden'), sb.from('sitio_publicado').select('doc').eq('id', 1).single()
      ]);
      const bor = bien(b);
      return { doc: L.completar(bor.doc), version: bor.version, nuevo: !bor.doc, publicado: JSON.stringify(bien(p).doc), clubes: bien(c), libros: bien(l), lecturas: bien(x) };
    },
    guardar: async (doc, version) => bien(await sb.rpc('guardar_borrador', { p_doc: doc, p_version: version })),
    publicar: async (version) => bien(await sb.rpc('publicar_sitio', { p_version: version })),
    versiones: async () => bien(await sb.from('sitio_versiones').select('id,creado').order('id', { ascending: false })),
    version: async (id) => bien(await sb.from('sitio_versiones').select('doc').eq('id', id).single()).doc,
    poner: async (tabla, fila) => bien(await sb.from(tabla).upsert(fila)),
    quitar: async (tabla, filtro) => bien(await sb.from(tabla).delete().match(filtro)),
    async contactos() {
      let todo = [], n = 0, r;
      do { r = bien(await sb.from('contactos').select('id,nombre,correo,temas,origen,estado,creado,usuario,autorizado').order('id', { ascending: false }).range(n, n + 999)); todo = todo.concat(r); n += 1000; } while (r.length === 1000);
      return todo;
    },
    cuentas: async () => {
      const r = await sb.rpc('listar_cuentas');
      if (r.error && r.error.code === 'PGRST202') throw new Error('Falta correr 03-cuentas.sql en Supabase. Los pasos están en GUIA-CUENTAS.md.');
      return bien(r);
    },
    async cuenta(accion, datos) {
      const r = await sb.functions.invoke('cuentas', { body: Object.assign({ accion }, datos) });
      if (!r.error) return r.data;
      const j = r.error.context && r.error.context.json ? await r.error.context.json().catch(() => null) : null;
      throw new Error((j && j.error) || 'No encontramos la función «cuentas» en Supabase. Los pasos están en GUIA-CUENTAS.md.');
    },
    contacto: async (id, cambios) => bien(await sb.from('contactos').update(cambios).eq('id', id)),

    /* Imágenes: SVG tal cual; las demás se reducen y pasan a WebP para que el sitio cargue rápido. */
    async subir(archivo, carpeta, maximo = 1600) {
      if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(archivo.type)) throw new Error('Usa una imagen SVG, PNG, JPG o WebP. Las fotos HEIC del iPhone hay que pasarlas antes a JPG.');
      let cuerpo = archivo, ext = 'svg', tipo = archivo.type;
      if (archivo.type !== 'image/svg+xml') {
        const bm = await createImageBitmap(archivo).catch(() => { throw new Error('No pudimos leer esa imagen.'); });
        const k = Math.min(1, maximo / Math.max(bm.width, bm.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(bm.width * k)); cv.height = Math.max(1, Math.round(bm.height * k));
        const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, cv.width, cv.height);
        cuerpo = await new Promise((si) => cv.toBlob(si, 'image/webp', 0.86));
        if (!cuerpo) throw new Error('El navegador no pudo preparar la imagen.');
        tipo = cuerpo.type; ext = tipo === 'image/webp' ? 'webp' : 'png';
      }
      if (cuerpo.size > 5 * 1024 * 1024) throw new Error('La imagen pesa más de 5 MB.');
      const ruta = `${carpeta}/${Date.now().toString(36)}-${L.id('img').slice(4)}.${ext}`;
      bien(await sb.storage.from('sitio').upload(ruta, cuerpo, { contentType: tipo, cacheControl: '31536000' }));
      return sb.storage.from('sitio').getPublicUrl(ruta).data.publicUrl;
    }
  };
})();
