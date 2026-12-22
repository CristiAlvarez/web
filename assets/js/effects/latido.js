// Latido del logo del pie: solo mientras el ratón está encima (o el enlace tiene el foco).
// Al salir no corta el golpe en curso: espera al final del ciclo (escala 1) para quitar la clase y que no dé un salto.
// En pantallas táctiles, un toque da un latido.

const ENLACE = ".contentinfo a.pattern";
const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");

const dentro = new WeakSet(); // enlaces con el ratón encima o con el foco

function empezar(enlace) {
    if (reducir.matches) return;
    dentro.add(enlace);
    enlace.classList.add("latiendo");
}

function parar(enlace) {
    dentro.delete(enlace);
    const figura = enlace.querySelector("figure");
    if (!figura || !figura.getAnimations().length) {
        enlace.classList.remove("latiendo");
        return;
    }
    figura.addEventListener(
        "animationiteration",
        () => {
            if (!dentro.has(enlace)) enlace.classList.remove("latiendo");
        },
        { once: true },
    );
}

// Delegación en document: el pie se inserta después de cargar la página
document.addEventListener("pointerover", (e) => {
    const enlace = e.target.closest?.(ENLACE);
    if (enlace) empezar(enlace);
});

document.addEventListener("pointerout", (e) => {
    const enlace = e.target.closest?.(ENLACE);
    if (enlace && !enlace.contains(e.relatedTarget)) parar(enlace);
});

document.addEventListener("focusin", (e) => {
    const enlace = e.target.closest?.(ENLACE);
    if (enlace && e.target.matches(":focus-visible")) empezar(enlace);
});

document.addEventListener("focusout", (e) => {
    const enlace = e.target.closest?.(ENLACE);
    if (enlace) parar(enlace);
});
