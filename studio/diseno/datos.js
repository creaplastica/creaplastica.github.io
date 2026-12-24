/* CreaStudio · Diseño · formatos, tipografías, lecciones, encargos y retos · Rubén López Fernández · CC BY-NC-SA 4.0 */
window.DISD = {
  FUENTES: [
    ['lexend', 'Lexend', 'Palo seco', 1], ['inter', 'Inter', 'Palo seco', 1], ['montserrat', 'Montserrat', 'Palo seco', 1], ['poppins', 'Poppins', 'Palo seco', 1],
    ['oswald', 'Oswald', 'Palo seco estrecha', 1], ['bebas-neue', 'Bebas Neue', 'Palo seco estrecha', 0], ['anton', 'Anton', 'Palo seco estrecha', 0], ['archivo-black', 'Archivo Black', 'Palo seco gruesa', 0],
    ['playfair-display', 'Playfair Display', 'Con serifa', 1], ['eb-garamond', 'EB Garamond', 'Con serifa', 1], ['lora', 'Lora', 'Con serifa', 1], ['dm-serif-display', 'DM Serif Display', 'Con serifa', 0], ['abril-fatface', 'Abril Fatface', 'Con serifa', 0], ['alfa-slab-one', 'Alfa Slab One', 'Egipcia', 0],
    ['caveat', 'Caveat', 'Manuscrita', 1], ['pacifico', 'Pacifico', 'Manuscrita', 0],
    ['righteous', 'Righteous', 'Fantasía', 0], ['bangers', 'Bangers', 'Fantasía', 0], ['space-mono', 'Space Mono', 'Ancho fijo', 1]
  ],
  FORMATOS: [
    ['Impresos', [['Cartel A3', 297, 420, 'mm'], ['Cartel A4', 210, 297, 'mm'], ['Folleto A5', 148, 210, 'mm'], ['Tarjeta de visita', 85, 55, 'mm'], ['Pegatina', 60, 60, 'mm'], ['Marcapáginas', 50, 180, 'mm']]],
    ['Marca y estampado', [['Logotipo', 100, 100, 'mm'], ['Camiseta', 280, 350, 'mm'], ['Módulo de estampado', 80, 80, 'mm']]],
    ['Pantalla', [['Publicación cuadrada', 1080, 1080, 'px'], ['Historia vertical', 1080, 1920, 'px'], ['Portada de vídeo', 1280, 720, 'px'], ['Presentación', 1920, 1080, 'px']]]
  ],
  PALETAS: [
    ['Cian, magenta y amarillo', ['#00AEEF', '#EC008C', '#FFF200', '#ED1C24', '#00A651', '#2E3192']],
    ['Neutros', ['#000000', '#343A56', '#6B7288', '#B4BAC8', '#EEF0F4', '#FFFFFF']],
    ['Cálidos', ['#7A1F1D', '#C0392B', '#E8743B', '#F2A541', '#F7D774', '#FFF3D6']],
    ['Fríos', ['#12355B', '#1F6F8B', '#3AA6B9', '#8FD3D1', '#5B79B3', '#E3F2F4']],
    ['Tierra', ['#3E2C23', '#7B4B2A', '#B5835A', '#D9B382', '#7A8450', '#F0E6D2']],
    ['Pastel', ['#F7C5CC', '#FADBB5', '#FBF1B8', '#C9E7CB', '#BFDDF0', '#D9CBEA']]
  ],
  LECCIONES: [
    {t: 'Primeros pasos. Formas y color', nivel: '1.º y 2.º ESO', pasos: ['Pulsa Nuevo y elige Publicación cuadrada.', 'Toma la herramienta Rectángulo y arrastra en la hoja. Con Mayús sale un cuadrado.', 'Con la herramienta Selección, la flecha, muévelo y tira de sus esquinas.', 'En el panel Diseño cambia el color del relleno y quita el trazo.', 'Dibuja una elipse encima y cambia el orden con el menú Objeto.', 'Pulsa Guardar.']},
    {t: 'Formas que se suman y se restan', nivel: '1.º y 2.º ESO', pasos: ['Dibuja un círculo con la elipse y la tecla Mayús.', 'Duplica con Ctrl D y mueve la copia un poco a la derecha.', 'Selecciona los dos arrastrando un recuadro alrededor.', 'Pulsa Restar en Operaciones con formas. Queda una luna.', 'Deshaz y prueba Unir, Intersecar y Excluir. Fíjate en qué parte se queda cada vez.']},
    {t: 'La pluma, rectas y curvas', nivel: '3.º y 4.º ESO', pasos: ['Toma la Pluma con la tecla P.', 'Haz clics sueltos. Cada clic pone un nodo de esquina y los une con rectas.', 'Ahora haz clic y arrastra sin soltar. Salen dos tiradores y la línea se curva.', 'Los tiradores marcan hacia dónde sale la curva y con cuánta fuerza.', 'Vuelve al primer nodo y haz clic para cerrar la forma. Con Intro la terminas abierta.', 'Pocos nodos y bien puestos dan curvas más limpias.']},
    {t: 'Editar nodos', nivel: '3.º y 4.º ESO', pasos: ['Toma la herramienta Nodos con la tecla N y pulsa una forma.', 'Arrastra un nodo. Después arrastra uno de sus tiradores.', 'Haz doble clic en un nodo para cambiarlo de esquina a suave.', 'Haz doble clic en la línea para añadir un nodo.', 'Con la tecla Supr se borra el nodo elegido.', 'Con Alt mueves un solo tirador y se forma un pico.']},
    {t: 'Un logotipo de dos formas', nivel: '3.º y 4.º ESO', pasos: ['Crea un documento Logotipo y activa la rejilla modular en el menú Ver.', 'Piensa una palabra que resuma la marca y busca una forma sencilla que la cuente.', 'Construye el símbolo con dos o tres formas y las operaciones Unir y Restar.', 'Añade el nombre con una sola tipografía.', 'Abre Probar mi marca. Si a 16 píxeles no se entiende, quita detalles.', 'Comprueba que funciona en una tinta y en negativo.']},
    {t: 'Texto que sigue una curva', nivel: '3.º y 4.º ESO', pasos: ['Dibuja una elipse o una línea con la pluma.', 'Escribe un texto con la herramienta Texto.', 'Selecciona los dos y elige Texto sobre trazado en el menú Trazado.', 'Cambia el tamaño y el espacio entre letras hasta que respire bien.']},
    {t: 'Una foto dentro de una forma', nivel: '1.º a 4.º ESO', pasos: ['Coloca una foto tuya o de uso libre con Archivo y Colocar imagen.', 'Dibuja encima la forma que hará de ventana.', 'Selecciona las dos y elige Recortar con la forma en el menú Objeto.', 'Con doble clic entras en el recorte y puedes mover la foto por dentro. Con Esc sales.', 'Prueba Dos tintas en los ajustes de imagen.']},
    {t: 'Mandalas y estampados', nivel: '1.º y 2.º ESO', pasos: ['Dibuja un pétalo con la pluma o con la forma Gota.', 'Elige Repetir en círculo en el menú Objeto y escribe 8 copias.', 'Agrupa el resultado con Ctrl G.', 'Usa Repetir en cuadrícula para hacer un estampado. Prueba el desplazamiento a medio salto.']},
    {t: 'Preparar un cartel para imprenta', nivel: '4.º ESO y Escuelas de Arte', pasos: ['Lleva el fondo unos milímetros fuera de la hoja por los cuatro lados.', 'Deja los textos a más de 5 mm del borde.', 'Abre la pestaña Revisar y corrige los avisos.', 'En Exportar elige PDF para imprenta. Añade 3 mm de sangrado y las marcas de corte.', 'Si solo tienes impresora A4, elige Cartel por partes.']}
  ],
  ENCARGOS: [
    {t: 'La marca de una librería', f: ['Logotipo', 100, 100, 'mm'], nivel: '3.º y 4.º ESO', b: 'La librería La Página abre en tu barrio. Quiere un símbolo sencillo que se reconozca en una bolsa, en un sello y en la pantalla del móvil.', r: ['El símbolo se entiende sin leer el nombre', 'Está hecho con formas simples', 'He probado la marca en pequeño y en negativo'], a: ['colores:2', 'texto', 'nodos:80']},
    {t: 'Cartel de la semana del libro', f: ['Cartel A3', 297, 420, 'mm'], nivel: '3.º y 4.º ESO', b: 'El instituto celebra la semana del libro. El cartel se verá en un pasillo, así que el título tiene que leerse a tres metros y la idea debe captarse de un vistazo.', r: ['Hay un solo centro de interés', 'Se ve claro qué se lee primero, segundo y tercero', 'Incluye fecha, lugar y quién lo organiza', 'He dejado espacio vacío para que respire'], a: ['texto', 'fuentes:2', 'margen', 'contraste']},
    {t: 'Señal para el aula de plástica', f: ['Pegatina', 100, 100, 'mm'], nivel: '1.º y 2.º ESO', b: 'Hacen falta señales que cualquiera entienda sin leer. Diseña una para el aula, como lavarse las manos, recoger el material o tirar el papel en su sitio.', r: ['No lleva palabras', 'La figura es una silueta sin detalles', 'Se entiende desde lejos'], a: ['colores:2', 'sintexto']},
    {t: 'Pegatina contra el desperdicio', f: ['Pegatina', 80, 80, 'mm'], nivel: '1.º y 2.º ESO', b: 'Una pegatina para la cafetería que anime a terminarse la comida o a llevarse lo que sobra. Tiene que caer simpática.', r: ['El mensaje es positivo', 'La frase tiene cinco palabras o menos'], a: ['texto', 'colores:4', 'margen']},
    {t: 'Estampado para una tela', f: ['Módulo de estampado', 80, 80, 'mm'], nivel: '1.º a 4.º ESO', b: 'Dibuja un motivo inspirado en una planta de tu zona y repítelo hasta llenar la hoja. Al mirar el conjunto no debería notarse dónde empieza cada módulo.', r: ['Parto de una planta real que he observado', 'Hay un ritmo claro', 'He probado dos formas de repetir'], a: ['colores:4', 'sintexto']},
    {t: 'Portada para un disco inventado', f: ['Publicación cuadrada', 1080, 1080, 'px'], nivel: '3.º y 4.º ESO', b: 'Inventa un grupo y su primer disco. La portada tiene que contar cómo suena usando color, forma y letra.', r: ['El color y la forma cuentan cómo suena la música', 'El título y el nombre del grupo no compiten entre sí', 'Se reconoce a tamaño pequeño'], a: ['texto', 'fuentes:2', 'contraste']}
  ],
  RETOS: [
    {t: 'La luna', p: 'Dos círculos y una resta.', max: 8, d: 'Usa la elipse y la operación Restar.'},
    {t: 'La hoja', p: 'La zona que comparten dos círculos.', max: 6, d: 'Usa la elipse y la operación Intersecar.'},
    {t: 'La nube', p: 'Varias formas unidas en una sola.', max: 26, d: 'Usa círculos, un rectángulo y la operación Unir.'},
    {t: 'La flor', p: 'Un pétalo que gira seis veces.', max: 30, d: 'Dibuja un pétalo y usa Repetir en círculo.'},
    {t: 'La llave', p: 'Un hueco, un anillo y dos dientes.', max: 34, d: 'Combina Unir y Restar.'},
    {t: 'La gota', p: 'Un pico arriba y una curva limpia.', max: 6, d: 'Con la pluma bastan cuatro nodos.'},
    {t: 'El corazón', p: 'Simetría con muy pocos nodos.', max: 8, d: 'Con la pluma. Los tiradores son tu mejor ayuda.'},
    {t: 'El pez', p: 'Curvas y picos en una misma forma.', max: 12, d: 'Con la pluma. Con Alt sacas un pico de una curva.'}
  ],
  ATAJOS: [['V', 'Selección'], ['N', 'Nodos'], ['P', 'Pluma'], ['B', 'Pincel'], ['L', 'Lápiz'], ['R', 'Rectángulo'], ['E', 'Elipse'], ['T', 'Texto'], ['I', 'Cuentagotas'], ['Espacio', 'Mover la vista mientras se mantiene'], ['Rueda', 'Acercar y alejar'], ['Ctrl Z', 'Deshacer'], ['Ctrl Mayús Z', 'Rehacer'], ['Ctrl C, Ctrl V', 'Copiar y pegar'], ['Ctrl D', 'Duplicar'], ['Ctrl G', 'Agrupar'], ['Ctrl Mayús G', 'Desagrupar'], ['Ctrl A', 'Seleccionar todo'], ['Tabulador', 'Pasar al objeto siguiente con el lienzo activo'], ['Flechas', 'Mover un poco. Con Mayús, diez veces más'], ['Mayús', 'Mantener proporción o ángulos exactos'], ['Alt', 'Dibujar desde el centro. Al arrastrar, dejar una copia'], ['Supr', 'Borrar'], ['Ctrl S', 'Guardar'], ['Esc', 'Terminar o salir']]
};
