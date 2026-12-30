/* Convierte un correo de Comunidad en HTML que se ve igual en Gmail, Outlook y el
   celular: tablas, estilos en cada etiqueta y letras que todos tienen.
   %%NOMBRE%%, %%PREFERENCIAS%% y %%BAJA%% los llena el servidor para cada persona. */
(function () {
  const L = window.LMA, SITIO = 'https://www.leemialma.com', C = (L.correo = {});
  C.COLORES = { verde: ['Verde', '#83C994'], lima: ['Lima', '#ABD03A'], coral: ['Coral', '#D97861'], lila: ['Lila', '#C6ACD8'], amarillo: ['Amarillo', '#ECC45D'] };
  C.nuevo = (firma) => ({ titulo: '', saludo: true, texto: '', imagen: '', boton: { texto: '', destino: '' }, firma: firma || '', color: 'verde' });
  const TINTA = '#552C0E', SUAVE = '#7A5B45', PAPEL = '#F6F0E3', SERIF = "Georgia,'Times New Roman',serif", SANS = "'Avenir Next',Avenir,'Century Gothic',Helvetica,Arial,sans-serif";
  // Las llaves y los %% que alguien escriba no se pueden confundir con los nuestros
  const esc = (t) => L.esc(String(t || '')).replace(/%%/g, '%&#37;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
  const conNombre = (t) => t.replace(/&#123;nombre&#125;/gi, '%%NOMBRE%%');
  const url = (u) => (/^(https?:\/\/|mailto:)/i.test(u) ? u : /^www\./i.test(u) ? 'https://' + u : '');
  const linea = (t) => conNombre(esc(t)).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, b) => { const u = url(b); return u ? `<a href="${u}" style="color:${TINTA};text-decoration:underline">${a}</a>` : a; }).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
  const partes = (t) => String(t || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const cuerpo = (t) => partes(t).map((p) => (/^## /.test(p) ? `<h2 style="margin:28px 0 10px;font:normal 22px/1.25 ${SERIF};color:${TINTA}">${linea(p.slice(3))}</h2>`
    : /^- /.test(p) ? `<ul style="margin:0 0 18px;padding:0 0 0 22px">${p.split('\n').map((l) => `<li style="margin:0 0 6px">${linea(l.replace(/^- /, ''))}</li>`).join('')}</ul>` : `<p style="margin:0 0 18px">${linea(p)}</p>`)).join('');
  // Un destino del sitio («pagina:album») pasa a ser una dirección completa
  C.enlace = (destino, doc) => { const h = L.href(destino, { doc, pagina: { bloques: [] }, encuestas: [] }) || ''; return h.startsWith('#') ? SITIO + '/' + h : url(h); };

  C.html = (c, doc) => {
    const d = Object.assign(C.nuevo(), c.doc), b = d.boton || {}, ir = b.texto && C.enlace(b.destino, doc), img = /^https:\/\//.test(d.imagen) || /^http:\/\/localhost/.test(d.imagen) ? d.imagen : '', color = (C.COLORES[d.color] || C.COLORES.verde)[1], ig = (doc.marca || {}).instagram;
    const pie = (t, h) => `<a href="${h}" style="color:${SUAVE};text-decoration:underline">${t}</a>`;
    return `<!DOCTYPE html><html lang="es" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(c.asunto)}</title><style>@media (max-width:600px){.hoja{padding:30px 24px 32px!important}.fuera{padding:24px 10px 32px!important}}</style></head>
<body style="margin:0;padding:0;background:${PAPEL}">${c.vista ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.vista)}${'&#8199;&#847; '.repeat(40)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAPEL}" style="background:${PAPEL}"><tr><td class="fuera" align="center" style="padding:36px 16px 44px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px">
<tr><td align="center" style="padding:0 0 26px"><a href="${SITIO}" style="text-decoration:none"><img src="${SITIO}/assets/correo/logo.png" width="118" height="87" alt="Lee mi alma" style="display:block;border:0;font:normal 26px ${SERIF};color:${TINTA}"></a></td></tr>
<tr><td bgcolor="${color}" style="background:${color};height:10px;line-height:10px;font-size:0;border-radius:16px 16px 0 0">&nbsp;</td></tr>
${img ? `<tr><td bgcolor="#FFFFFF" style="background:#FFFFFF"><img src="${L.esc(img)}" width="580" alt="${esc(d.alt)}" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ''}
<tr><td class="hoja" bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:0 0 16px 16px;padding:42px 48px 44px;font:normal 17px/1.65 ${SERIF};color:${TINTA}">
${d.titulo ? `<h1 style="margin:0 0 24px;font:normal 32px/1.18 ${SERIF};letter-spacing:-.3px;color:${TINTA}">${linea(d.titulo)}</h1>` : ''}${d.saludo ? '<p style="margin:0 0 18px">Hola, %%NOMBRE%%:</p>' : ''}${cuerpo(d.texto)}
${ir ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 28px"><tr><td bgcolor="${TINTA}" style="background:${TINTA};border-radius:30px"><a href="${L.esc(ir)}" style="display:inline-block;padding:14px 28px;font:bold 16px/1.2 ${SANS};color:#FFFFFF;text-decoration:none;border-radius:30px">${esc(b.texto)}</a></td></tr></table>` : ''}${d.firma ? `<p style="margin:26px 0 0;font-style:italic">${linea(d.firma)}</p>` : ''}
</td></tr>
<tr><td align="center" style="padding:26px 20px 0;font:normal 13px/1.7 ${SANS};color:${SUAVE}">${c.tipo === 'personal' ? 'Te escribe el equipo de Lee mi alma.' : c.tipo === 'avisos' ? 'Recibes este aviso porque estás en uno de nuestros clubes.' : 'Recibes este correo porque haces parte de la comunidad Lee mi alma.'}<br>${pie('www.leemialma.com', SITIO)}${ig ? ` &nbsp;·&nbsp; ${pie('Instagram', 'https://www.instagram.com/' + encodeURIComponent(ig) + '/')}` : ''}<br>${pie('Elegir qué correos recibo', '%%PREFERENCIAS%%')}${c.tipo === 'personal' ? '' : ` &nbsp;·&nbsp; ${pie('No recibir ninguno', '%%BAJA%%')}`}</td></tr>
</table></td></tr></table></body></html>`;
  };
  // La versión sin diseño, para los programas que no muestran HTML
  C.texto = (c, doc) => {
    const d = Object.assign(C.nuevo(), c.doc), b = d.boton || {}, ir = b.texto && C.enlace(b.destino, doc);
    const llano = (t) => String(t || '').replace(/\{nombre\}/gi, '\u0001').replace(/%%/g, '%').replace(/\{\{/g, '{ {').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)').replace(/\*\*?([^*]+)\*\*?/g, '$1').replace(/^## /gm, '').replace(/\u0001/g, '%%NOMBRE%%');
    return [llano(d.titulo), d.saludo && 'Hola, %%NOMBRE%%:', llano(d.texto), ir && `${b.texto}: ${ir}`, llano(d.firma), '—', 'Lee mi alma · ' + SITIO, 'Elegir qué correos recibo: %%PREFERENCIAS%%', c.tipo !== 'personal' && 'No recibir ninguno: %%BAJA%%'].filter(Boolean).join('\n\n');
  };
  C.muestra = (html) => html.replaceAll(SITIO + '/assets/', new URL('../assets/', location.href).href).replaceAll('%%NOMBRE%%', 'Ana').replace(/%%(PREFERENCIAS|BAJA)%%/g, '#');
})();
