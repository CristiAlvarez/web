// Panel desplegable para "Temas" (pen "Height 0 to auto" de GreenSock).
// Se construye leyendo el menú que ya existe, así que nav.html no hay que tocarlo.
//  · Barra horizontal (≥40rem, como menu.css): panel que crece de altura 0 a "auto".
//  · Móvil (<40rem): el menú hamburguesa y sus submenús se despliegan con el mismo efecto.

const ESCRITORIO = window.matchMedia("(min-width: 40rem)");
const MOVIL = window.matchMedia("(max-width: 39.99rem)");
const REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)");
const DISPARADOR = "nav.principal > ul > li.has-sub > a";

// CSS del panel (como hace colores-galeria.js)
const hoja = document.createElement("link");
hoja.rel = "stylesheet";
hoja.href = new URL("../../css/menu-panel.css", import.meta.url).href;
document.head.append(hoja);

// GSAP: algunas páginas no lo cargan, así que se pide si falta
function cargarGsap() {
    if (window.gsap) return Promise.resolve();
    return new Promise((ok, fallo) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/gsap@3.15/dist/gsap.min.js";
        s.onload = ok;
        s.onerror = fallo;
        document.head.append(s);
    });
}

let activo = false; // modo panel (barra horizontal)
let movil = false; // modo móvil (hamburguesa)
let abierto = false;
let panel;
let tl;

function construirPanel() {
    const item = document.querySelector("nav.principal > ul > li.has-sub");
    const grupos = item ? [...item.querySelectorAll(":scope > ul > li")] : [];
    if (!grupos.length) return false;

    panel = document.createElement("div");
    panel.id = "menu-panel";
    panel.className = "menu-panel";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "Temas");

    const contenido = document.createElement("div");
    contenido.className = "menu-panel__contenido";

    grupos.forEach((grupo, i) => {
        const col = document.createElement("section");
        col.className = "menu-panel__col";

        const titulo = document.createElement("p");
        titulo.className = "menu-panel__titulo";
        titulo.id = `menu-panel-titulo-${i}`;
        titulo.textContent = grupo.querySelector(":scope > a").textContent.trim();

        const lista = document.createElement("ul");
        lista.setAttribute("aria-labelledby", titulo.id);
        grupo.querySelectorAll(":scope > ul a").forEach((enlace) => {
            const li = document.createElement("li");
            const copia = enlace.cloneNode(true);
            copia.classList.add("no-border");
            li.append(copia);
            lista.append(li);
        });

        col.append(titulo, lista);
        contenido.append(col);
    });

    panel.append(contenido);
    document.body.append(panel);

    const cols = panel.querySelectorAll(".menu-panel__col");
    gsap.set(cols, { y: 14 });

    // Igual que el pen: la altura va de 0 a "auto" y el contenido entra escalonado
    tl = gsap
        .timeline({
            paused: true,
            onReverseComplete: () => gsap.set(panel, { visibility: "hidden" }),
        })
        .to(panel, { height: "auto", duration: 1, ease: "power4.out" })
        .to(cols, { opacity: 1, y: 0, duration: 0.8, ease: "power4.inOut", stagger: 0.05 }, 0.3);

    tl.timeScale(REDUCIR.matches ? 50 : 1);
    return true;
}

function marcar(valor) {
    const disparador = document.querySelector(DISPARADOR);
    if (!disparador) return;
    disparador.setAttribute("aria-expanded", String(valor));
    disparador.setAttribute("aria-controls", "menu-panel");
}

function abrir() {
    if (!panel && !construirPanel()) return;
    abierto = true;
    marcar(true);
    gsap.set(panel, { visibility: "visible" });
    tl.play();
}

function cerrar(instantaneo = false) {
    abierto = false;
    marcar(false);
    if (!tl) return;
    if (instantaneo) {
        tl.pause(0);
        gsap.set(panel, { visibility: "hidden" });
    } else {
        tl.reverse();
    }
}

// Delegación de eventos: sigue funcionando aunque el menú se inserte después
document.addEventListener("click", (e) => {
    if (!activo) return;
    if (e.target.closest(DISPARADOR)) {
        e.preventDefault();
        abierto ? cerrar() : abrir();
    } else if (abierto && !e.target.closest(".menu-panel")) {
        cerrar();
    }
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && abierto) {
        cerrar();
        document.querySelector(DISPARADOR)?.focus();
    }
});

/* ---------- Móvil: despliegue animado de la lista y de los submenús ---------- */

const COLAPSABLES = "nav.principal > ul, nav.principal li.has-sub > ul";

// La lista que abre cada checkbox (#icon-menu o .sub-toggle)
const listaDe = (check) => check.parentElement.querySelector(":scope > ul");

function mostrar(ul, instantaneo = false) {
    const items = gsap.utils.toArray(ul.querySelectorAll(":scope > li"));
    gsap.killTweensOf(ul);
    gsap.killTweensOf(items);
    gsap.set(ul, { visibility: "visible" });

    if (instantaneo || REDUCIR.matches) {
        gsap.set(ul, { height: "auto" });
        gsap.set(items, { opacity: 1, y: 0 });
        ul.classList.add("menu-listo");
        return;
    }
    gsap.to(ul, { height: "auto", duration: 0.7, ease: "power4.out", onComplete: () => ul.classList.add("menu-listo") });
    gsap.fromTo(items, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: "power4.inOut", stagger: 0.05, delay: 0.15 });
}

function ocultar(ul, instantaneo = false) {
    ul.classList.remove("menu-listo");
    gsap.killTweensOf(ul);
    const fin = () => gsap.set(ul, { visibility: "hidden" });

    if (instantaneo || REDUCIR.matches) {
        gsap.set(ul, { height: 0 });
        fin();
        return;
    }
    gsap.to(ul, { height: 0, duration: 0.4, ease: "power4.inOut", onComplete: fin });
}

// Delegación: los checkbox de tu menu.css siguen mandando; aquí solo se anima
document.addEventListener("change", (e) => {
    if (!movil) return;
    const check = e.target.closest?.("#icon-menu, .sub-toggle");
    const ul = check && listaDe(check);
    if (ul) check.checked ? mostrar(ul) : ocultar(ul);
});

function activarMovil() {
    movil = true;
    document.documentElement.classList.add("menu-movil");
    // Si el navegador restauró algún checkbox marcado, se muestra su lista
    document.querySelectorAll("#icon-menu:checked, .sub-toggle:checked").forEach((c) => {
        const ul = listaDe(c);
        if (ul) mostrar(ul, true);
    });
}

function desactivarMovil() {
    movil = false;
    document.documentElement.classList.remove("menu-movil");
    // Se limpia lo que GSAP puso en línea para que menu.css vuelva a mandar en escritorio
    const listas = gsap.utils.toArray(COLAPSABLES);
    gsap.killTweensOf(listas);
    listas.forEach((ul) => {
        ul.classList.remove("menu-listo");
        gsap.set(ul, { clearProps: "height,visibility,overflow" });
        gsap.set(ul.querySelectorAll(":scope > li"), { clearProps: "opacity,transform" });
    });
}

/* ---------- Activación según el ancho ---------- */

function activarPanel() {
    activo = true;
    document.documentElement.classList.add("menu-panel");
    marcar(false);
}

function desactivarPanel() {
    cerrar(true);
    activo = false;
    document.documentElement.classList.remove("menu-panel");
}

function actualizar() {
    if (ESCRITORIO.matches && !activo) activarPanel();
    if (!ESCRITORIO.matches && activo) desactivarPanel();
    if (MOVIL.matches && !movil) activarMovil();
    if (!MOVIL.matches && movil) desactivarMovil();
}

cargarGsap()
    .then(() => {
        actualizar();
        ESCRITORIO.addEventListener("change", actualizar);
        MOVIL.addEventListener("change", actualizar);
    })
    .catch(() => console.warn("No se pudo cargar GSAP: se mantiene el menú normal"));
