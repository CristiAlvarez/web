// Estantería de manuales: la lista de enlaces de "Referencias teóricas" se convierte en una estantería.
//  · Cada enlace es un libro: lomo con el título escrito en vertical y una etiqueta PDF / WEB.
//  · Al cargar, los libros caen uno a uno desde arriba y rebotan al llegar a la balda (GSAP, ease bounce.out);
//    la balda se estremece con cada golpe. Después entran por los lados dos sujetalibros (con el árbol del logo en blanco) que aprietan los libros.
//  · Al pasar el ratón (o enfocar con el teclado) el libro sale de la balda y se inclina; los vecinos le hacen sitio.
//    Bajo la balda se lee el título completo.
//  · Los colores son los de la paleta de la web (--principal, --oscuro, --acento, --fondo...), así que cambian con la galería.
//  · En pantallas estrechas (< 44 rem) los libros se apilan en horizontal, como una pila de manuales.
//
// Uso: <script type="module" src="…/effects/estanteria-manuales.js"></script> en la página.
// No hay que tocar el HTML: sigue siendo la misma <ul class="ca-enlaces"> con sus <a>.
// Para dejar una lista sin efecto: data-estanteria="no". Sin JavaScript la lista se queda como estaba.
// Con "reducir movimiento" los libros aparecen ya colocados y solo cambian de brillo al señalarlos.

import { cargarGsap } from "./cargar-gsap.js";

const LISTAS = "ul.ca-enlaces:not([data-estanteria='no'])";
const REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)");
const ESTANTERIA = window.matchMedia("(min-width: 44rem)"); // por debajo, pila horizontal

// Cada libro tiene su tamaño; si hay más enlaces que valores, se repiten (el color va por posición, en el CSS)
const ALTURAS = [19, 16.5, 18, 15.5, 17.5]; // rem
const ANCHOS = [7.4, 6.2, 7, 7.8, 6.6]; // rem

const PAUSA = 0.16; // s entre la caída de un libro y la del siguiente
const CAIDA = 0.95; // s que dura cada caída
const PRIMER_GOLPE = 0.364; // fracción de la caída en que bounce.out toca el suelo por primera vez

// Árbol del logo (el mismo de la máscara del pie): se graba en los sujetalibros. La ruta se calcula desde este archivo
const ARBOL = new URL("../../svg/logo/logo2-arbol.svg", import.meta.url).href;

const ESTILOS = `
.estanteria { --e-sat: var(--sat, 45%); width: fit-content; max-width: 100%; margin: 1.75rem auto 0.5rem; padding-inline: 1rem; box-sizing: border-box; }

/* Hueco de la estantería: el fondo es más oscuro arriba y a los lados, como una balda metida en el mueble */
.estanteria__nicho {
    position: relative; overflow: hidden; display: flex; align-items: flex-end; justify-content: center; gap: 0.3rem;
    padding: 2.4rem 1.6rem 0; border-radius: 0.7rem 0.7rem 0 0;
    background: var(--superficie, #e6dede);
    box-shadow: inset 0 1.1rem 1.6rem -1rem rgb(0 0 0 / 0.4), inset 1rem 0 1.4rem -1rem rgb(0 0 0 / 0.28), inset -1rem 0 1.4rem -1rem rgb(0 0 0 / 0.28);
}
.estanteria__libros { display: flex; align-items: flex-end; gap: 0.3rem; margin: 0; padding: 0; list-style: none; }

/* La balda: una tabla con el canto más claro y sombra debajo */
.estanteria__balda {
    position: relative; z-index: 1; height: 1.1rem; margin-inline: -1rem; border-radius: 0.25rem;
    background: linear-gradient(var(--principal, #5a3a70) 0 38%, var(--oscuro, #2a1c35) 38%);
    box-shadow: 0 0.9rem 1.2rem -0.6rem rgb(0 0 0 / 0.45), inset 0 1px 0 rgb(255 255 255 / 0.25);
}

/* Mientras llega GSAP los libros esperan ocultos; si no llega, se muestran sin más */
.estanteria--espera :is(.libro, .sujetalibros) { visibility: hidden; }

/* ---------- Sujetalibros: una placa de metal con el árbol del logo grabado, sobre una base ---------- */
.sujetalibros { --metal: var(--acento, #a07a30); position: relative; flex: none; display: flex; flex-direction: column; width: 3.6rem; height: 10.5rem; pointer-events: none; }
.sujetalibros__placa {
    --brillo: 90deg;
    flex: 1; display: flex; justify-content: center; padding-top: 1.5rem; border-radius: 1.8rem 0.25rem 0.15rem 0.15rem; /* hombro redondeado por fuera, esquina recta junto a los libros */
    background:
        linear-gradient(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.2)) 0 66% / 100% 2px no-repeat,
        linear-gradient(rgb(255 255 255 / 0.3), rgb(255 255 255 / 0.3)) 0 calc(66% + 2px) / 100% 1px no-repeat,
        linear-gradient(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.2)) 0 74% / 100% 2px no-repeat,
        linear-gradient(rgb(255 255 255 / 0.3), rgb(255 255 255 / 0.3)) 0 calc(74% + 2px) / 100% 1px no-repeat,
        linear-gradient(var(--brillo), rgb(255 255 255 / 0.38), rgb(255 255 255 / 0.06) 32%, transparent 55%, rgb(0 0 0 / 0.3)),
        var(--metal);
    box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.35), 4px 0 10px rgb(0 0 0 / 0.25);
}
.sujetalibros--der .sujetalibros__pie { margin-inline: 0 -0.5rem; }
.sujetalibros--der .sujetalibros__placa { --brillo: 270deg; border-radius: 0.25rem 1.8rem 0.15rem 0.15rem; box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.35), -4px 0 10px rgb(0 0 0 / 0.25); }
/* Árbol del logo en blanco, con una sombra fina debajo para que se lea sobre cualquier color.
   Ocupa solo una parte del SVG: el tamaño y la posición de la máscara lo acercan hasta llenar el hueco */
.sujetalibros__marca { position: relative; width: 2.2rem; height: 2.42rem; }
.sujetalibros__marca::before,
.sujetalibros__marca::after {
    content: ""; position: absolute; inset: 0;
    mask: url("${ARBOL}") 43.95% 3.4% / 221.7% auto no-repeat;
}
.sujetalibros__marca::before { translate: 1px 1px; background: rgb(0 0 0 / 0.5); }
.sujetalibros__marca::after { background: #fff; }
.sujetalibros__pie {
    flex: none; height: 0.85rem; margin-inline: -0.5rem 0; border-radius: 0.3rem;
    background: linear-gradient(rgb(255 255 255 / 0.3), transparent 45%), color-mix(in oklab, var(--metal) 65%, var(--oscuro, #2a1c35));
    box-shadow: 0 3px 6px rgb(0 0 0 / 0.3);
}

/* ---------- Libro ---------- */
.estanteria .libro {
    /* Colores de la paleta (colores-galeria.css). Los lomos son variantes del color principal; el libro de la web usa el de acento */
    --lomo: var(--principal, #5a3a70);
    --texto: var(--fondo, #f4edf8);
    --cinta: color-mix(in oklab, var(--acento, #a07a30) 55%, var(--fondo, #f4edf8));
    --sheen: linear-gradient(90deg, rgb(0 0 0 / 0.32), rgb(255 255 255 / 0.14) 12%, transparent 30%, transparent 72%, rgb(0 0 0 / 0.3));
    --bandas:
        linear-gradient(var(--cinta), var(--cinta)) 0 0.8rem / 100% 0.22rem no-repeat,
        linear-gradient(var(--cinta), var(--cinta)) 0 1.25rem / 100% 0.1rem no-repeat,
        linear-gradient(var(--cinta), var(--cinta)) 0 calc(100% - 1.02rem) / 100% 0.22rem no-repeat,
        linear-gradient(var(--cinta), var(--cinta)) 0 calc(100% - 1.35rem) / 100% 0.1rem no-repeat;
    position: relative; flex: none; width: var(--ancho, 6.5rem); height: var(--alto, 17rem); margin: 0; line-height: 1.25; color: inherit;
}
.estanteria .libro:nth-child(5n + 2) { --lomo: color-mix(in oklab, var(--oscuro, #2a1c35) 60%, var(--principal, #5a3a70)); }
.estanteria .libro:nth-child(5n + 3) { --lomo: hsl(var(--tono, 277) var(--e-sat) 36%); }
.estanteria .libro:nth-child(5n + 4) { --lomo: color-mix(in oklab, var(--principal, #5a3a70) 70%, var(--oscuro, #2a1c35)); }
.estanteria .libro.libro--web { --lomo: var(--acento, #a07a30); --cinta: var(--superficie, #e6dede); }

.libro__lomo {
    display: flex; justify-content: space-between; align-items: center; box-sizing: border-box; width: 100%; height: 100%;
    padding: 2rem 0.5rem; writing-mode: vertical-rl; border-radius: 0.25rem 0.25rem 0.1rem 0.1rem;
    font-size: clamp(0.92rem, 0.85rem + 0.2vw, 1.05rem); font-weight: 600; letter-spacing: 0.02em; text-decoration: none;
    text-shadow: 0 1px 2px rgb(0 0 0 / 0.35);
    background: var(--sheen), var(--bandas), var(--lomo);
    box-shadow: 3px 0 8px rgb(0 0 0 / 0.22), inset 0 2px 0 rgb(255 255 255 / 0.18);
    transform-origin: 50% 100%;
}
.libro__titulo { text-wrap: balance; }

/* Etiqueta de tipo (PDF / WEB): horizontal aunque el lomo sea vertical */
.estanteria .libro__tipo {
    position: static; writing-mode: horizontal-tb; margin: 0; padding: 0.15rem 0.4rem; border-radius: 0.2rem;
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; line-height: 1.2; vertical-align: baseline;
    color: var(--oscuro, #2a1c35); -webkit-text-fill-color: var(--oscuro, #2a1c35); background: var(--fondo, #f4edf8); text-shadow: none;
}

/* El título siempre es claro: los estilos de enlaces de la web (reposo y al señalar) no deben teñirlo.
   Además de color se fija el relleno del texto, que no lo cambian las reglas de color de los enlaces */
.estanteria .estanteria__libros .libro > .libro__lomo,
.estanteria .estanteria__libros .libro > .libro__lomo .libro__titulo {
    color: var(--texto);
    -webkit-text-fill-color: var(--texto);
}
.libro__lomo:focus-visible { outline: 3px solid var(--acento, #a07a30); outline-offset: -4px; }

/* ---------- Libro señalado ---------- */
.libro:is(:hover, :has(:focus-visible)) .libro__lomo { filter: brightness(1.15); }
@media (prefers-reduced-motion: no-preference) {
    .libro__lomo { transition: translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), rotate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), box-shadow 0.3s, filter 0.3s; }
    .libro:is(:hover, :has(:focus-visible)) .libro__lomo {
        translate: 0 -1.1rem; rotate: -2.5deg; box-shadow: 6px 10px 16px rgb(0 0 0 / 0.3), inset 0 2px 0 rgb(255 255 255 / 0.25);
    }
    /* Los vecinos se apartan un poco para hacerle sitio */
    .libro:has(+ .libro:is(:hover, :has(:focus-visible))) .libro__lomo { translate: -0.4rem 0; }
    .libro:is(:hover, :has(:focus-visible)) + .libro .libro__lomo { translate: 0.4rem 0; }
    .libro__lomo:active { translate: 0 -0.5rem; }
}

/* ---------- Título completo bajo la balda ---------- */
.estanteria__etiqueta { min-height: 3.6rem; margin: 1.4rem 0 0; text-align: center; line-height: 1.3; color: var(--oscuro, inherit); }
.estanteria__etiqueta strong { display: block; font-size: 1.1rem; color: var(--principal, inherit); }
.estanteria__etiqueta span { font-size: 0.9rem; opacity: 0.75; }
.estanteria__etiqueta--pista { font-style: italic; opacity: 0.6; }

/* ---------- Pantallas estrechas: pila de libros tumbados ---------- */
@media (max-width: 43.99rem) {
    .estanteria { width: 100%; padding-inline: 0; }
    .estanteria__nicho { display: block; padding: 1.6rem 0.9rem 0; }
    .sujetalibros { display: none; }
    .estanteria__libros { flex-direction: column; align-items: stretch; gap: 0.15rem; }
    .estanteria__balda { margin-inline: 0; }
    .estanteria__etiqueta { display: none; }

    .estanteria .libro {
        --sheen: linear-gradient(180deg, rgb(255 255 255 / 0.16), transparent 35%, transparent 70%, rgb(0 0 0 / 0.28));
        --bandas:
            linear-gradient(var(--cinta), var(--cinta)) 0.9rem 0 / 0.22rem 100% no-repeat,
            linear-gradient(var(--cinta), var(--cinta)) 1.35rem 0 / 0.1rem 100% no-repeat,
            linear-gradient(var(--cinta), var(--cinta)) calc(100% - 1.12rem) 0 / 0.22rem 100% no-repeat,
            linear-gradient(var(--cinta), var(--cinta)) calc(100% - 1.45rem) 0 / 0.1rem 100% no-repeat;
        width: auto; height: auto; min-height: 3.9rem;
    }
    .estanteria .libro:nth-child(odd) { margin: 0 1.6rem 0 0.3rem; }
    .estanteria .libro:nth-child(even) { margin: 0 0.3rem 0 1.6rem; }
    .libro__lomo { writing-mode: horizontal-tb; height: auto; min-height: 3.9rem; padding: 0.6rem 2.2rem; gap: 0.8rem; border-radius: 0.2rem 0.1rem 0.1rem 0.2rem; }
    @media (prefers-reduced-motion: no-preference) {
        .libro:is(:hover, :has(:focus-visible)) .libro__lomo { translate: 0.9rem 0; rotate: 0deg; }
        .libro:has(+ .libro:is(:hover, :has(:focus-visible))) .libro__lomo,
        .libro:is(:hover, :has(:focus-visible)) + .libro .libro__lomo { translate: 0 0; }
    }
}
`;

const style = document.createElement("style");
style.textContent = ESTILOS;
document.head.append(style);

const esPdf = (enlace) => /\.pdf($|[?#])/i.test(enlace.getAttribute("href") || "");

// Texto del enlace sin la etiqueta "(PDF)" y sin espacios sobrantes
function tituloDe(enlace) {
    const copia = enlace.cloneNode(true);
    copia.querySelectorAll("sup").forEach((s) => s.remove());
    return copia.textContent.replace(/\s+/g, " ").trim();
}

function prepararLibro(li, indice) {
    const enlace = li.querySelector("a");
    if (!enlace) return null;

    const pdf = esPdf(enlace);
    const titulo = tituloDe(enlace);

    const spanTitulo = document.createElement("span");
    spanTitulo.className = "libro__titulo";
    spanTitulo.textContent = titulo;

    const tipo = document.createElement("sup");
    tipo.className = "libro__tipo";
    tipo.textContent = pdf ? "PDF" : "WEB";
    if (!pdf) tipo.setAttribute("aria-hidden", "true"); // "WEB" no aporta nada al leer el enlace en voz alta

    enlace.replaceChildren(spanTitulo, tipo);
    enlace.classList.add("libro__lomo", "no-border"); // no-border: sin el efecto de salto que tienen los demás enlaces

    li.classList.add("libro");
    if (!pdf) li.classList.add("libro--web");
    li.style.setProperty("--alto", ALTURAS[indice % ALTURAS.length] + "rem");
    li.style.setProperty("--ancho", ANCHOS[indice % ANCHOS.length] + "rem");

    li.dataset.titulo = titulo;
    li.dataset.detalle = enlace.title || (pdf ? "Abrir el PDF" : "Abrir la web");
    return li;
}

// Texto bajo la balda: pista por defecto y, al señalar un libro, su título completo
function enlazarEtiqueta(lista, etiqueta) {
    const pista = () => {
        etiqueta.className = "estanteria__etiqueta estanteria__etiqueta--pista";
        etiqueta.replaceChildren("Señala un libro para ver su título");
    };
    const mostrar = (libro) => {
        const titulo = document.createElement("strong");
        titulo.textContent = libro.dataset.titulo;
        const detalle = document.createElement("span");
        detalle.textContent = libro.dataset.detalle;
        etiqueta.className = "estanteria__etiqueta";
        etiqueta.replaceChildren(titulo, detalle);
    };

    pista();
    lista.addEventListener("pointerover", (e) => {
        const libro = e.target.closest(".libro");
        if (libro) mostrar(libro);
    });
    lista.addEventListener("focusin", (e) => {
        const libro = e.target.closest(".libro");
        if (libro) mostrar(libro);
    });
    lista.addEventListener("pointerleave", pista);
    lista.addEventListener("focusout", (e) => {
        if (!lista.contains(e.relatedTarget)) pista();
    });
}

function crearSujetalibros(lado) {
    const s = document.createElement("div");
    s.className = "sujetalibros sujetalibros--" + lado;
    s.setAttribute("aria-hidden", "true"); // es decoración
    s.innerHTML = '<span class="sujetalibros__placa"><span class="sujetalibros__marca"></span></span><span class="sujetalibros__pie"></span>';
    return s;
}

function crearEstanteria(lista) {
    const libros = [...lista.querySelectorAll(":scope > li")].map(prepararLibro).filter(Boolean);
    if (!libros.length) return;

    const envoltorio = document.createElement("div");
    envoltorio.className = "estanteria";
    const nicho = document.createElement("div");
    nicho.className = "estanteria__nicho";
    const balda = document.createElement("div");
    balda.className = "estanteria__balda";
    const etiqueta = document.createElement("p");
    etiqueta.setAttribute("aria-hidden", "true"); // el texto ya está en los enlaces

    lista.before(envoltorio);
    lista.classList.add("estanteria__libros");
    const sujetalibros = [crearSujetalibros("izq"), crearSujetalibros("der")];
    nicho.append(sujetalibros[0], lista, sujetalibros[1]);
    envoltorio.append(nicho, balda, etiqueta);
    enlazarEtiqueta(lista, etiqueta);

    if (REDUCIR.matches) return; // los libros se quedan colocados, sin caída

    envoltorio.classList.add("estanteria--espera");
    // La caída empieza cuando la estantería entra en pantalla
    const observador = new IntersectionObserver(
        (entradas) => {
            if (!entradas.some((e) => e.isIntersecting)) return;
            observador.disconnect();
            caer(envoltorio, nicho, balda, libros, sujetalibros);
        },
        { threshold: 0.3 }
    );
    observador.observe(nicho);
}

async function caer(envoltorio, nicho, balda, libros, sujetalibros) {
    try {
        await cargarGsap();
    } catch {
        console.warn("No se pudo cargar GSAP: los libros aparecen ya colocados");
        envoltorio.classList.remove("estanteria--espera");
        return;
    }
    const { gsap } = window;

    // Los libros parten de arriba del hueco (que recorta lo que sobresale) y se inclinan al azar
    gsap.set(libros, {
        y: -(nicho.clientHeight + 20),
        rotation: () => gsap.utils.random(-14, 14),
        transformOrigin: "50% 100%",
    });
    envoltorio.classList.remove("estanteria--espera");

    // En la pila de móvil el primero en caer es el de abajo
    const orden = ESTANTERIA.matches ? libros : [...libros].reverse();
    gsap.to(orden, {
        y: 0,
        rotation: 0,
        duration: CAIDA,
        ease: "bounce.out",
        stagger: PAUSA,
        onComplete: () => gsap.set(libros, { clearProps: "transform" }),
    });

    // Cada vez que un libro toca la balda, esta se estremece
    orden.forEach((_, i) => {
        gsap.to(balda, { y: 3, duration: 0.07, yoyo: true, repeat: 1, delay: i * PAUSA + CAIDA * PRIMER_GOLPE, overwrite: false });
    });

    // Cuando los libros ya están casi quietos entran los sujetalibros por los lados y los aprietan
    if (!ESTANTERIA.matches) return; // en la pila de móvil no hay sujetalibros
    const [izq, der] = sujetalibros;
    const llegada = (libros.length - 1) * PAUSA + CAIDA * 0.6;
    const lista = libros[0].parentElement;
    gsap.set(izq, { x: -110, autoAlpha: 0 });
    gsap.set(der, { x: 110, autoAlpha: 0 });
    gsap.to([izq, der], { x: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(1.5)", delay: llegada });
    gsap.to(lista, { scaleX: 0.985, duration: 0.08, yoyo: true, repeat: 1, delay: llegada + 0.42, onComplete: () => gsap.set(lista, { clearProps: "transform" }) });
    gsap.to(balda, { y: 3, duration: 0.07, yoyo: true, repeat: 1, delay: llegada + 0.42, overwrite: false });
}

document.querySelectorAll(LISTAS).forEach((lista) => {
    if (lista.dataset.estanteria === "listo") return;
    lista.dataset.estanteria = "listo";
    crearEstanteria(lista);
});
