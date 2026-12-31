/* Todo lo que el administrador lee y escribe en Supabase. */
(function () {
  const L = window.LMA, C = window.LMA_CONFIG, sb = C.clave && window.supabase ? window.supabase.createClient(C.url, C.clave) : null;
  const bien = (r) => {
    if (!r.error) return r.data;
    const c = r.error.code, m = r.error.message || '';
    if (c === 'PGRST202' || c === 'PGRST205' || c === '42P01') throw new Error('La base de datos todavía no está lista: falta correr 01-sitio.sql en Supabase.');
    if (c === '23503') throw new Error('No se puede borrar porque tiene matrículas. Quítalas primero.');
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
      const [b, c, l, x, p, n, k, s, g] = await Promise.all([
        sb.from('sitio_borrador').select('doc,version').eq('id', 1).single(), sb.from('clubes').select('*').order('orden'),
        sb.from('libros').select('*').order('creado', { ascending: false }).order('id'), sb.from('lecturas').select('*').order('orden'), sb.from('sitio_publicado').select('doc').eq('id', 1).single(), sb.from('encuestas').select('*').order('creado', { ascending: false }),
        sb.from('categorias').select('*').order('orden').order('nombre'), sb.from('estantes').select('*').order('orden'), sb.from('grupos').select('id,club,nombre,activo').order('orden')
      ]);
      const bor = bien(b);
      return { doc: L.completar(bor.doc), version: bor.version, nuevo: !bor.doc, publicado: JSON.stringify(bien(p).doc), clubes: bien(c), libros: bien(l), lecturas: bien(x), encuestas: n.error ? [] : n.data, sinEncuestas: !!n.error, categorias: k.error ? [] : k.data, estantes: s.error ? [] : s.data, gruposClub: g.error ? [] : g.data, sinBiblioteca: !!k.error };
    },
    guardar: async (doc, version) => bien(await sb.rpc('guardar_borrador', { p_doc: doc, p_version: version })),
    publicar: async (version) => bien(await sb.rpc('publicar_sitio', { p_version: version })),
    versiones: async () => bien(await sb.from('sitio_versiones').select('id,creado').order('id', { ascending: false })),
    version: async (id) => bien(await sb.from('sitio_versiones').select('doc').eq('id', id).single()).doc,
    poner: async (tabla, fila) => bien(await sb.from(tabla).upsert(fila)),
    quitar: async (tabla, filtro) => bien(await sb.from(tabla).delete().match(filtro)),
    // Personas, grupos, matrículas y listas, en una sola lectura
    async comunidad() {
      const r = await sb.rpc('comunidad');
      if (r.error && (r.error.code === 'PGRST202' || r.error.code === '42883')) throw new Error('Falta correr 10-comunidad.sql en Supabase. Los pasos están en GUIA-COMUNIDAD.md.');
      return bien(r);
    },
    async rpc(nombre, datos) {
      const r = await sb.rpc(nombre, datos);
      if (r.error && r.error.code === 'PGRST202') throw new Error('Falta correr en Supabase el archivo más reciente de la carpeta supabase.');
      return bien(r);
    },
    async correos() {
      const r = await sb.rpc('correos_equipo');
      if (r.error && (r.error.code === 'PGRST202' || r.error.code === '42883')) throw new Error('Falta correr 11-correos.sql en Supabase. Los pasos están en GUIA-CORREOS.md.');
      return bien(r);
    },
    correoHtml: async (id) => bien(await sb.from('correos').select('html').eq('id', id).single()).html,
    correoAjustes: async (a) => bien(await sb.from('correo_ajustes').update(a).eq('id', 1)),
    correo: (accion, datos) => L.adm.funcion('correos', accion, datos, 'GUIA-CORREOS.md'),
    matricula: async (id, cambios) => bien(await sb.from('matriculas').update(cambios).eq('id', id)),
    cuentas: async () => {
      const r = await sb.rpc('listar_personas');
      if (r.error && r.error.code === 'PGRST202') throw new Error('Falta correr 06-datos-y-superadmin.sql en Supabase.');
      return bien(r);
    },
    cuenta: (accion, datos) => L.adm.funcion('cuentas', accion, datos, 'GUIA-CUENTAS.md'),
    async funcion(nombre, accion, datos, guia) {
      const r = await sb.functions.invoke(nombre, { body: Object.assign({ accion }, datos) });
      if (!r.error) return r.data;
      const j = r.error.context && r.error.context.json ? await r.error.context.json().catch(() => null) : null;
      throw new Error((j && j.error) || `No encontramos la función «${nombre}» en Supabase. Los pasos están en ${guia}.`);
    },
    tablero: async (id) => bien(await sb.rpc('encuesta_tablero', { p_encuesta: id })),
    // Busca portadas en Open Library, una base libre. Devuelve hasta 8.
    async buscarPortadas(titulo, autor) {
      const q = new URLSearchParams({ title: titulo.split(':')[0].trim(), fields: 'title,author_name,cover_i', limit: '12' }), ap = String(autor || '').trim().split(/\s+/).pop(); if (ap) q.set('author', ap);
      let r; try { r = await fetch('https://openlibrary.org/search.json?' + q); if (!r.ok) throw 0; r = await r.json(); } catch (e) { throw new Error('Open Library no respondió. Inténtalo de nuevo en un momento.'); }
      return [...new Set((r.docs || []).map((d) => d.cover_i).filter((x) => x > 0))].slice(0, 8).map((x) => `https://covers.openlibrary.org/b/id/${x}-L.jpg`);
    },
    // Copia una portada de internet a nuestro almacenamiento, si ese sitio lo permite
    async copiarPortada(url) {
      const im = await new Promise((si, no) => { const i = new Image(), t = setTimeout(() => no(new Error('tarda')), 20000); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = () => { clearTimeout(t); si(i); }; i.onerror = () => { clearTimeout(t); no(new Error('no se deja')); }; i.src = url + (url.includes('?') ? '&' : '?') + 'copia=1'; });
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0);
      const b = await new Promise((si) => cv.toBlob(si, 'image/png')); return L.adm.subir(new File([b], 'portada.png', { type: 'image/png' }), 'portadas', 1100);
    },
    esNuestra: (url) => String(url || '').startsWith(C.url),
    contacto: async (id, cambios) => bien(await sb.from('contactos').update(cambios).eq('id', id)),

    /* Imágenes: SVG tal cual; las demás se reducen y pasan a WebP para que el sitio cargue rápido. */
    async subir(archivo, carpeta, maximo = 1600, formato = 'image/webp') {
      if (formato !== 'image/webp' && archivo.type === 'image/svg+xml') throw new Error('En los correos usa una foto JPG o PNG: los SVG no se ven.');
      if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(archivo.type)) throw new Error('Usa una imagen SVG, PNG, JPG o WebP. Las fotos HEIC del iPhone hay que pasarlas antes a JPG.');
      let cuerpo = archivo, ext = 'svg', tipo = archivo.type;
      if (archivo.type !== 'image/svg+xml') {
        const bm = await createImageBitmap(archivo).catch(() => { throw new Error('No pudimos leer esa imagen.'); });
        const k = Math.min(1, maximo / Math.max(bm.width, bm.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(bm.width * k)); cv.height = Math.max(1, Math.round(bm.height * k));
        const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; if (formato === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); } x.drawImage(bm, 0, 0, cv.width, cv.height);
        cuerpo = await new Promise((si) => cv.toBlob(si, formato, 0.86));
        if (!cuerpo) throw new Error('El navegador no pudo preparar la imagen.');
        tipo = cuerpo.type; ext = tipo === 'image/webp' ? 'webp' : tipo === 'image/jpeg' ? 'jpg' : 'png';
      }
      if (cuerpo.size > 5 * 1024 * 1024) throw new Error('La imagen pesa más de 5 MB.');
      const ruta = `${carpeta}/${Date.now().toString(36)}-${L.id('img').slice(4)}.${ext}`;
      bien(await sb.storage.from('sitio').upload(ruta, cuerpo, { contentType: tipo, cacheControl: '31536000' }));
      return sb.storage.from('sitio').getPublicUrl(ruta).data.publicUrl;
    }
  };
})();
