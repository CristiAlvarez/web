// Panel desplegable para "Temas" (pen "Height 0 to auto" de GreenSock).
// Se construye leyendo el menú que ya existe, así que nav.html no hay que tocarlo.
// Solo actúa en escritorio (≥1024px); en móvil sigue el menú de siempre.

const ESCRITORIO = window.matchMedia("(min-width: 1024px)");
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

let activo = false;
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

function activar() {
    cargarGsap()
        .then(() => {
            if (!ESCRITORIO.matches) return;
            activo = true;
            document.documentElement.classList.add("menu-panel");
            marcar(false);
        })
        .catch(() => console.warn("No se pudo cargar GSAP: se mantiene el menú normal"));
}

function desactivar() {
    cerrar(true);
    activo = false;
    document.documentElement.classList.remove("menu-panel");
}

ESCRITORIO.addEventListener("change", (e) => (e.matches ? activar() : desactivar()));
if (ESCRITORIO.matches) activar();
