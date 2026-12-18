/* =====================================================
   DARUBALL — preguntas.js
   Banco de retos PLC. BORRADOR: revisar con los socios.

   Cómo añadir una pregunta: copia un bloque { ... },
   pégalo al final (separado por una coma) y cambia el texto.

   - tema:        aparece en la etiqueta (ST010 / TEMA)
   - pregunta:    el enunciado
   - opciones:    de 2 a 4 respuestas
   - correcta:    posición de la respuesta buena, EMPEZANDO EN 0
                  (0 = la primera, 1 = la segunda...)
   - explicacion: se muestra después de responder

   El juego baraja las opciones, así que puedes poner
   siempre la correcta la primera (correcta: 0).
===================================================== */

const PREGUNTAS = [
    {
        tema: 'Temporizadores',
        pregunta: 'Un TON tiene un preset de 5 s. Su entrada se activa 3 s y luego cae. ¿Qué hace la salida?',
        opciones: [
            'No llega a activarse y el tiempo vuelve a cero',
            'Se activa a los 3 s',
            'Se activa 2 s después de que caiga la entrada',
            'Se queda activada hasta un reset'
        ],
        correcta: 0,
        explicacion: 'El TON solo activa la salida si la entrada se mantiene a 1 durante todo el preset. Si cae antes, el tiempo se reinicia.'
    },
    {
        tema: 'Temporizadores',
        pregunta: '¿Cómo se comporta un temporizador TOF?',
        opciones: [
            'La salida se activa al momento y tarda el preset en apagarse cuando cae la entrada',
            'Retrasa la activación de la salida',
            'Cuenta los pulsos de la entrada',
            'Genera una señal intermitente'
        ],
        correcta: 0,
        explicacion: 'El TOF retrasa la desconexión: la salida sigue a 1 durante el tiempo de preset después de que la entrada pase a 0.'
    },
    {
        tema: 'Ladder',
        pregunta: 'En ladder, un contacto normalmente cerrado ( -|/|- ) deja pasar la señal cuando su variable está…',
        opciones: ['A 0', 'A 1', 'En flanco de subida', 'Siempre, sea cual sea su valor'],
        correcta: 0,
        explicacion: 'El contacto NC "conduce" mientras la variable es FALSE y se abre cuando pasa a TRUE.'
    },
    {
        tema: 'Ladder',
        pregunta: 'Dos contactos en serie en un mismo escalón equivalen a una función…',
        opciones: ['AND', 'OR', 'XOR', 'NOT'],
        correcta: 0,
        explicacion: 'En serie tienen que cerrarse los dos para que pase la señal: AND. En paralelo basta con uno: OR.'
    },
    {
        tema: 'Ladder',
        pregunta: 'Para que un motor siga en marcha al soltar el pulsador de marcha, ¿qué se suele añadir?',
        opciones: [
            'Un contacto de la propia salida en paralelo con el pulsador de marcha',
            'Un segundo pulsador de marcha en serie',
            'Un temporizador TOF de 0 s',
            'Un contacto NC del pulsador de marcha'
        ],
        correcta: 0,
        explicacion: 'Es la autorretención (o enclavamiento): la salida se mantiene a sí misma. El paro va en serie para poder cortarla.'
    },
    {
        tema: 'Seguridad',
        pregunta: '¿Por qué la seta de emergencia se cablea con un contacto normalmente cerrado?',
        opciones: [
            'Si se corta un cable, la máquina se para: falla hacia el lado seguro',
            'Porque consume menos energía',
            'Porque el PLC la lee más rápido',
            'Es costumbre, no aporta nada'
        ],
        correcta: 0,
        explicacion: 'Con NC, un cable roto se ve igual que una seta pulsada y la máquina se detiene. Es el principio de fallo seguro.'
    },
    {
        tema: 'Seguridad',
        pregunta: 'Un operario cruza una cortina óptica de seguridad mientras el robot se mueve. ¿Qué debe pasar?',
        opciones: [
            'El movimiento peligroso se detiene de forma segura',
            'Suena un aviso, pero el ciclo continúa',
            'El PLC lo registra en el HMI y sigue',
            'Se reinicia el programa del PLC'
        ],
        correcta: 0,
        explicacion: 'La cortina protege el acceso a una zona peligrosa: al interrumpirse, el sistema de seguridad para el movimiento.'
    },
    {
        tema: 'Sensores',
        pregunta: 'Un sensor inductivo detecta…',
        opciones: [
            'Objetos metálicos cercanos',
            'Cualquier material, también plástico',
            'Solo objetos de color claro',
            'Cambios de temperatura'
        ],
        correcta: 0,
        explicacion: 'Los inductivos detectan metal. Para plásticos, cartón o líquidos se usan capacitivos u ópticos.'
    },
    {
        tema: 'Sensores',
        pregunta: 'Un sensor PNP de 24 V, cuando detecta…',
        opciones: [
            'Entrega +24 V a la entrada del PLC',
            'Conecta la entrada del PLC a 0 V',
            'Envía un mensaje por PROFINET',
            'Corta su propia alimentación'
        ],
        correcta: 0,
        explicacion: 'El PNP "da positivo" (source). El NPN hace lo contrario: conecta la entrada a 0 V (sink).'
    },
    {
        tema: 'Neumática',
        pregunta: '¿Para qué sirven los sensores magnéticos montados en un cilindro neumático?',
        opciones: [
            'Para saber si el vástago está avanzado o retraído',
            'Para medir la presión del aire',
            'Para mover el cilindro',
            'Para contar las piezas soldadas'
        ],
        correcta: 0,
        explicacion: 'Detectan el imán del émbolo. Así el PLC sabe en qué posición está el cilindro antes de seguir con la secuencia.'
    },
    {
        tema: 'Señales',
        pregunta: 'En una señal analógica 4–20 mA, ¿qué ventaja tiene que el mínimo sea 4 mA y no 0?',
        opciones: [
            'Se detecta un cable roto: 0 mA indica fallo',
            'El sensor consume menos',
            'Permite medir valores negativos',
            'Es más fácil de programar'
        ],
        correcta: 0,
        explicacion: 'Es el "cero vivo": el mínimo de la escala ya lleva corriente, así que 0 mA solo puede ser una avería.'
    },
    {
        tema: 'PLC',
        pregunta: '¿En qué orden trabaja un PLC en cada ciclo de scan?',
        opciones: [
            'Lee entradas, ejecuta el programa y escribe salidas',
            'Escribe salidas, lee entradas y ejecuta',
            'Ejecuta, lee entradas y escribe salidas',
            'Solo ejecuta cuando cambia una entrada'
        ],
        correcta: 0,
        explicacion: 'El PLC copia las entradas al inicio del ciclo, ejecuta el programa con esa foto y al final actualiza las salidas.'
    },
    {
        tema: 'PLC',
        pregunta: '¿Qué hace una detección de flanco ascendente (R_TRIG / P_TRIG)?',
        opciones: [
            'Da un pulso de un solo ciclo cuando la señal pasa de 0 a 1',
            'Mantiene la salida a 1 mientras la señal esté a 1',
            'Cuenta los flancos de bajada',
            'Retrasa la señal un ciclo'
        ],
        correcta: 0,
        explicacion: 'Sirve para hacer algo una sola vez por pulsación, por ejemplo sumar 1 a un contador de piezas.'
    },
    {
        tema: 'Normativa',
        pregunta: '¿Cuál de estos NO es un lenguaje de la norma IEC 61131-3?',
        opciones: ['Python', 'Ladder (LD)', 'Texto estructurado (ST)', 'Diagrama secuencial (SFC)'],
        correcta: 0,
        explicacion: 'IEC 61131-3 define LD, FBD, ST, SFC (y el antiguo IL). Python no forma parte de la norma.'
    },
    {
        tema: 'Datos',
        pregunta: '¿Cuántos bits tiene un WORD?',
        opciones: ['16', '8', '32', '64'],
        correcta: 0,
        explicacion: 'BYTE = 8 bits, WORD = 16, DWORD = 32 y LWORD = 64.'
    },
    {
        tema: 'Comunicaciones',
        pregunta: 'En una línea de automoción, el PLC suele hablar con robots y periferia descentralizada mediante…',
        opciones: [
            'Ethernet industrial, como PROFINET o EtherNet/IP',
            'Bluetooth',
            'La wifi de la oficina',
            'Cables USB'
        ],
        correcta: 0,
        explicacion: 'Las redes de Ethernet industrial son deterministas y robustas, por eso son el estándar en planta.'
    },
    {
        tema: 'Puesta en marcha',
        pregunta: '¿Qué es el commissioning de un proyecto?',
        opciones: [
            'La puesta en marcha: probar y ajustar la instalación en planta hasta que produce',
            'La venta del proyecto al cliente',
            'El diseño eléctrico en la oficina',
            'El mantenimiento anual'
        ],
        correcta: 0,
        explicacion: 'Es la fase en la que el programa se encuentra con la máquina real. Se aprende muchísimo.'
    },
    {
        tema: 'Puesta en marcha',
        pregunta: 'En una línea de automoción, ¿qué es el tiempo de ciclo de una estación?',
        opciones: [
            'Lo que tarda en completar su trabajo sobre una pieza',
            'El tiempo de scan del PLC',
            'Lo que dura un turno',
            'El tiempo hasta el próximo mantenimiento'
        ],
        correcta: 0,
        explicacion: 'Marca el ritmo de la línea: si una estación va más lenta de lo previsto, frena a todas las demás.'
    },
    {
        tema: 'HMI',
        pregunta: '¿Para qué sirve el HMI de una estación?',
        opciones: [
            'Para que el operario vea estados y alarmas y pueda dar órdenes',
            'Para alimentar los sensores',
            'Para sustituir al PLC',
            'Para conectar los robots a internet'
        ],
        correcta: 0,
        explicacion: 'El HMI es la pantalla de interfaz entre la persona y la máquina.'
    }
];
