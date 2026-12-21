// Night City: paralaje de pixel art con 4 capas que se desplazan a distinta velocidad.
//  · Capas (CC0, Sprite Pilot): cielo, lejos, medio y cerca. Todas se repiten sin costura en horizontal.
//  · Velocidad de cada capa = movimiento de la cámara × 0 (cielo), 0.2 (lejos), 0.5 (medio) y 1 (cerca), como indica el autor.
//  · La cámara avanza sola. Se puede arrastrar la escena con el ratón o el dedo (al soltar, sigue con la inercia),
//    y con las flechas ← → cuando el botón de pausa tiene el foco.
//  · Un botón permite pausar el movimiento (así no hay nada que se mueva sin que se pueda detener).
//  · Se dibuja en un <canvas> a la resolución real de la pantalla, pero con los píxeles sin suavizar (pixel art nítido).
//  · Solo se anima mientras la escena se ve en pantalla. Con "reducir movimiento" empieza en pausa.
//
// Uso en la página:
//   <figure class="night-city" data-night-city>
//       <figcaption>Night City</figcaption>
//   </figure>
//   <script type="module" src="…/assets/js/effects/night-city.js"></script>
// El script crea el canvas y el botón dentro del <figure>. Sin JavaScript solo se ve el pie de foto.
//
// Imágenes: las 4 capas están en assets/img/img-js/atropos/, en WebP y con los nombres de Sprite Pilot:
//   night-city-1-sky.webp · night-city-2-far.webp · night-city-3-middle.webp · night-city-4-near.webp
// Si tus archivos se llaman de otra forma o están en otra carpeta, cambia CARPETA y CAPAS aquí abajo.

const CARPETA = new URL("../../img/img-js/atropos/", import.meta.url);
const CAPAS = [
    { archivo: "night-city-1-sky.webp", velocidad: 0 },
    { archivo: "night-city-2-far.webp", velocidad: 0.2 },
    { archivo: "night-city-3-middle.webp", velocidad: 0.5 },
    { archivo: "night-city-4-near.webp", velocidad: 1 },
];

const ANCHO = 384; // px originales de cada capa
const ALTO = 216;
const VELOCIDAD_BASE = 26; // píxeles originales por segundo que avanza la cámara (la capa de delante)
const PASO_TECLA = 40; // píxeles originales que se mueve con cada pulsación de flecha
const MAX_DPR = 2;

const REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)");

const ESTILOS = `
.night-city {
    --nc-borde: var(--principal, #5a3a3a);
    position: relative; overflow: hidden; width: 100%; max-width: 64rem; margin: 1.5rem auto;
    aspect-ratio: ${ANCHO} / ${ALTO}; border-radius: 0.75rem; border: 0.25rem solid var(--nc-borde);
    background: linear-gradient(#0b1030, #25285a 70%, #3b2f5c); /* cielo de repuesto mientras cargan las capas */
    box-shadow: 0 0.6rem 1.6rem rgb(0 0 0 / 0.35);
}
.night-city__lienzo {
    display: block; width: 100%; height: 100%; image-rendering: pixelated; cursor: grab;
    touch-action: pan-y; /* el scroll vertical de la página sigue funcionando; el horizontal mueve la cámara */
    -webkit-user-select: none; user-select: none;
}
.night-city--arrastrando .night-city__lienzo { cursor: grabbing; }

.night-city figcaption {
    position: absolute; left: 1rem; bottom: 0.8rem; margin: 0; padding: 0; pointer-events: none;
    font-weight: 800; font-size: clamp(1rem, 3.2vw, 1.9rem); letter-spacing: 0.12em; text-transform: uppercase; line-height: 1.1;
    color: #fff; -webkit-text-fill-color: #fff; text-shadow: 0 2px 0 rgb(0 0 0 / 0.65), 0 0 0.8rem rgb(0 0 0 / 0.55);
}

.night-city .night-city__pausa {
    position: absolute; right: 0.7rem; bottom: 0.7rem; display: grid; place-items: center;
    width: 2.6rem; height: 2.6rem; padding: 0; margin: 0; border: 0.12rem solid rgb(255 255 255 / 0.85); border-radius: 50%;
    background: rgb(8 10 30 / 0.62); color: #fff; box-shadow: none; transform: none; cursor: pointer;
    transition: background-color 0.2s;
}
.night-city .night-city__pausa:hover, .night-city .night-city__pausa:active { background: rgb(8 10 30 / 0.85); box-shadow: none; transform: none; }
.night-city .night-city__pausa:focus-visible { outline: 0.2rem solid var(--acento, #f2c14e); outline-offset: 0.2rem; }
.night-city__pausa svg { width: 1.1rem; height: 1.1rem; fill: currentColor; pointer-events: none; }
.night-city__pausa .nc-play { display: none; }
.night-city--pausado .night-city__pausa .nc-play { display: block; }
.night-city--pausado .night-city__pausa .nc-pause { display: none; }

.night-city__oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) { .night-city .night-city__pausa { transition: none; } }
`;

const style = document.createElement("style");
style.textContent = ESTILOS;
document.head.append(style);

function cargarImagen(url) {
    return new Promise((resolver) => {
        const img = new Image();
        img.onload = () => resolver(img);
        img.onerror = () => resolver(null);
        img.src = url;
    });
}

// Las capas se cargan una sola vez aunque haya varias escenas en la página
let capasPromesa = null;
function cargarCapas() {
    capasPromesa ??= Promise.all(CAPAS.map((c) => cargarImagen(new URL(c.archivo, CARPETA).href)));
    return capasPromesa;
}

const ICONO_PAUSA = `<svg class="nc-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>`;
const ICONO_PLAY = `<svg class="nc-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>`;

function iniciar(figura) {
    const lienzo = document.createElement("canvas");
    lienzo.className = "night-city__lienzo";
    lienzo.setAttribute("role", "img");
    lienzo.setAttribute("aria-label", "Ciudad de noche en pixel art, con la luna, un horizonte de edificios y una azotea con farolas. Las capas se desplazan a distinta velocidad.");

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "night-city__pausa";
    boton.innerHTML = ICONO_PAUSA + ICONO_PLAY;

    const ayuda = document.createElement("span");
    ayuda.className = "night-city__oculto";
    ayuda.id = `night-city-ayuda-${document.querySelectorAll(".night-city__lienzo").length}`;
    ayuda.textContent = "Con las flechas izquierda y derecha puedes mover la cámara. También puedes arrastrar la escena.";
    boton.setAttribute("aria-describedby", ayuda.id);

    figura.prepend(lienzo);
    figura.append(boton, ayuda);

    const ctx = lienzo.getContext("2d");
    let capas = [];
    let escala = 1; // píxeles del canvas por cada píxel original
    let camara = 0; // posición de la cámara, en píxeles originales
    let velocidad = 0; // píxeles originales por segundo (con inercia)
    let pausado = REDUCIR.matches;
    let visible = false;
    let arrastrando = false;
    let ultimoT = 0;
    let fotograma = 0;

    function pintar() {
        const W = lienzo.width;
        const H = lienzo.height;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, W, H);
        const anchoCapa = ANCHO * escala;
        capas.forEach((img, i) => {
            if (!img) return;
            const desplazo = (((camara * CAPAS[i].velocidad * escala) % anchoCapa) + anchoCapa) % anchoCapa;
            // Las baldosas se colocan en píxeles enteros y cada una llega hasta el inicio de la siguiente: así no queda ninguna rendija entre ellas
            for (let k = 0; k * anchoCapa - desplazo < W; k++) {
                const izq = Math.round(k * anchoCapa - desplazo);
                const der = Math.round((k + 1) * anchoCapa - desplazo);
                ctx.drawImage(img, izq, 0, der - izq, H);
            }
        });
    }

    function ajustarTamano() {
        const ancho = lienzo.clientWidth;
        if (!ancho) return;
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const W = Math.round(ancho * dpr);
        const H = Math.round((W * ALTO) / ANCHO);
        if (lienzo.width === W && lienzo.height === H) return;
        lienzo.width = W;
        lienzo.height = H;
        escala = W / ANCHO;
        pintar();
    }

    function necesitaAnimar() {
        return visible && (arrastrando || !pausado || Math.abs(velocidad) > 0.05);
    }

    function paso(t) {
        fotograma = 0;
        const dt = Math.min((t - ultimoT) / 1000, 0.1) || 0;
        ultimoT = t;
        if (!arrastrando) {
            // La velocidad se acerca poco a poco a la de crucero: arranque suave y algo de inercia al soltar tras arrastrar.
            // En pausa frena en seguida y se queda del todo quieta.
            if (pausado) {
                velocidad *= Math.exp(-dt * 7);
                if (Math.abs(velocidad) < 0.4) velocidad = 0;
            } else {
                velocidad += (VELOCIDAD_BASE - velocidad) * (1 - Math.exp(-dt * 2.2));
            }
            camara += velocidad * dt;
        }
        pintar();
        if (necesitaAnimar()) fotograma = requestAnimationFrame(paso);
    }

    function despertar() {
        if (fotograma || !necesitaAnimar()) return;
        ultimoT = performance.now();
        fotograma = requestAnimationFrame(paso);
    }

    function fijarPausa(valor) {
        pausado = valor;
        figura.classList.toggle("night-city--pausado", pausado);
        boton.setAttribute("aria-label", pausado ? "Reanudar el movimiento de la ciudad" : "Pausar el movimiento de la ciudad");
        despertar();
    }

    // ---- Botón y teclado ----
    boton.addEventListener("click", () => fijarPausa(!pausado));
    boton.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        camara += e.key === "ArrowRight" ? PASO_TECLA : -PASO_TECLA;
        pintar();
        despertar();
    });

    // ---- Arrastrar con ratón o dedo ----
    let xAnterior = 0;
    let tAnterior = 0;
    lienzo.addEventListener("pointerdown", (e) => {
        if (e.button > 0) return;
        arrastrando = true;
        xAnterior = e.clientX;
        tAnterior = e.timeStamp;
        velocidad = 0;
        figura.classList.add("night-city--arrastrando");
        lienzo.setPointerCapture(e.pointerId);
    });
    lienzo.addEventListener("pointermove", (e) => {
        if (!arrastrando) return;
        const porPixel = ANCHO / lienzo.clientWidth; // píxeles originales por píxel de pantalla
        const dx = (e.clientX - xAnterior) * porPixel;
        const dt = (e.timeStamp - tAnterior) / 1000;
        xAnterior = e.clientX;
        tAnterior = e.timeStamp;
        camara -= dx; // se agarra el decorado: arrastrar a la derecha lleva la cámara a la izquierda
        if (dt > 0) velocidad += (-dx / dt - velocidad) * 0.4; // se recuerda la velocidad del gesto para lanzarla al soltar
        pintar();
    });
    const soltar = (e) => {
        if (!arrastrando) return;
        arrastrando = false;
        figura.classList.remove("night-city--arrastrando");
        if (e.timeStamp - tAnterior > 120) velocidad = 0; // se quedó quieto antes de soltar: no hay lanzamiento
        velocidad = Math.max(-600, Math.min(600, velocidad));
        despertar();
    };
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", soltar);

    // ---- Visibilidad y tamaño ----
    new IntersectionObserver(
        ([entrada]) => {
            visible = entrada.isIntersecting;
            if (visible) despertar();
        },
        { threshold: 0.05 }
    ).observe(figura);
    new ResizeObserver(ajustarTamano).observe(lienzo);
    REDUCIR.addEventListener?.("change", (e) => fijarPausa(e.matches));

    fijarPausa(pausado);
    ajustarTamano();

    cargarCapas().then((imagenes) => {
        capas = imagenes;
        if (imagenes.every((img) => !img)) {
            console.warn(`Night City: no se han encontrado las capas en ${CARPETA.pathname}. Copia ahí las 4 imágenes (night-city-1-sky.webp … night-city-4-near.webp).`);
            return;
        }
        ajustarTamano();
        pintar();
        despertar();
    });
}

document.querySelectorAll("[data-night-city]").forEach(iniciar);
