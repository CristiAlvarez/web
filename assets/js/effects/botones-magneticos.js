// Botones magnéticos (pen "Overwrite / Dynamic Tweens" de GreenSock).
// Cada botón de un <form> (Calcular, Borrar...) se siente atraído por el ratón cuando este se acerca:
//  · El botón sigue al puntero dentro de una zona algo mayor que él (0.4 s, power2.out).
//  · El texto se desplaza un poco más que el botón, lo que da sensación de profundidad.
//  · Al salir de la zona vuelve a su sitio con un rebote elástico (0.7 s, elastic.out).
//  · Al entrar (o al enfocarlo con el teclado) hace un meneo que se va apagando (CustomWiggle).
//  · Todas las animaciones usan overwrite: "auto": cada una solo anula las de sus propias propiedades,
//    así el meneo (rotación) no se corta cuando el botón sigue moviéndose (x / y).
//
// Uso: <script type="module" src="…/effects/botones-magneticos.js"></script>
// No hay que tocar el HTML: el texto de cada botón se envuelve en un <span> al iniciar.
// Para dejar un botón sin efecto: data-magnetico="no".
// Con "reducir movimiento" no se hace nada. En pantallas táctiles solo hay el efecto de pulsación.

import { cargarGsap } from "./cargar-gsap.js";

const BOTONES = "form button:not([data-magnetico='no'])";
const MARGEN = 16; // px que la zona magnética sobresale del botón por cada lado
const RECORRIDO_X = 10; // desplazamiento máximo del botón (px); el pen usa 0.4 × la posición del ratón
const RECORRIDO_Y = 8;
const TEXTO_EXTRA = 0.6; // el texto se mueve un 60 % más (en el pen: 0.24 frente a 0.4)
const REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)");

const ESTILOS = `
/* GSAP mueve los botones con transform: se quita esa propiedad de las transiciones del CSS para que no se pelee con él */
button.mag-btn {
    transition-property: box-shadow, background, background-color, color, filter, opacity !important;
    touch-action: manipulation;
}
.mag-texto { display: inline-block; pointer-events: none; }
`;

const style = document.createElement("style");
style.textContent = ESTILOS;
document.head.append(style);

function envolverTexto(btn) {
    const span = document.createElement("span");
    span.className = "mag-texto";
    span.append(...btn.childNodes);
    btn.append(span);
    btn.classList.add("mag-btn");
    // Para que el botón activo pase por encima de su vecino (no cambia el diseño)
    if (getComputedStyle(btn).position === "static") btn.style.position = "relative";
    return span;
}

async function iniciar() {
    const botones = [...document.querySelectorAll(BOTONES)];
    if (!botones.length) return;

    try {
        await cargarGsap();
    } catch {
        console.warn("No se pudo cargar GSAP: los botones se quedan como estaban");
        return;
    }

    // El meneo necesita CustomEase + CustomWiggle (gratis desde GSAP 3.13). Si fallan, el resto del efecto sigue.
    let meneo = false;
    try {
        await cargarGsap(["CustomEase", "CustomWiggle"]);
        gsap.registerPlugin(CustomEase, CustomWiggle);
        CustomWiggle.create("mag-meneo", { wiggles: 6, type: "easeOut" });
        meneo = true;
    } catch {
        console.warn("Sin CustomWiggle: los botones no se menean al acercarse");
    }

    const items = botones.map((btn) => ({ btn, texto: envolverTexto(btn), dentro: false }));

    function menear(btn) {
        if (!meneo) return;
        gsap.fromTo(btn, { rotation: 0 }, { rotation: 7, duration: 1.3, ease: "mag-meneo", overwrite: "auto" });
    }

    function seguir(it, nx, ny) {
        const dx = nx * Math.min(RECORRIDO_X, it.btn.offsetWidth * 0.12);
        const dy = ny * RECORRIDO_Y;
        gsap.to(it.btn, { x: dx, y: dy, duration: 0.4, ease: "power2.out", overwrite: "auto" });
        gsap.to(it.texto, { x: dx * TEXTO_EXTRA, y: dy * TEXTO_EXTRA, duration: 0.4, ease: "power2.out", overwrite: "auto" });
    }

    function soltar(it) {
        if (!it.dentro) return;
        it.dentro = false;
        gsap.to([it.btn, it.texto], { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
        gsap.delayedCall(0.7, () => {
            if (!it.dentro) it.btn.style.zIndex = "";
        });
    }

    function soltarTodos() {
        items.forEach(soltar);
    }

    // Posición del puntero → qué botón lo atrae. La zona se calcula con el hueco que el botón ocupa en reposo
    // (centro actual menos su desplazamiento), así la zona no se mueve con el botón y no hay "tembleque" en el borde.
    let ultimo = null;
    let pendiente = false;

    function procesar() {
        pendiente = false;
        if (!ultimo || REDUCIR.matches) return;
        const { x, y } = ultimo;
        let mejor = null;
        let mejorD = Infinity;

        for (const it of items) {
            const r = it.btn.getBoundingClientRect();
            const cx = r.left + r.width / 2 - gsap.getProperty(it.btn, "x");
            const cy = r.top + r.height / 2 - gsap.getProperty(it.btn, "y");
            const hw = it.btn.offsetWidth / 2 + MARGEN;
            const hh = it.btn.offsetHeight / 2 + MARGEN;
            const nx = (x - cx) / hw;
            const ny = (y - cy) / hh;
            if (Math.abs(nx) > 1 || Math.abs(ny) > 1) continue;
            const d = nx * nx + ny * ny;
            if (d < mejorD) {
                mejorD = d;
                mejor = { it, nx, ny };
            }
        }

        for (const it of items) if (!mejor || it !== mejor.it) soltar(it);
        if (!mejor) return;
        if (!mejor.it.dentro) {
            mejor.it.dentro = true;
            mejor.it.btn.style.zIndex = "2";
            menear(mejor.it.btn);
        }
        seguir(mejor.it, mejor.nx, mejor.ny);
    }

    function programar() {
        if (!pendiente) {
            pendiente = true;
            requestAnimationFrame(procesar);
        }
    }

    document.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return; // en táctil no hay "acercarse"
        ultimo = { x: e.clientX, y: e.clientY };
        programar();
    });
    // Al hacer scroll los botones se mueven bajo un puntero quieto
    window.addEventListener("scroll", programar, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
        ultimo = null;
        soltarTodos();
    });
    window.addEventListener("blur", () => {
        ultimo = null;
        soltarTodos();
    });

    // Pulsación: el botón se hunde un poco y rebota al soltar (vale también para táctil)
    let pulsado = null;
    const soltarPulsacion = () => {
        if (!pulsado) return;
        gsap.to(pulsado, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
        pulsado = null;
    };
    items.forEach((it) => {
        it.btn.addEventListener("pointerdown", () => {
            if (REDUCIR.matches) return;
            pulsado = it.btn;
            gsap.to(it.btn, { scale: 0.96, duration: 0.1, ease: "power2.out", overwrite: "auto" });
        });
        // Teclado: al llegar con Tab el botón se menea (solo con :focus-visible, no al hacer clic)
        it.btn.addEventListener("focus", () => {
            if (!REDUCIR.matches && it.btn.matches(":focus-visible")) menear(it.btn);
        });
    });
    document.addEventListener("pointerup", soltarPulsacion);
    document.addEventListener("pointercancel", soltarPulsacion);

    // Si el usuario activa "reducir movimiento" con la página abierta, todo vuelve a su sitio sin animar
    REDUCIR.addEventListener("change", () => {
        if (!REDUCIR.matches) return;
        gsap.killTweensOf(items.flatMap((it) => [it.btn, it.texto]));
        gsap.set(
            items.flatMap((it) => [it.btn, it.texto]),
            { clearProps: "transform" },
        );
        items.forEach((it) => (it.dentro = false));
    });
}

if (!REDUCIR.matches) iniciar();
