/* =====================================================
   DARUBALL — game.js

   Índice:
   1. Configuración
   2. Canvas y tamaño de pantalla
   3. Estado de la partida
   4. Controles (tocar / teclado)
   5. Lógica: mover, saltar, obstáculos, choques
   6. Estaciones y preguntas
   7. Dibujo
   8. Sonido y vibración
   9. Pantallas (inicio / fin) y bucle principal
===================================================== */


/* =====================================================
   1. CONFIGURACIÓN
   Cambia estos números para ajustar la dificultad.
   Las distancias están en "unidades": 10 unidades = 1 metro.
===================================================== */

const CONFIG = {
    ALTO: 360,                 // alto "lógico" del juego (el ancho depende de la pantalla)
    SUELO: 296,                // altura (y) de la cinta
    RADIO: 13,                 // tamaño de la bola
    BOLA_X: 110,               // posición horizontal fija de la bola en pantalla

    GRAVEDAD: 2200,
    SALTO: 720,                // fuerza del salto
    CORTE_SALTO: 320,          // al soltar pronto, el salto se corta (salto corto)

    VEL_INICIAL: 280,
    VEL_MAXIMA: 540,
    ACELERACION: 0.025,        // cuánto sube la velocidad con la distancia

    DISTANCIA_ESTACION: 3000,  // una estación (pregunta) cada 300 m
    VIDAS: 3,
    INVULNERABLE: 1.5,         // segundos de parpadeo tras perder una vida
    PUNTOS_ACIERTO: 100
};

const COLORES = {
    negro: '#0b0b0b',
    blanco: '#f5f5f2',
    rojo: '#ED1E2B',
    gris: '#888888',
    linea: '#303030',
    cuadricula: '#151515',
    fabrica: '#262626'
};

const FUENTE_MONO = '"DM Mono", monospace';
const FUENTE_TITULO = 'Inter, Arial, sans-serif';


/* =====================================================
   2. CANVAS Y TAMAÑO DE PANTALLA
   Trabajamos siempre con un alto de 360 "unidades".
   En pantallas más anchas simplemente se ve más camino.
===================================================== */

const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');

let ANCHO = 640;   // ancho lógico (se recalcula)

function ajustarTamano() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);   // pantallas retina, sin pasarse
    const w = window.innerWidth;
    const h = window.innerHeight;
    const escala = h / CONFIG.ALTO;

    ANCHO = w / escala;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    // A partir de aquí dibujamos en unidades lógicas
    ctx.setTransform(escala * dpr, 0, 0, escala * dpr, 0, 0);
}

window.addEventListener('resize', ajustarTamano);
ajustarTamano();

// Móvil en vertical: pausamos (el CSS muestra "Gira el móvil")
const enVertical = window.matchMedia('(orientation: portrait) and (max-width: 820px)');


/* =====================================================
   3. ESTADO DE LA PARTIDA
===================================================== */

let estado = 'inicio';   // 'inicio' | 'jugando' | 'pregunta' | 'fin'
let juego = null;        // todo lo de la partida actual
let mazo = [];           // preguntas pendientes (sin repetir)
let estacionActual = null;

function nuevaPartida() {
    juego = {
        camara: 0,                 // cuánto hemos avanzado
        velocidad: CONFIG.VEL_INICIAL,
        bola: {
            y: CONFIG.SUELO - CONFIG.RADIO,
            vy: 0,
            enSuelo: true,
            angulo: 0
        },
        bufferSalto: 0,            // recuerda un toque un poquito antes de aterrizar
        coyote: 0,                 // permite saltar justo después de dejar el borde
        obstaculos: [],
        siguienteObstaculo: 500,
        estaciones: [],
        numEstacion: 0,
        vidas: CONFIG.VIDAS,
        aciertos: 0,
        respondidas: 0,
        invulnerable: 0,
        particulas: [],
        estela: []
    };
    crearEstacion();
}

function puntuacion() {
    return Math.floor(juego.camara / 10) + juego.aciertos * CONFIG.PUNTOS_ACIERTO;
}

function aleatorio(min, max) {
    return min + Math.random() * (max - min);
}

function barajar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [lista[i], lista[k]] = [lista[k], lista[i]];
    }
    return lista;
}


/* =====================================================
   4. CONTROLES
   Tocar/clic o Espacio = saltar. Mantener = salto más alto.
===================================================== */

function pulsar() {
    if (estado !== 'jugando') return;
    juego.bufferSalto = 0.12;
}

function soltar() {
    if (estado !== 'jugando') return;
    // Si sueltas mientras sube rápido, cortamos el salto
    if (juego.bola.vy < -CONFIG.CORTE_SALTO) juego.bola.vy = -CONFIG.CORTE_SALTO;
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pulsar(); });
window.addEventListener('pointerup', soltar);
window.addEventListener('pointercancel', soltar);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const TECLAS_SALTO = ['Space', 'ArrowUp', 'KeyW'];

window.addEventListener('keydown', (e) => {
    if (TECLAS_SALTO.includes(e.code)) {
        if (estado === 'jugando') e.preventDefault();
        if (!e.repeat) pulsar();
    }
    if (e.code === 'Enter' && (estado === 'inicio' || estado === 'fin')) empezar();
});

window.addEventListener('keyup', (e) => {
    if (TECLAS_SALTO.includes(e.code)) soltar();
});


/* =====================================================
   5. LÓGICA DEL JUEGO
===================================================== */

function actualizar(dt) {
    const j = juego;
    const b = j.bola;
    const R = CONFIG.RADIO;

    // --- Avanzar (cada vez más rápido) ---
    j.velocidad = Math.min(CONFIG.VEL_MAXIMA, CONFIG.VEL_INICIAL + j.camara * CONFIG.ACELERACION);
    j.camara += j.velocidad * dt;
    const xBola = j.camara + CONFIG.BOLA_X;   // posición de la bola en el "mundo"

    // --- Saltar ---
    j.bufferSalto -= dt;
    j.coyote = b.enSuelo ? 0.08 : j.coyote - dt;
    if (j.bufferSalto > 0 && j.coyote > 0) {
        b.vy = -CONFIG.SALTO;
        b.enSuelo = false;
        j.bufferSalto = 0;
        j.coyote = 0;
        sonar('salto');
    }

    // --- Gravedad ---
    const yAnterior = b.y;
    b.vy += CONFIG.GRAVEDAD * dt;
    b.y += b.vy * dt;

    // --- Suelo (si no hay un hueco debajo) ---
    const ySuelo = CONFIG.SUELO - R;
    if (!hayHueco(xBola) && b.y >= ySuelo && yAnterior <= ySuelo + 4) {
        b.y = ySuelo;
        b.vy = 0;
        b.enSuelo = true;
    } else {
        b.enSuelo = false;
    }

    // --- Caer por un hueco ---
    if (b.y > CONFIG.ALTO + 40) {
        perderVida('caida');
        b.y = ySuelo;
        b.vy = 0;
        if (estado !== 'jugando') return;
    }

    // La bola gira según lo que avanza
    b.angulo += (j.velocidad * dt) / R;

    // Estela
    j.estela.push({ x: xBola, y: b.y });
    if (j.estela.length > 7) j.estela.shift();

    // --- Choques ---
    if (j.invulnerable > 0) {
        j.invulnerable -= dt;
    } else {
        for (const o of j.obstaculos) {
            if (o.tipo === 'hueco') continue;
            if (choca(xBola, b.y, R - 2, rectangulo(o))) {
                perderVida('choque');
                break;
            }
        }
    }

    // --- Crear y borrar obstáculos ---
    generarObstaculos();
    j.obstaculos = j.obstaculos.filter((o) => o.x + o.w > j.camara - 60);

    // --- ¿Hemos llegado a la puerta de una estación? ---
    const est = j.estaciones[j.estaciones.length - 1];
    if (!est.abierta && xBola + R >= est.x - 6) {
        abrirPregunta(est);
    }
}


/* --- Obstáculos ---
   caja:     hay que saltarla
   hueco:    hay que saltarlo (si caes, pierdes una vida)
   colgante: pieza colgando: NO saltes (o salto muy corto)
*/
function generarObstaculos() {
    const j = juego;
    const D = CONFIG.DISTANCIA_ESTACION;

    while (j.siguienteObstaculo < j.camara + ANCHO + 100) {
        const x = j.siguienteObstaculo;

        // Dejamos espacio libre alrededor de cada estación
        const resto = x % D;
        if (resto < 220) { j.siguienteObstaculo = x - resto + 220; continue; }
        if (resto > D - 260) { j.siguienteObstaculo = x - resto + D + 220; continue; }

        const metros = x / 10;
        const r = Math.random();
        let o;

        if (metros > 60 && r < 0.22) {
            o = { tipo: 'hueco', x, w: aleatorio(55, 85) };
        } else if (metros > 120 && r < 0.38) {
            o = { tipo: 'colgante', x, w: 30 };
        } else if (metros > 80 && r < 0.52) {
            o = { tipo: 'caja', x, w: 30, h: 52, doble: true };
        } else {
            o = { tipo: 'caja', x, w: aleatorio(24, 34), h: aleatorio(22, 34) };
        }

        j.obstaculos.push(o);
        // Separación según la velocidad: siempre da tiempo a aterrizar
        j.siguienteObstaculo = x + o.w + aleatorio(j.velocidad * 0.85, j.velocidad * 1.7);
    }
}

function hayHueco(x) {
    return juego.obstaculos.some((o) => o.tipo === 'hueco' && x > o.x + 6 && x < o.x + o.w - 6);
}

// Rectángulo de choque de cada obstáculo
function rectangulo(o) {
    if (o.tipo === 'caja') {
        return { x: o.x, y: CONFIG.SUELO - o.h, w: o.w, h: o.h };
    }
    // colgante: llega hasta un poco por encima de la bola rodando
    return { x: o.x, y: 0, w: o.w, h: CONFIG.SUELO - CONFIG.RADIO * 2 - 12 };
}

// ¿Un círculo toca un rectángulo?
function choca(cx, cy, r, rect) {
    const px = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const py = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    return (cx - px) ** 2 + (cy - py) ** 2 < r * r;
}

function perderVida(motivo) {
    const j = juego;
    j.vidas--;
    j.invulnerable = CONFIG.INVULNERABLE;
    vibrar(motivo === 'pregunta' ? 60 : 140);

    if (motivo !== 'pregunta') {
        explosion(j.camara + CONFIG.BOLA_X, j.bola.y);
        sonar('golpe');
    }

    // Si has caído por un hueco, limpiamos la zona para que puedas seguir
    if (motivo === 'caida') {
        j.obstaculos = j.obstaculos.filter((o) => o.x + o.w < j.camara + 60 || o.x > j.camara + 420);
        j.estela = [];
    }

    // En las preguntas esperamos a que pulse "Continuar"
    if (j.vidas <= 0 && motivo !== 'pregunta') terminar();
}

function explosion(x, y) {
    for (let i = 0; i < 18; i++) {
        juego.particulas.push({
            x, y,
            vx: aleatorio(-220, 220),
            vy: aleatorio(-380, 60),
            vida: aleatorio(0.4, 0.8),
            color: i % 3 ? COLORES.rojo : COLORES.blanco
        });
    }
}

// Cosas que se animan aunque el juego esté en pausa
function actualizarEfectos(dt) {
    const j = juego;

    for (const p of j.particulas) {
        p.vy += 1400 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vida -= dt;
    }
    j.particulas = j.particulas.filter((p) => p.vida > 0);

    for (const e of j.estaciones) {
        if (e.abierta && e.apertura < 1) e.apertura = Math.min(1, e.apertura + dt * 2.5);
    }
    j.estaciones = j.estaciones.filter((e) => e.x > j.camara - 200 || !e.abierta);

    // En el inicio, la línea se mueve sola de fondo
    if (estado === 'inicio') {
        j.camara += 70 * dt;
        j.bola.angulo += (70 * dt) / CONFIG.RADIO;
    }
}


/* =====================================================
   6. ESTACIONES Y PREGUNTAS
===================================================== */

function crearEstacion() {
    juego.numEstacion++;
    juego.estaciones.push({
        x: juego.numEstacion * CONFIG.DISTANCIA_ESTACION,
        numero: juego.numEstacion,
        abierta: false,
        apertura: 0     // 0 = barrera bajada, 1 = subida
    });
}

// ST010, ST020, ST030... como en una línea real
function codigoEstacion(n) {
    return 'ST' + String(n * 10).padStart(3, '0');
}

function siguientePregunta() {
    if (mazo.length === 0) mazo = barajar([...PREGUNTAS]);
    return mazo.pop();
}

// Atajos a los elementos del HTML
const $ = (id) => document.getElementById(id);

function abrirPregunta(est) {
    estado = 'pregunta';
    estacionActual = est;
    const p = siguientePregunta();

    $('pregunta-etiqueta').textContent = codigoEstacion(est.numero) + ' / ' + p.tema;
    $('pregunta-texto').textContent = p.pregunta;
    $('feedback').hidden = true;

    // Barajamos las opciones recordando cuál es la buena
    const opciones = p.opciones.map((texto, i) => ({ texto, buena: i === p.correcta }));
    barajar(opciones);

    const contenedor = $('opciones');
    contenedor.innerHTML = '';
    opciones.forEach((op, i) => {
        const boton = document.createElement('button');
        boton.className = 'opcion';
        boton.innerHTML = '<span class="letra"></span><span class="texto"></span>';
        boton.querySelector('.letra').textContent = 'ABCD'[i];
        boton.querySelector('.texto').textContent = op.texto;
        boton.dataset.buena = op.buena;
        boton.addEventListener('click', () => responder(boton, p));
        contenedor.appendChild(boton);
    });

    sonar('estacion');
    mostrar('pantalla-pregunta');
}

function responder(botonPulsado, p) {
    const botones = [...$('opciones').children];
    const acierto = botonPulsado.dataset.buena === 'true';

    botones.forEach((b) => {
        b.disabled = true;
        if (b.dataset.buena === 'true') b.classList.add('correcta');
        else if (b === botonPulsado) b.classList.add('incorrecta');
        else b.classList.add('apagada');
    });

    juego.respondidas++;
    if (acierto) {
        juego.aciertos++;
        $('feedback-titulo').textContent = 'Correcto. +' + CONFIG.PUNTOS_ACIERTO;
        sonar('acierto');
    } else {
        perderVida('pregunta');
        $('feedback-titulo').textContent = 'Casi. Pierdes una vida.';
        sonar('fallo');
    }

    $('feedback-texto').textContent = p.explicacion;
    $('feedback').hidden = false;
    $('boton-continuar').focus();
}

$('boton-continuar').addEventListener('click', () => {
    ocultar('pantalla-pregunta');
    if (juego.vidas <= 0) {
        terminar();
        return;
    }
    estacionActual.abierta = true;
    crearEstacion();
    estado = 'jugando';
});


/* =====================================================
   7. DIBUJO
===================================================== */

// Número "aleatorio" pero siempre igual para el mismo n (decorado estable)
function hash(n) {
    const x = Math.sin(n * 127.1 + 31.7) * 43758.5453;
    return x - Math.floor(x);
}

function dibujar() {
    const j = juego;
    ctx.fillStyle = COLORES.negro;
    ctx.fillRect(0, 0, ANCHO, CONFIG.ALTO);

    dibujarCuadricula(j.camara);
    dibujarFabrica(j.camara);
    dibujarSuelo(j);
    dibujarEstaciones(j);
    dibujarObstaculos(j);
    dibujarBola(j);
    dibujarParticulas(j);

    if (estado === 'jugando' || estado === 'pregunta') dibujarHUD(j);
}

// Fondo tipo plano técnico
function dibujarCuadricula(cam) {
    const paso = 40;
    const desplazamiento = (cam * 0.25) % paso;
    ctx.strokeStyle = COLORES.cuadricula;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -desplazamiento; x < ANCHO; x += paso) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CONFIG.SUELO);
    }
    for (let y = paso; y < CONFIG.SUELO; y += paso) {
        ctx.moveTo(0, y);
        ctx.lineTo(ANCHO, y);
    }
    ctx.stroke();
}

// Siluetas de fábrica en línea fina (se mueven más lento: efecto profundidad)
function dibujarFabrica(cam) {
    const p = cam * 0.5;
    const modulo = 200;
    const base = CONFIG.SUELO;
    const primero = Math.floor(p / modulo) - 1;
    const ultimo = primero + Math.ceil(ANCHO / modulo) + 2;

    ctx.strokeStyle = COLORES.fabrica;
    ctx.lineWidth = 1.5;

    // Tubería que recorre toda la nave
    ctx.beginPath();
    ctx.moveTo(0, 64); ctx.lineTo(ANCHO, 64);
    ctx.moveTo(0, 72); ctx.lineTo(ANCHO, 72);
    ctx.stroke();

    for (let i = primero; i <= ultimo; i++) {
        const x = i * modulo - p;
        const h = hash(i);

        // Juntas de la tubería
        ctx.strokeRect(x + 4, 60, 8, 16);

        ctx.beginPath();
        if (h < 0.3) {
            // Armario eléctrico
            ctx.rect(x + 30, base - 124, 70, 124);
            ctx.moveTo(x + 65, base - 124); ctx.lineTo(x + 65, base);
            ctx.rect(x + 38, base - 114, 18, 10);
            ctx.rect(x + 74, base - 114, 18, 10);
            ctx.stroke();
            // Piloto rojo encendido
            ctx.fillStyle = 'rgba(237, 30, 43, .35)';
            ctx.fillRect(x + 42, base - 96, 4, 4);
        } else if (h < 0.6) {
            // Robot de soldadura
            ctx.rect(x + 40, base - 26, 46, 26);
            ctx.moveTo(x + 63, base - 26); ctx.lineTo(x + 76, base - 98);
            ctx.lineTo(x + 136, base - 118); ctx.lineTo(x + 148, base - 84);
            ctx.moveTo(x + 82, base - 98);
            ctx.arc(x + 76, base - 98, 6, 0, Math.PI * 2);
            ctx.moveTo(x + 142, base - 118);
            ctx.arc(x + 136, base - 118, 6, 0, Math.PI * 2);
            ctx.stroke();
        } else if (h < 0.85) {
            // Estantería con contenedores
            ctx.moveTo(x + 20, base); ctx.lineTo(x + 20, base - 150);
            ctx.moveTo(x + 150, base); ctx.lineTo(x + 150, base - 150);
            for (let k = 1; k <= 3; k++) {
                const y = base - k * 46;
                ctx.moveTo(x + 20, y); ctx.lineTo(x + 150, y);
                if (hash(i * 7 + k) > 0.35) ctx.rect(x + 34, y - 26, 40, 26);
                if (hash(i * 11 + k) > 0.45) ctx.rect(x + 92, y - 26, 40, 26);
            }
            ctx.stroke();
        } else {
            // Columna de la nave con señal
            ctx.rect(x + 80, 76, 14, base - 76);
            ctx.rect(x + 66, 120, 42, 24);
            ctx.stroke();
        }
    }
}

function dibujarSuelo(j) {
    const S = CONFIG.SUELO;

    ctx.fillStyle = '#111111';
    ctx.fillRect(0, S, ANCHO, CONFIG.ALTO - S);

    // Rodillos de la cinta transportadora
    const paso = 22;
    const desplazamiento = j.camara % paso;
    ctx.strokeStyle = COLORES.linea;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -desplazamiento; x < ANCHO + paso; x += paso) {
        ctx.moveTo(x + 5, S + 10);
        ctx.arc(x, S + 10, 5, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Línea de la cinta
    ctx.fillStyle = COLORES.blanco;
    ctx.fillRect(0, S, ANCHO, 2);

    // Marcas cada 100 m
    ctx.font = '500 9px ' + FUENTE_MONO;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    const primeraMarca = Math.floor(j.camara / 1000) * 1000;
    for (let m = primeraMarca; m < j.camara + ANCHO + 1000; m += 1000) {
        if (m <= 0) continue;
        const x = m - j.camara;
        ctx.fillStyle = COLORES.linea;
        ctx.fillRect(x, S + 20, 1, 12);
        ctx.fillStyle = COLORES.gris;
        ctx.fillText(m / 10 + ' M', x + 5, S + 23);
    }

    // Huecos en la cinta, con bordes rojos de aviso
    for (const o of j.obstaculos) {
        if (o.tipo !== 'hueco') continue;
        const x = o.x - j.camara;
        ctx.fillStyle = COLORES.negro;
        ctx.fillRect(x, S, o.w, CONFIG.ALTO - S);
        ctx.fillStyle = COLORES.rojo;
        ctx.fillRect(x - 3, S, 3, 16);
        ctx.fillRect(x + o.w, S, 3, 16);
    }
}

function dibujarObstaculos(j) {
    ctx.lineWidth = 1.5;
    for (const o of j.obstaculos) {
        const x = o.x - j.camara;
        if (x > ANCHO + 50 || x + o.w < -50) continue;

        if (o.tipo === 'caja') {
            const y = CONFIG.SUELO - o.h;
            ctx.fillStyle = COLORES.negro;
            ctx.fillRect(x, y, o.w, o.h);
            ctx.strokeStyle = COLORES.blanco;
            ctx.strokeRect(x, y, o.w, o.h);
            // Aspa de caja, estilo plano técnico
            ctx.strokeStyle = COLORES.gris;
            ctx.beginPath();
            if (o.doble) {
                const mitad = y + o.h / 2;
                ctx.moveTo(x, mitad); ctx.lineTo(x + o.w, mitad);
                ctx.moveTo(x, y); ctx.lineTo(x + o.w, mitad);
                ctx.moveTo(x, mitad); ctx.lineTo(x + o.w, CONFIG.SUELO);
            } else {
                ctx.moveTo(x, y); ctx.lineTo(x + o.w, CONFIG.SUELO);
                ctx.moveTo(x + o.w, y); ctx.lineTo(x, CONFIG.SUELO);
            }
            ctx.stroke();
        }

        if (o.tipo === 'colgante') {
            const abajo = rectangulo(o).h;
            const alto = 34;
            // Cable
            ctx.strokeStyle = COLORES.gris;
            ctx.beginPath();
            ctx.moveTo(x + o.w / 2, 0);
            ctx.lineTo(x + o.w / 2, abajo - alto);
            ctx.stroke();
            // Pieza
            ctx.fillStyle = COLORES.negro;
            ctx.fillRect(x, abajo - alto, o.w, alto);
            ctx.strokeStyle = COLORES.blanco;
            ctx.strokeRect(x, abajo - alto, o.w, alto);
            // Luz roja de aviso
            ctx.fillStyle = COLORES.rojo;
            ctx.fillRect(x + o.w / 2 - 4, abajo - 6, 8, 3);
        }
    }
}

function dibujarEstaciones(j) {
    const S = CONFIG.SUELO;
    const tiempo = performance.now() / 1000;

    for (const e of j.estaciones) {
        const x = e.x - j.camara;
        if (x > ANCHO + 80 || x < -80) continue;

        const altoPuerta = 124;
        const ancho = 46;

        // Pórtico
        ctx.fillStyle = COLORES.blanco;
        ctx.fillRect(x - 3, S - altoPuerta, 4, altoPuerta);
        ctx.fillRect(x + ancho, S - altoPuerta, 4, altoPuerta);
        ctx.fillRect(x - 3, S - altoPuerta - 4, ancho + 7, 4);

        // Barrera roja: sube al abrirse
        const subida = e.apertura * (altoPuerta - 10);
        ctx.fillStyle = COLORES.rojo;
        ctx.fillRect(x + 3, S - altoPuerta + 2, 6, altoPuerta - 2 - subida);

        // Luz: parpadea si está cerrada
        const encendida = !e.abierta && Math.floor(tiempo * 3) % 2 === 0;
        ctx.fillStyle = e.abierta ? COLORES.linea : (encendida ? COLORES.rojo : '#5a0c12');
        ctx.fillRect(x + ancho / 2 - 5, S - altoPuerta - 12, 10, 8);

        // Código de estación
        ctx.font = '500 10px ' + FUENTE_MONO;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = e.abierta ? COLORES.gris : COLORES.blanco;
        ctx.fillText(codigoEstacion(e.numero), x - 3, S - altoPuerta - 16);
    }
}

function dibujarBola(j) {
    const b = j.bola;
    const x = CONFIG.BOLA_X;
    const R = CONFIG.RADIO;

    // Parpadeo tras perder una vida
    if (j.invulnerable > 0 && Math.floor(j.invulnerable * 12) % 2 === 0) return;

    // Sombra en la cinta
    if (!hayHueco(j.camara + x)) {
        const altura = Math.max(0, CONFIG.SUELO - (b.y + R));
        const t = Math.max(0.3, 1 - altura / 140);
        ctx.fillStyle = 'rgba(237, 30, 43, .22)';
        ctx.beginPath();
        ctx.ellipse(x, CONFIG.SUELO + 1, R * t, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Estela
    j.estela.forEach((p, i) => {
        const alfa = (i + 1) / j.estela.length * 0.18;
        ctx.fillStyle = 'rgba(237, 30, 43, ' + alfa + ')';
        ctx.beginPath();
        ctx.arc(p.x - j.camara - (j.estela.length - i) * 4, p.y, R * 0.8, 0, Math.PI * 2);
        ctx.fill();
    });

    // Bola
    ctx.fillStyle = COLORES.rojo;
    ctx.beginPath();
    ctx.arc(x, b.y, R, 0, Math.PI * 2);
    ctx.fill();

    // Detalle que gira (para que se note que rueda)
    ctx.save();
    ctx.translate(x, b.y);
    ctx.rotate(b.angulo);
    ctx.strokeStyle = COLORES.negro;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-R + 3, 0); ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0); ctx.lineTo(R - 3, 0);
    ctx.moveTo(4, 0);
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function dibujarParticulas(j) {
    for (const p of j.particulas) {
        ctx.globalAlpha = Math.min(1, p.vida * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - j.camara - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
}

// Marcador: puntos, próxima estación y vidas
function dibujarHUD(j) {
    const arriba = 18;
    ctx.textBaseline = 'top';

    // Puntos
    ctx.textAlign = 'left';
    ctx.font = '500 9px ' + FUENTE_MONO;
    ctx.fillStyle = COLORES.gris;
    ctx.fillText('SCORE', 20, arriba);
    ctx.font = '800 22px ' + FUENTE_TITULO;
    ctx.fillStyle = COLORES.blanco;
    ctx.fillText(String(puntuacion()).padStart(5, '0'), 19, arriba + 12);

    // Próxima estación
    const est = j.estaciones[j.estaciones.length - 1];
    const metros = Math.max(0, Math.ceil((est.x - j.camara - CONFIG.BOLA_X) / 10));
    ctx.textAlign = 'center';
    ctx.font = '500 9px ' + FUENTE_MONO;
    ctx.fillStyle = COLORES.gris;
    ctx.fillText('NEXT', ANCHO / 2, arriba);
    ctx.font = '500 12px ' + FUENTE_MONO;
    ctx.fillStyle = COLORES.blanco;
    ctx.fillText(codigoEstacion(est.numero) + ' · ' + metros + ' M', ANCHO / 2, arriba + 15);

    // Vidas: cuadrados rojos
    ctx.textAlign = 'right';
    ctx.font = '500 9px ' + FUENTE_MONO;
    ctx.fillStyle = COLORES.gris;
    ctx.fillText('LIVES', ANCHO - 20, arriba);
    for (let i = 0; i < CONFIG.VIDAS; i++) {
        const x = ANCHO - 20 - (CONFIG.VIDAS - i) * 16 + 4;
        if (i < j.vidas) {
            ctx.fillStyle = COLORES.rojo;
            ctx.fillRect(x, arriba + 16, 12, 12);
        } else {
            ctx.strokeStyle = COLORES.linea;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x, arriba + 16, 12, 12);
        }
    }
    ctx.textAlign = 'left';
}


/* =====================================================
   8. SONIDO Y VIBRACIÓN
   Pitidos "chiptune" generados con Web Audio: sin archivos.
===================================================== */

let audio = null;
let sonidoActivo = true;

try {
    sonidoActivo = localStorage.getItem('daruball-sonido') !== 'off';
} catch (e) { /* sin localStorage: no pasa nada */ }

function sonar(tipo) {
    if (!sonidoActivo) return;
    try {
        if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();

        const notas = {
            salto:    [[520, 0.07]],
            golpe:    [[160, 0.12], [90, 0.18]],
            estacion: [[660, 0.08], [880, 0.1]],
            acierto:  [[660, 0.08], [880, 0.08], [1320, 0.14]],
            fallo:    [[300, 0.12], [200, 0.2]]
        }[tipo];

        let t = audio.currentTime;
        for (const [frecuencia, duracion] of notas) {
            const osc = audio.createOscillator();
            const vol = audio.createGain();
            osc.type = 'square';
            osc.frequency.value = frecuencia;
            vol.gain.setValueAtTime(0.06, t);
            vol.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
            osc.connect(vol).connect(audio.destination);
            osc.start(t);
            osc.stop(t + duracion);
            t += duracion * 0.9;
        }
    } catch (e) { /* si el navegador no deja, seguimos sin sonido */ }
}

function vibrar(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
}

function pintarBotonSonido() {
    $('boton-sonido').textContent = 'Sonido: ' + (sonidoActivo ? 'on' : 'off');
}

$('boton-sonido').addEventListener('click', () => {
    sonidoActivo = !sonidoActivo;
    try { localStorage.setItem('daruball-sonido', sonidoActivo ? 'on' : 'off'); } catch (e) {}
    pintarBotonSonido();
    sonar('salto');
});


/* =====================================================
   9. PANTALLAS Y BUCLE PRINCIPAL
===================================================== */

function mostrar(id) { $(id).classList.add('visible'); }
function ocultar(id) { $(id).classList.remove('visible'); }

function leerRecord() {
    try { return Number(localStorage.getItem('daruball-record')) || 0; }
    catch (e) { return 0; }
}

function guardarRecord(valor) {
    try { localStorage.setItem('daruball-record', String(valor)); } catch (e) {}
}

function pintarRecord() {
    const record = leerRecord();
    $('record-inicio').textContent = record ? 'Récord: ' + record : '';
}

// En el móvil: pantalla completa y horizontal (si el navegador lo permite)
async function pantallaCompleta() {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
        await screen.orientation?.lock?.('landscape');
    } catch (e) { /* no pasa nada si no se puede */ }
}

function empezar() {
    pantallaCompleta();
    nuevaPartida();
    ocultar('pantalla-inicio');
    ocultar('pantalla-fin');
    estado = 'jugando';
    sonar('estacion');
}

function terminar() {
    estado = 'fin';
    const puntos = puntuacion();
    const recordAnterior = leerRecord();

    $('fin-puntos').textContent = puntos;
    $('fin-metros').textContent = Math.floor(juego.camara / 10);
    $('fin-estaciones').textContent = juego.respondidas;
    $('fin-retos').textContent = juego.aciertos + '/' + juego.respondidas;

    if (puntos > recordAnterior) {
        guardarRecord(puntos);
        $('record-fin').textContent = 'Nuevo récord';
    } else {
        $('record-fin').textContent = 'Récord: ' + recordAnterior;
    }

    // Un pequeño respiro para ver la explosión antes de la pantalla final
    setTimeout(() => mostrar('pantalla-fin'), 700);
}

$('boton-jugar').addEventListener('click', empezar);
$('boton-reintentar').addEventListener('click', empezar);

// Bucle principal: se ejecuta unas 60 veces por segundo
let ultimoTiempo = performance.now();

function bucle(ahora) {
    // dt = segundos desde el fotograma anterior (con tope, por si la pestaña estuvo en segundo plano)
    const dt = Math.min((ahora - ultimoTiempo) / 1000, 1 / 30);
    ultimoTiempo = ahora;

    if (estado === 'jugando' && !enVertical.matches) actualizar(dt);
    actualizarEfectos(dt);
    dibujar();

    requestAnimationFrame(bucle);
}

// Arranque
nuevaPartida();
pintarBotonSonido();
pintarRecord();
requestAnimationFrame(bucle);

// PWA: guarda el juego para que funcione sin conexión (solo en https o localhost)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
