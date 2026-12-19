/* CreaPlástica CAD · fichas de ayuda de cada herramienta (3D, 2D y barra superior)
   Al pasar el ratón (o al mantener el dedo en una pantalla táctil) aparece una tarjeta
   con el grupo, el nombre, qué hace, cómo se usa, su tecla y una idea para clase. */
(function () {
  'use strict';
  // [grupo, nombre, qué hace, cómo se usa, tecla, en clase]
  const T3 = {
    select: ['Selección', 'Seleccionar', 'Elige piezas para cambiarlas, moverlas o combinarlas.', 'Clic en una pieza. Con Mayús o Ctrl añades más piezas. Arrastra en el fondo para girar la vista, con el botón derecho para desplazarla y con la rueda para acercar.', 'Esc', 'Arriba eliges si seleccionas la pieza entera, una cara, una arista o un vértice.'],
    erase: ['Selección', 'Borrar', 'Elimina la pieza o la cota en la que haces clic.', 'Clic en lo que quieras borrar. Con una pieza seleccionada también vale la tecla Supr. Si te equivocas, Ctrl+Z la recupera.', 'Supr', ''],
    paint: ['Selección', 'Pintar', 'Da color o material a las piezas.', 'Elige un color o un material en el panel de la derecha y haz clic en las piezas que quieras pintar.', '', 'Útil para distinguir las piezas de un conjunto o para explicar qué parte se une a cuál.'],
    line: ['Dibujo', 'Línea', 'Dibuja una forma plana uniendo puntos con segmentos rectos.', 'Clic punto a punto sobre el suelo o sobre una cara. Escribe una longitud y pulsa Intro para avanzar esa medida hacia donde apunta el ratón. Clic en el primer punto para cerrar la forma.', 'L', 'Una forma cerrada se convierte en cara y luego se levanta con Empujar y tirar.'],
    free: ['Dibujo', 'Mano alzada', 'Dibuja una forma libre, como con un lápiz.', 'Mantén pulsado y dibuja sobre el suelo o sobre una cara. Al soltar, la forma se cierra sola.', '', 'Para siluetas orgánicas que después se extruyen, como una hoja o una nube.'],
    bez: ['Dibujo', 'Curva Bézier', 'Dibuja curvas suaves controladas por nodos, como la pluma de un programa de diseño.', 'Clic para poner nodos. Si arrastras al hacer clic, la curva se dobla. Intro, doble clic o clic en el primer nodo para cerrar.', '', 'Con pocos nodos salen curvas más limpias que con muchos.'],
    rect: ['Dibujo', 'Rectángulo', 'Dibuja un rectángulo plano.', 'Clic en una esquina y clic en la esquina opuesta, o escribe ancho;fondo y pulsa Intro.', '', 'Sobre una cara sirve para hacer un hueco o un saliente con Empujar y tirar.'],
    circle: ['Dibujo', 'Círculo', 'Dibuja un círculo plano.', 'Clic en el centro y clic para el radio, o escribe el radio y pulsa Intro.', '', 'Un círculo sobre una cara y Empujar hacia dentro hace un agujero.'],
    poly: ['Dibujo', 'Polígono', 'Dibuja un polígono regular.', 'Clic en el centro y clic para el radio, o escribe radio;lados y pulsa Intro.', '', 'El radio es el de la circunferencia circunscrita, la que pasa por los vértices.'],
    txt: ['Dibujo', 'Texto 3D', 'Escribe letras con volumen.', 'Clic en el suelo o en una cara y escribe el texto en el panel. Allí cambias la altura de letra y el grosor.', '', 'Para placas, llaveros o rótulos que se imprimen en 3D.'],
    box: ['Sólidos', 'Prisma', 'Crea un prisma rectangular.', 'Clic en el suelo para colocarlo. Con la pieza seleccionada escribe ancho;fondo;alto y pulsa Intro.', '', 'La base de muchas piezas. Después se le restan o suman otras.'],
    cyl: ['Sólidos', 'Cilindro', 'Crea un cilindro.', 'Clic en el suelo y escribe radio;altura en Medidas.', '', 'Restado a otra pieza hace un taladro.'],
    cone: ['Sólidos', 'Cono', 'Crea un cono.', 'Clic en el suelo y escribe radio;altura en Medidas.', '', 'Con Desarrollo ves su sector circular para construirlo en papel.'],
    pyr: ['Sólidos', 'Pirámide', 'Crea una pirámide regular.', 'Clic en el suelo y escribe lado;altura;lados en Medidas.', '', 'Cambia el número de lados y mira cómo se acerca a un cono.'],
    hex: ['Sólidos', 'Prisma hexagonal', 'Crea un prisma de base hexagonal.', 'Clic en el suelo y escribe lado;altura en Medidas.', '', 'Como una tuerca o un lápiz.'],
    sph: ['Sólidos', 'Esfera', 'Crea una esfera.', 'Clic en el suelo y escribe el radio en Medidas.', '', ''],
    move: ['Modificar', 'Mover', 'Cambia de sitio lo seleccionado.', 'Arrastra una flecha para moverlo en un eje o un cuadrado para moverlo en un plano. Para una posición exacta escribe X;Y;Z y pulsa Intro.', 'M', 'El eje rojo es X, el verde es Y y el azul es Z, la altura.'],
    rotate: ['Modificar', 'Girar', 'Gira lo seleccionado.', 'Arrastra uno de los anillos. El azul gira sobre el suelo. Para un giro exacto escribe los grados y pulsa Intro.', 'R', 'Gira de 15 en 15 grados si está activado Ajustar a la rejilla.'],
    scale: ['Modificar', 'Escalar', 'Cambia el tamaño de lo seleccionado.', 'Arrastra un cubo para estirar en un eje o el centro para agrandar o reducir entero. Las medidas se actualizan en el panel.', 'S', ''],
    push: ['Modificar', 'Empujar y tirar', 'Levanta una cara plana o la hunde.', 'Arrastra la cara, o haz clic en ella y escribe la nueva medida. Hacia dentro hace huecos.', 'P', 'Así se pasa de un dibujo plano a un volumen, como al levantar una planta.'],
    tape: ['Medir', 'Medir', 'Mide la distancia entre dos puntos.', 'Clic en dos puntos. Se enganchan a vértices, puntos medios y centros.', 'T', ''],
    dim: ['Medir', 'Cota', 'Pone una cota en el modelo.', 'Clic en dos puntos y un tercer clic para separar la línea de cota de la pieza.', 'D', 'Las cotas salen también en el plano de vistas.']
  };
  const A3 = {
    array: ['Modificar', 'Copias', 'Repite lo seleccionado en fila o en círculo.', 'Selecciona la pieza y en el panel elige cuántas copias, la separación o el ángulo.', '', 'En círculo salen ruedas, flores o columnatas.'],
    mirror: ['Modificar', 'Simetría', 'Crea la pieza reflejada respecto a un plano.', 'Selecciona la pieza y en el panel elige el plano de simetría.', '', 'Modela solo media pieza y completa la otra mitad.'],
    floor: ['Modificar', 'Apoyar en el suelo', 'Baja o sube lo seleccionado hasta que su punto más bajo toque el suelo.', 'Selecciona una o varias piezas y pulsa el botón.', '', 'Muy útil después de girar una pieza.'],
    xtaper: ['Modificar', 'Extrusión cónica o con giro', 'Levanta una forma plana estrechando o ensanchando la tapa, o girándola mientras sube.', 'Selecciona una forma plana, pulsa el botón y escribe la altura, el tamaño de la tapa y el giro. Con la tapa al 0 % acaba en punta.', '', 'Así salen troncos de pirámide, columnas salomónicas o tornillos.'],
    sweep: ['Modificar', 'Barrido', 'Hace que un perfil recorra un camino y deja el volumen a su paso.', 'Selecciona la forma que hace de perfil, pulsa el botón y haz clic en la forma que hace de camino. Elige si el camino es cerrado o abierto.', '', 'Un círculo recorriendo un rectángulo da un marco; recorriendo una curva, una tubería.'],
    loft: ['Modificar', 'Solevado', 'Crea un volumen que pasa de una sección a otra.', 'Dibuja dos formas planas a distinta altura o en sitios distintos. Selecciona una, pulsa el botón y haz clic en la otra.', '', 'De un cuadrado abajo a un círculo arriba sale la boca de una botella o una lámpara.'],
    arrpath: ['Modificar', 'Matriz a lo largo de un camino', 'Reparte copias de una pieza sobre un camino, a la misma distancia.', 'Selecciona la pieza, pulsa el botón y haz clic en la forma que hace de camino. Elige el número de copias y si giran siguiendo el camino.', '', 'Para farolas en una calle, eslabones o una valla curva.'],
    walk: ['Vista', 'Caminar', 'Recorre el modelo a la altura de los ojos, como en un videojuego.', 'Flechas para avanzar y girar, A y D para ir de lado, Mayús para correr y arrastra para mirar. Esc o Salir para volver.', '', 'Para enseñar una maqueta o un espacio desde dentro.'],
    union: ['Combinar', 'Unir', 'Junta dos piezas en una sola.', 'Selecciona la primera pieza, pulsa Unir y haz clic en la segunda.', '', 'Como pegar dos piezas de plastilina.'],
    sub: ['Combinar', 'Restar', 'Quita a una pieza el volumen de otra.', 'Selecciona la pieza que se queda, pulsa Restar y haz clic en la que quieres quitar.', '', 'Así se hacen agujeros, ranuras y vaciados.'],
    int: ['Combinar', 'Intersección', 'Deja solo la parte común de dos piezas.', 'Selecciona una pieza, pulsa Intersección y haz clic en la otra.', '', 'Prueba con un cubo y una esfera del mismo tamaño.'],
    sec: ['Medir y documentar', 'Sección', 'Corta la vista con un plano para ver el interior.', 'Elige el eje del plano y muévelo. La parte cortada se rellena en teja, como el rayado de una sección.', '', 'Igual que un corte en Dibujo Técnico.'],
    plan: ['Medir y documentar', 'Plano de vistas', 'Saca alzado, planta y perfil con aristas ocultas, perspectivas y corte.', 'Pulsa el botón y elige la hoja. Puedes acotar y descargar en PNG.', '', 'Compara las vistas con las que dibujaste a mano.'],
    unfold: ['Medir y documentar', 'Desarrollo', 'Despliega la pieza sobre el papel para recortarla y montarla.', 'Selecciona un prisma, una pirámide, un cilindro, un cono o una pieza extruida y pulsa el botón. Descárgalo o imprímelo a escala 1:1.', '', 'Las pestañas sirven para pegar las caras.'],
    replay: ['Medir y documentar', 'Ver la construcción', 'Repite paso a paso cómo se ha construido el modelo.', 'Pulsa el botón y usa reproducir, pausa, paso a paso y la velocidad.', '', 'Para explicar en la pizarra cómo se ha modelado una pieza.'],
    fit: ['Vista', 'Encuadrar', 'Ajusta la vista para que se vea todo el modelo.', 'Pulsa el botón o la tecla F.', 'F', ''],
    iso: ['Vista', 'Isométrica', 'Pone la vista en perspectiva isométrica.', 'Pulsa el botón.', '', ''],
    front: ['Vista', 'Alzado', 'Mira la pieza de frente.', 'Pulsa el botón.', '', ''],
    top: ['Vista', 'Planta', 'Mira la pieza desde arriba.', 'Pulsa el botón.', '', ''],
    left: ['Vista', 'Perfil', 'Mira la pieza desde la izquierda.', 'Pulsa el botón.', '', '']
  };
  const SM = {
    obj: ['Seleccionar', 'Pieza', 'Al hacer clic se elige la pieza entera.', '', '', ''],
    face: ['Seleccionar', 'Cara', 'Al hacer clic se elige una cara, para moverla o empujarla.', '', '', ''],
    edge: ['Seleccionar', 'Arista', 'Al hacer clic se elige una arista, para moverla o redondearla.', '', '', ''],
    vert: ['Seleccionar', 'Vértice', 'Al hacer clic se elige un vértice, para moverlo.', '', '', '']
  };
  const HD = {
    bNew: ['Archivo', 'Nuevo', 'Empieza un modelo vacío.', 'Lo que no hayas guardado se pierde.', '', ''],
    bOpen: ['Archivo', 'Abrir un modelo', 'Abre un archivo guardado de CreaPlástica CAD.', '', '', ''],
    bSave: ['Archivo', 'Guardar en el ordenador', 'Descarga el modelo en un archivo para abrirlo otro día o en otro ordenador.', '', '', ''],
    bPng: ['Archivo', 'Captura en PNG', 'Guarda una imagen de lo que se ve en pantalla.', '', '', 'Para la memoria del proyecto o para la lámina.'],
    bImp: ['Archivo', 'Importar', 'Trae un modelo hecho en otro programa.', 'Elige un archivo STL, OBJ o GLB.', '', ''],
    bExp: ['Archivo', 'Exportar', 'Descarga el modelo para otros programas.', 'STL para la impresora 3D, OBJ para Blender, GLB con colores, vídeo de la pieza girando y realidad aumentada.', '', ''],
    bEnt: ['Archivo', 'Entregar', 'Envía tu trabajo al profesor o profesora.', 'Elige qué entregas, escribe tu nombre y tu grupo y pulsa Enviar.', '', ''],
    bLib: ['Archivo', 'Mis modelos', 'Guarda modelos en este navegador y abre la galería de la clase.', '', '', ''],
    bUndo: ['Edición', 'Deshacer', 'Vuelve un paso atrás.', '', 'Ctrl+Z', ''],
    bRedo: ['Edición', 'Rehacer', 'Recupera el paso que has deshecho.', '', 'Ctrl+Y', ''],
    bProj: ['Vista', 'Cónica o paralela', 'Cambia entre perspectiva cónica, como la ve el ojo, y paralela, sin puntos de fuga.', '', '', 'La paralela es la de las axonometrías.'],
    bSec: ['Vista', 'Sección', 'Corta la vista con un plano para ver el interior.', '', '', ''],
    bPlan: ['Vista', 'Plano de vistas', 'Saca alzado, planta y perfil con aristas ocultas.', '', '', ''],
    bPanel: ['Vista', 'Panel', 'Muestra u oculta el panel de la derecha para tener más espacio.', '', '', ''],
    bStudio: ['Studio Crea', 'Studio Crea', 'Vuelve a la portada de Studio Crea, con todas sus herramientas.', '', '', ''],
    bStuLib: ['Studio Crea', 'Biblioteca', 'Abre los trabajos que has guardado en cualquier herramienta del Studio.', '', '', ''],
    bStuSave: ['Studio Crea', 'Guardar en la biblioteca', 'Guarda el modelo para abrirlo en Sculpt, Moldes o VR.', '', 'Ctrl+Mayús+S', ''],
    bStuVR: ['Studio Crea', 'Enviar a VR', 'Abre la pieza en CreaPlástica VR para verla en una sala de exposición.', '', '', ''],
    bPrec: ['Modelado', 'Modo preciso', 'Sólidos exactos con un árbol de pasos que se puede editar, como en un programa profesional.', 'Redondeos, chaflanes, vaciados, agujeros y archivos STEP.', '', 'Para 1.º de Bachillerato y Escuelas de Arte.']
  };
  const VW = {
    iso: ['Vista', 'Isométrica', 'Pone la vista en perspectiva isométrica.', '', '', ''],
    front: ['Vista', 'Alzado', 'Mira la pieza de frente.', '', '', ''],
    top: ['Vista', 'Planta', 'Mira la pieza desde arriba.', '', '', ''],
    left: ['Vista', 'Perfil izquierdo', 'Mira la pieza desde la izquierda.', '', '', '']
  };
  const MD = {
    '2d': ['Modo', 'Dibujo 2D', 'Mesa de dibujo técnico con regla, compás, escuadra y cartabón.', '', '', ''],
    '3d': ['Modo', 'Modelado 3D', 'Crea piezas en volumen.', '', '', '']
  };
  const T2 = {
    pt: ['Dibujo', 'Punto', 'Marca un punto, por ejemplo un dato del ejercicio o una intersección.', 'Clic donde quieras el punto.', '', ''],
    seg: ['Dibujo', 'Segmento', 'Un tramo recto entre dos puntos.', 'Clic en el primer punto y en el segundo. Para una medida exacta escribe longitud o longitud;ángulo y pulsa Intro.', '', ''],
    line: ['Dibujo', 'Recta', 'Una recta definida por dos puntos. Se dibuja hasta los márgenes de la lámina.', 'Clic en dos puntos por los que pasa.', '', 'Para trazar auxiliares que luego cortan a otras líneas.'],
    pl: ['Dibujo', 'Polilínea', 'Varios segmentos seguidos.', 'Clic en cada vértice. Doble clic o Intro para terminar, o clic en el primero para cerrar.', '', ''],
    rect: ['Dibujo', 'Rectángulo', 'Un rectángulo dado por dos esquinas.', 'Clic en una esquina y en la opuesta, o escribe ancho;alto.', '', ''],
    poly: ['Dibujo', 'Polígono regular', 'Un polígono de lados iguales.', 'Clic en el centro y en un vértice. El número de lados se elige en el panel.', '', 'Compáralo con la construcción con compás de la sección de Trazados.'],
    bez: ['Dibujo', 'Curva Bézier', 'Curvas suaves con nodos y tiradores, como la pluma de un programa de diseño.', 'Clic para poner nodos y arrastra para curvar.', '', ''],
    txt: ['Dibujo', 'Texto', 'Escribe un rótulo o una letra en el dibujo.', 'Escribe el texto en el panel y haz clic donde quieras ponerlo.', '', 'Para nombrar puntos o rellenar el cajetín.'],
    circ: ['Compás', 'Circunferencia con compás', 'Traza una circunferencia como con el compás.', 'Clic en el centro y en un punto de la circunferencia, o escribe el radio. Con la tecla M mantienes la abertura.', 'M', 'Con la misma abertura desde dos puntos sale la mediatriz.'],
    arc: ['Compás', 'Arco con compás', 'Traza un trozo de circunferencia.', 'Clic en el centro, en el punto de inicio y en el final.', 'M', 'Los arcos que se cortan dan los puntos de las construcciones.'],
    par: ['Escuadra y cartabón', 'Paralela', 'Traza una paralela, como deslizando la escuadra sobre el cartabón.', 'Clic en la recta de referencia y en el punto por el que pasa. En el panel eliges si sale como segmento, que acaba donde marques, o como recta hasta los márgenes, y si va a una distancia exacta.', '', ''],
    perp: ['Escuadra y cartabón', 'Perpendicular', 'Traza una perpendicular, como girando la escuadra.', 'Clic en la recta de referencia y en el punto por el que pasa. Como segmento, un clic más marca dónde acaba.', '', ''],
    polyL: ['Dibujo', 'Polígono dado el lado', 'Construye un polígono regular a partir de uno de sus lados.', 'Clic en los dos extremos del lado. Sale hacia la izquierda, yendo del primer punto al segundo. Los lados se eligen en el panel.', '', 'Es el ejercicio clásico de construir el pentágono o el hexágono conocido el lado.'],
    ell: ['Dibujo', 'Elipse por sus ejes', 'Dibuja una elipse a partir de su centro y de sus dos semiejes.', 'Clic en el centro, en el extremo del eje mayor y en un punto que marque la mitad del eje menor.', '', 'Compárala con la elipse por haces proyectivos o por afinidad.'],
    c3: ['Compás', 'Circunferencia por tres puntos', 'Traza la única circunferencia que pasa por tres puntos.', 'Clic en los tres puntos.', '', 'Su centro es el punto donde se cortan las mediatrices de los lados del triángulo. Es la circunscrita.'],
    a3: ['Compás', 'Arco por tres puntos', 'Traza un arco que empieza en un punto, pasa por otro y acaba en un tercero.', 'Clic en el inicio, en un punto intermedio y en el final.', '', ''],
    div: ['Escuadra y cartabón', 'Dividir en partes iguales', 'Marca los puntos que dividen un segmento en partes iguales.', 'Pon el número de partes en el panel y haz clic en el segmento.', '', 'A mano se hace con el teorema de Tales, trazando paralelas con escuadra y cartabón.'],
    off: ['Modificar', 'Equidistancia', 'Hace una copia paralela de un trazo a una distancia, por dentro o por fuera.', 'Clic en un segmento, una recta, una circunferencia o un arco y luego hacia el lado de la copia. Con una distancia en el panel sale exacta.', '', 'Para el grosor de una pieza, un marco o el contorno de una letra.'],
    brk: ['Modificar', 'Partir', 'Corta un segmento o un arco en dos por el punto donde haces clic.', 'Clic sobre el trazo en el punto exacto. Se engancha a intersecciones y puntos medios.', '', 'Después puedes borrar o cambiar de tipo de línea solo una de las partes.'],
    arrR: ['Modificar', 'Matriz rectangular', 'Repite lo seleccionado en filas y columnas.', 'Selecciona trazos con la flecha, pon en el panel filas, columnas y separaciones, y haz clic en la lámina.', '', 'Para redes modulares, embaldosados y estructuras repetitivas.'],
    sel: ['Modificar', 'Seleccionar', 'Elige trazos para cambiarles el tipo de línea, moverlos o borrarlos.', 'Clic en un trazo o arrastra un recuadro. De izquierda a derecha coge lo que queda entero dentro y de derecha a izquierda todo lo que toca.', '', ''],
    trim: ['Modificar', 'Recortar', 'Borra el trozo de una línea que sobra hasta donde la corta otra.', 'Clic en el trozo que quieres quitar.', '', 'Como borrar con la goma lo que sobra de una construcción.'],
    extend: ['Modificar', 'Alargar', 'Prolonga una línea hasta la siguiente que encuentra.', 'Clic cerca del extremo que quieres alargar.', '', ''],
    fil: ['Modificar', 'Empalme', 'Une dos líneas con un arco tangente.', 'Pon el radio en el panel y haz clic en los dos segmentos que se cortan.', '', 'Es un enlace de tangencias hecho al momento.'],
    cha: ['Modificar', 'Chaflán', 'Corta una esquina con un tramo recto.', 'Pon la distancia en el panel y haz clic en los dos segmentos que se cortan.', '', ''],
    mov: ['Modificar', 'Mover', 'Cambia de sitio lo seleccionado.', 'Con los trazos seleccionados, clic en el punto de base y en el destino.', '', ''],
    cop: ['Modificar', 'Copiar', 'Hace una copia de lo seleccionado.', 'Con los trazos seleccionados, clic en el punto de base y en el destino de la copia.', '', ''],
    rot: ['Modificar', 'Girar', 'Gira lo seleccionado alrededor de un centro.', 'Con los trazos seleccionados, clic en el centro de giro. El ángulo se pone en el panel.', '', 'Es un giro de las transformaciones geométricas.'],
    sca: ['Modificar', 'Escalar', 'Agranda o reduce lo seleccionado desde un centro.', 'Con los trazos seleccionados, clic en el centro. La razón se pone en el panel, por ejemplo 2 o 0,5.', '', 'Es una homotecia.'],
    mir: ['Modificar', 'Simetría', 'Refleja lo seleccionado respecto a un eje.', 'Con los trazos seleccionados, clic en dos puntos del eje de simetría.', '', 'Simetría axial, como en un logotipo.'],
    arr: ['Modificar', 'Matriz polar', 'Repite lo seleccionado girando alrededor de un centro.', 'Con los trazos seleccionados, clic en el centro. El número de copias se pone en el panel.', '', 'Para rosetones y estrellas.'],
    del: ['Modificar', 'Borrar', 'Elimina trazos.', 'Clic en un trazo, o arrastra un recuadro para borrar varios.', 'Supr', ''],
    dimL: ['Acotar y rayar', 'Cota lineal', 'Acota la distancia entre dos puntos.', 'Clic en los dos puntos y otro clic para separar la cota.', '', 'Las cotas van en milímetros y sin unidad.'],
    dimR: ['Acotar y rayar', 'Cota de radio', 'Acota el radio de un arco o una circunferencia.', 'Clic en el arco.', '', 'Lleva delante la letra R.'],
    dimD: ['Acotar y rayar', 'Cota de diámetro', 'Acota el diámetro de una circunferencia.', 'Clic en una circunferencia.', '', 'Lleva delante el símbolo Ø.'],
    hat: ['Acotar y rayar', 'Rayado', 'Rellena una zona cerrada con líneas a 45 grados.', 'Clic dentro de la zona.', '', 'Así se marcan las partes cortadas en una sección.'],
    fill: ['Acotar y rayar', 'Relleno de color', 'Colorea una zona cerrada.', 'Elige un color y haz clic dentro de la zona.', '', ''],
    meas: ['Medir y vista', 'Escalímetro', 'Mide una distancia real según la escala del dibujo.', 'Clic en dos puntos.', '', ''],
    pan: ['Medir y vista', 'Mover la vista', 'Desplaza el papel sin cambiar el dibujo.', 'Arrastra con el ratón. La rueda acerca y aleja.', '', '']
  };

  const css = `#cpHelp{position:fixed;z-index:200;max-width:330px;background:#1F2433;color:#fff;border-radius:12px;padding:12px 14px 12px;box-shadow:0 14px 34px rgba(0,0,0,.32);font:400 13px/1.45 Inter,system-ui,sans-serif;pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .15s,transform .15s}
#cpHelp.on{opacity:1;transform:none}#cpHelp .g{font:700 10.5px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#D8B04A}
#cpHelp .n{display:flex;align-items:center;gap:8px;font:600 15px Lexend,Inter,sans-serif;margin:2px 0 6px}#cpHelp kbd{font:600 11px Inter,sans-serif;background:#3a415c;border:1px solid #545c80;border-radius:5px;padding:1px 6px;color:#F3D98C}
#cpHelp p{margin:0 0 6px}#cpHelp .c{color:#C9D2E3}#cpHelp .e{margin:0;padding-top:6px;border-top:1px solid #3a415c;color:#F3D98C;font-size:12.5px}
#cpKeys{position:fixed;left:50%;bottom:72px;transform:translateX(-50%);z-index:150;display:flex;gap:10px;pointer-events:none}
#cpKeys span{min-width:56px;padding:12px 16px;border-radius:14px;background:rgba(31,36,51,.9);color:#fff;font:700 24px Lexend,Inter,sans-serif;text-align:center;border:3px solid #D8B04A;box-shadow:0 8px 20px rgba(0,0,0,.3)}
@media (prefers-reduced-motion:reduce){#cpHelp{transition:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'cpHelp'; box.setAttribute('role', 'tooltip'); box.hidden = true; document.body.appendChild(box);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  function entry(el) {
    if (!el || !el.closest) return null;
    let b;
    if ((b = el.closest('#tools [data-tool]'))) return [b, T3[b.dataset.tool]];
    if ((b = el.closest('[data-act]'))) return [b, A3[b.dataset.act]];
    if ((b = el.closest('[data-sm]'))) return [b, SM[b.dataset.sm]];
    if ((b = el.closest('[data-view]'))) return [b, VW[b.dataset.view]];
    if ((b = el.closest('#m2d [data-m]'))) return [b, MD[b.dataset.m]];
    if ((b = el.closest('#c2tools [data-t]'))) return [b, T2[b.dataset.t]];
    if ((b = el.closest('header [id]'))) { const d = HD[b.id]; if (d) return [b, d]; }
    return null;
  }
  function html(d) {
    return `<div class="g">${esc(d[0])}</div><div class="n">${esc(d[1])}${d[4] ? `<kbd>${esc(d[4])}</kbd>` : ''}</div><p>${esc(d[2])}</p>${d[3] ? `<p class="c">${esc(d[3])}</p>` : ''}${d[5] ? `<p class="e">${esc(d[5])}</p>` : ''}`;
  }
  let timer = null, cur = null;
  function show(b, d) {
    cur = b; box.innerHTML = html(d); box.hidden = false;
    const r = b.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, W = innerWidth, H = innerHeight;
    let x, y;
    if (r.top < 70 && !b.closest('#tools,#c2tools')) { x = r.left + r.width / 2 - w / 2; y = r.bottom + 10; }
    else if (r.left > W / 2) { x = r.left - w - 12; y = r.top + r.height / 2 - h / 2; }
    else { x = r.right + 12; y = r.top + r.height / 2 - h / 2; }
    x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(8, Math.min(H - h - 8, y));
    box.style.left = x + 'px'; box.style.top = y + 'px';
    requestAnimationFrame(() => box.classList.add('on'));
  }
  function hide() { clearTimeout(timer); cur = null; box.classList.remove('on'); box.hidden = true; }
  // las fichas sustituyen a los títulos nativos, que se quedan como nombre accesible
  function tidy(b) { if (b.title) { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title); b.removeAttribute('title'); } }
  document.addEventListener('mouseover', e => {
    const x = entry(e.target); if (!x || !x[1]) { if (cur && !(e.target.closest && e.target.closest('#cpHelp'))) hide(); return; }
    const [b, d] = x; if (b === cur) return; tidy(b); clearTimeout(timer);
    timer = setTimeout(() => show(b, d), cur ? 60 : 380);
  });
  document.addEventListener('mouseout', e => { if (cur && (!e.relatedTarget || !cur.contains(e.relatedTarget))) { clearTimeout(timer); setTimeout(() => { if (cur && !cur.matches(':hover')) hide(); }, 80); } });
  ['pointerdown', 'wheel', 'keydown'].forEach(t => addEventListener(t, ev => { if (ev.type === 'pointerdown' && ev.pointerType === 'touch') return; hide(); }, true));
  // pantalla táctil: dejar el dedo medio segundo muestra la ficha
  let lp = null;
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const x = entry(e.target); if (!x || !x[1]) return; lp = setTimeout(() => { tidy(x[0]); show(x[0], x[1]); setTimeout(hide, 4500); }, 550); }, true);
  addEventListener('pointerup', () => clearTimeout(lp), true); addEventListener('pointercancel', () => clearTimeout(lp), true);
  // quitar la etiqueta corta antigua de la barra de herramientas
  const old = document.getElementById('tip'); if (old) old.remove();

  // ---------- teclas en pantalla, para enseñar en el proyector ----------
  const KN = {Control: 'Ctrl', Shift: 'Mayús', Alt: 'Alt', Meta: '⌘', Escape: 'Esc', Delete: 'Supr', Backspace: '⌫', Enter: 'Intro', ' ': 'Espacio', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Tab: 'Tab'};
  const kb = document.createElement('div'); kb.id = 'cpKeys'; kb.hidden = true; kb.setAttribute('aria-hidden', 'true'); document.body.appendChild(kb);
  let kOn = false, kT = null; try { kOn = localStorage.getItem('cp3d.keys') === '1'; } catch (e) {}
  function keyShow(e) {
    if (!kOn) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && !(e.ctrlKey || e.metaKey) && !KN[e.key]) return;
    const parts = []; if (e.ctrlKey && e.key !== 'Control') parts.push('Ctrl'); if (e.metaKey && e.key !== 'Meta') parts.push('⌘'); if (e.altKey && e.key !== 'Alt') parts.push('Alt'); if (e.shiftKey && e.key !== 'Shift' && e.key.length > 1) parts.push('Mayús');
    parts.push(KN[e.key] || (e.key.length === 1 ? e.key.toUpperCase() : e.key));
    kb.innerHTML = parts.map(p => `<span>${esc(p)}</span>`).join(''); kb.hidden = false; clearTimeout(kT); kT = setTimeout(() => { kb.hidden = true; }, 1400);
  }
  addEventListener('keydown', keyShow, true);
  window.CPAyuda = {
    teclas(on) { kOn = !!on; try { localStorage.setItem('cp3d.keys', on ? '1' : '0'); } catch (e) {} if (!on) kb.hidden = true; },
    teclasOn: () => kOn
  };
})();
