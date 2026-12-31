/* ============================================================
   Contenido con el que arranca el sitio.
   Se usa mientras no haya nada publicado en la base de datos y
   como punto de partida del administrador. Después de publicar
   por primera vez, manda lo que esté en la base.
   ============================================================ */
(function () {
  const L = window.LMA;
  const pal = (id, nombre, v) => { const k = ['fondo', 'superficie', 'linea', 'tinta', 'suave', 'marca', 'sobre-marca', 'acento', 'sec', 'c1', 'c2', 'c3']; return { id, nombre, colores: Object.fromEntries(k.map((x, i) => [x, v[i]])) }; };
  // La primera es la que ganó en la evaluación de diciembre de 2026
  L.PALETAS = [
    pal('amapola', 'Amapola y rosa', ['#FBF3EC', '#FFFAF6', '#E9CFC4', '#3B1F16', '#6B4A40', '#3B1F16', '#FFF5EF', '#F6C1CC', '#F2A08F', '#D8452E', '#7A2414', '#8FA67E']),
    pal('leemialma', 'Lee mi alma', ['#F5ECE4', '#FBF7F2', '#DECBBB', '#4F0607', '#73403A', '#520F52', '#F5ECE4', '#D3E25C', '#FFB1C7', '#D6671F', '#3868B9', '#62A994']),
    pal('fable', 'Bosque, cielo y mostaza', ['#F7F4EE', '#FFFFFF', '#DDD5C6', '#1D1512', '#4A403B', '#064C37', '#F7F4EE', '#43A1D7', '#F2C14E', '#B8461B', '#1B5E8C', '#C8D94A']),
    pal('bosque', 'Bosque profundo', ['#EFEBE1', '#FBFAF5', '#CFC7B5', '#123B36', '#3E5E59', '#1F5C55', '#EFEBE1', '#C8D94A', '#E8762B', '#B4501A', '#123B36', '#C8D94A']),
    pal('lila', 'Morado y lila', ['#F7F3EC', '#FFFDF8', '#D9CCF0', '#2B1848', '#5C4A78', '#4B2E7A', '#F7F3EC', '#C8D94A', '#E8762B', '#6A3B9C', '#2B1848', '#E4DBF5'])
  ];
  // La paleta de la marca nueva (marca/paleta-Leemialma.pdf). Se elige en Marca → Paletas.
  L.PALETA_MARCA = Object.assign(pal('marca-lma', 'Marca Lee mi alma', ['#F6F0E3', '#FFFDF8', '#E2D6C0', '#552C0E', '#7A5238', '#552C0E', '#F6F0E3', '#83C994', '#ECC45D', '#D97861', '#C6ACD8', '#ABD03A']),
    { muestras: ['#83C994', '#ABD03A', '#552C0E', '#F6F0E3', '#D97861', '#C6ACD8', '#ECC45D'].map((color, i) => ({ id: 'm' + (i + 1), color })) });

  L.CLUBES = [
    { id: 'literatura', nombre: 'Literatura', largo: 'Club de literatura', texto: 'Novela, cuento y crónica para conversar sin prisa y sin examen.', modalidad: 'Grupos presenciales y virtuales', color: 'c1', pagina: 'club-literatura', orden: 1, visible: true },
    { id: 'ingles', nombre: 'En inglés', largo: 'Club de lectura en inglés', texto: 'Leemos y conversamos en inglés, cada quien a su ritmo.', modalidad: 'Grupos presenciales y virtuales', color: 'c2', pagina: 'club-ingles', orden: 2, visible: true },
    { id: 'ecologico', nombre: 'Ecológico', largo: 'Club de lectura ecológico', texto: 'Plantas, animales y el planeta: libros para mirar distinto lo que nos rodea.', modalidad: 'Encuentros presenciales', color: 'c3', pagina: 'club-ecologico', orden: 3, visible: true }
  ];
  const lib = (id, titulo, autor, tono, forma, sinopsis) => ({ id, titulo, autor, sinopsis: sinopsis || '', dato: '', portada: '', arte: { tono, forma } });
  L.LIBROS = [
    lib('sangre-en-el-ojo', 'Sangre en el ojo', 'Lina Meruane', 0, 'ojo', 'Una escritora pierde la vista de un momento a otro y tiene que aprender a moverse, amar y mandar desde la penumbra.'),
    lib('my-friends', 'My Friends', 'Fredrik Backman', 3, 'dos', 'Un cuadro famoso guarda la historia de unos adolescentes que se salvaron entre ellos un verano junto al mar.'),
    lib('tu-mente-bajo-los-efectos-de-las-plantas', 'Tu mente bajo los efectos de las plantas', 'Michael Pollan', 1, 'sol', 'Opio, cafeína y mescalina: tres sustancias vegetales para pensar qué les pedimos a las plantas y qué hacen ellas con nosotros.'),
    lib('la-confesion-de-la-leona', 'La confesión de la leona', 'Mia Couto', 2, 'rayas', 'Unas leonas atacan una aldea de Mozambique. La cacería va mostrando otra violencia, la que viven las mujeres del lugar.'),
    lib('la-traicion-de-mi-lengua', 'La traición de mi lengua', 'Camila Sosa Villada', 4, 'rombo'),
    lib('el-planeta-inhospito', 'El planeta inhóspito', 'David Wallace-Wells', 6, 'luna', 'Un recorrido por lo que puede traer el calentamiento global: calor, hambre, mares que suben y decisiones que todavía están en nuestras manos.'),
    lib('la-conducta-de-los-pajaros', 'La conducta de los pájaros', 'Jennifer Ackerman', 7, 'aves', 'Cómo hablan, juegan, engañan y crían las aves, contado desde lo que la ciencia ha descubierto en los últimos años.'),
    lib('walden', 'Walden', 'Henry David Thoreau', 1, 'hoja', 'Thoreau se va a vivir a una cabaña junto a una laguna para averiguar qué es lo esencial.'),
    lib('better-than-the-movies', 'Better than the Movies', 'Lynn Painter', 5, 'dos', 'Una adolescente que ama las comedias románticas le pide ayuda a su vecino para conquistar a otro. No sale como en las películas.')
  ];
  const lec = (libro, club, estado) => ({ libro, club, estado, cuando: '' });
  L.LECTURAS = [
    lec('sangre-en-el-ojo', 'literatura', 'leyendo'), lec('my-friends', 'ingles', 'leyendo'), lec('tu-mente-bajo-los-efectos-de-las-plantas', 'ecologico', 'leyendo'),
    lec('la-confesion-de-la-leona', 'literatura', 'leido'), lec('la-traicion-de-mi-lengua', 'literatura', 'leido'), lec('el-planeta-inhospito', 'ecologico', 'leido'),
    lec('la-conducta-de-los-pajaros', 'ecologico', 'leido'), lec('walden', 'ecologico', 'leido'), lec('better-than-the-movies', 'ingles', 'leido')
  ];

  L.POLITICA_ENCUESTAS = 'Si votas en una encuesta, guardamos tus respuestas. Algunas encuestas piden además tu nombre, tu número de cédula, tu celular o el día en que prefieres reunirte. La cédula sirve para que cada persona vote una sola vez: solo la ve el equipo y no se publica. Si después creas tu cuenta, tu voto queda guardado en ella.';

  L.POLITICA_MATRICULA = 'Si te matriculas en un club, guardamos el grupo y los meses en que participas, y si pagaste, cómo y cuánto. El equipo también puede guardar notas para organizar los grupos. Solo las ve el equipo.';

  L.POLITICA_LIBROS = 'Si usas Mis libros, guardamos los libros que marcas, tus calificaciones y tus reseñas. Tu lista es privada mientras no decidas abrirla; si la abres, la ven otras personas con cuenta. Las reseñas son públicas y salen con tu nombre y la inicial de tu apellido. Tus calificaciones y lo que dices que te hizo sentir cada libro también cuentan, sin tu nombre, para los promedios. Si reportas una reseña, guardamos que lo hiciste y por qué; solo lo ve el equipo. Puedes editar o borrar tus libros y tus reseñas cuando quieras, y si se borra tu cuenta, se borran también.';

  const politica = `Esta página cuenta qué hacemos con los datos que nos dejas. Es la versión inicial y la iremos completando a medida que crezca el sitio.

## Quién guarda tus datos
Lee mi alma, comunidad de clubes de lectura en Medellín, Colombia.

## Qué guardamos
Si te unes a la comunidad: tu nombre, tu correo, los temas que te gusta leer, la fecha en que te uniste y el texto que autorizaste. Para evitar abusos del formulario, guardamos por un día una huella cifrada de la dirección desde la que se envía.

Si creas una cuenta, guardamos tus nombres y apellidos, tu correo, tu celular, tu dirección y tu fecha de nacimiento. También la fecha en que la creaste y la de tu última entrada. Tu contraseña se guarda cifrada y nadie del equipo puede verla.

Si entras con Google, recibimos tu nombre, tu correo y tu foto de perfil. Nunca recibimos tu contraseña de Google.

${L.POLITICA_ENCUESTAS}

${L.POLITICA_MATRICULA}

${L.POLITICA_LIBROS}

## Para qué los usamos
- Escribirte sobre los clubes, los libros y los encuentros.
- Confirmar tu correo y dejarte entrar a tu cuenta.
- Contactarte por los clubes en los que participes, hacerte envíos y celebrar tu cumpleaños.
- Conocer qué le interesa leer a la comunidad.

No vendemos tus datos ni se los entregamos a otras personas para que te hagan publicidad. La información se guarda en Supabase, el servicio donde está nuestra base de datos, y los correos del sitio se envían con Resend.

## Tus derechos
Según la Ley 1581 de 2012, puedes conocer, actualizar, corregir o pedir que borremos tus datos, y retirar tu autorización cuando quieras. También puedes presentar una queja ante la Superintendencia de Industria y Comercio.

Para cualquiera de estas cosas, escríbenos por Instagram a [@leemialma](https://www.instagram.com/leemialma/).

Vigente desde diciembre de 2026.`;

  L.docInicial = () => {
    const B = L.nuevoBloque;
    // Identificadores fijos: el contenido inicial es igual en todas las visitas
    const pagina = (slug, titulo, bloques, fija) => ({ slug, titulo, fija: !!fija, bloques: bloques.map((b, i) => Object.assign(b, { id: `${slug}-${i + 1}` })) });
    const club = (c) => pagina(c.pagina, c.largo, [
      B('club-cabecera', { club: c.id }), B('leyendo', { club: c.id, titulo: 'Ahora estamos leyendo' }, { variante: 'fichas' }),
      B('texto', { titulo: 'Cómo funciona', texto: 'Los clubes van por ciclos de un mes. En cada ciclo leemos un libro y nos encontramos cada semana, en grupo, a conversar lo que llevamos.\n\nCada mes pueden entrar personas nuevas. No hace falta haber leído mucho ni saber de crítica literaria: basta con las ganas de leer y de escuchar.' }, { variante: 'lado', fondo: 'superficie' }),
      B('leidos', { club: c.id, titulo: 'Lo que ya leímos' }), B('unete')
    ]);
    const oculto = (b) => Object.assign(b, { visible: false });
    return {
      version: 7,
      marca: { nombre: 'Lee mi alma', descripcion: 'Comunidad de clubes de lectura en Medellín: literatura, libros en inglés y lecturas ecológicas.', instagram: 'leemialma', whatsapp: '', biblioteca: [], icono: L.copiar(L.ICONOS[2]), logos: { principal: { cual: 'completo', cualMovil: '', tinta: 'auto', letras: '', coma: '', modo: 'logo', alto: 60, altoMovil: 48 }, pie: { cual: '', cualMovil: '', tinta: 'auto', letras: '', coma: '', alto: 96, altoMovil: 76 }, icono: { url: '' } } },
      apariencia: { paleta: 'amapola', titulares: 'fraunces', esquinas: 'suaves' },
      paletas: L.copiar([L.PALETA_MARCA, ...L.PALETAS]),
      menu: {
        estilo: L.copiar(L.MENU_ESTILO),
        tipo: 'superior', comportamiento: 'fijo', pestanas: true, boton: { texto: 'Haz parte', destino: 'pagina:haz-parte' }, ingresar: { visible: true, texto: 'Ingresar' },
        items: [
          { texto: 'Inicio', destino: 'pagina:inicio', icono: 'inicio', menu: false, pestana: true },
          { texto: 'Clubes', destino: 'bloque:clubes', icono: 'clubes', menu: true, pestana: true },
          { texto: 'Haz parte', destino: 'pagina:haz-parte', icono: 'mano', menu: false, pestana: true },
          { texto: 'Biblioteca', destino: 'pagina:biblioteca', icono: 'album', menu: true, pestana: true }
        ]
      },
      estilos: [],
      paginas: [
        pagina('inicio', 'Inicio', [
          B('portada'), B('encuestas'), B('leyendo'), B('cifras', {}, { espacio: 'compacto' }), B('clubes'), B('unete'),
          B('leidos', { boton: 'Ver toda la biblioteca', destino: 'pagina:biblioteca' }), oculto(B('detras')), oculto(B('galeria')), B('app')
        ], true),
        pagina('biblioteca', 'Biblioteca', [B('biblioteca')], true),
        ...L.CLUBES.map(club),
        pagina('haz-parte', 'Haz parte de la comunidad', [B('haz-parte')], true),
        pagina('politica-de-datos', 'Política de datos', [B('texto', { titulo: 'Política de datos', texto: politica })], true)
      ],
      pie: Object.assign(B('pie'), { id: 'pie' })
    };
  };
})();
