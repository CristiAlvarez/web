// Intro: pantalla de bienvenida a pantalla completa, con el logo dibujándose trazo a trazo (DrawSVG).
//  · Sale solo la primera vez que se entra en la web en cada visita (por pestaña). Si pasas de una página a otra, ya no vuelve a salir.
//  · Mientras se dibuja el logo, la página queda tapada. Al terminar, una cortina se abre por la mitad y deja ver la página.
//  · Los colores son los de la paleta de la web (los últimos que se guardaron al cambiar de color en la galería).
//  · Se puede saltar con el botón "Saltar", pulsando en la pantalla, o con Escape o Intro.
//  · Con "reducir movimiento" no sale. Sin JavaScript tampoco: la página se ve directamente.
//  · Si algo falla (por ejemplo, no carga GSAP), se quita sola y la página se ve igual.
//
// Uso: UNA línea en el <head> de cada página donde quieras que pueda salir (la primera que se abra en la visita).
// Va como script normal, sin defer ni type="module", para que tape la página desde el primer momento:
//     <script src="assets/js/effects/intro.js"></script>          (en index.html)
//     <script src="../../assets/js/effects/intro.js"></script>    (en las páginas de temas/css/, temas/js/...)
// Necesita al lado cargar-gsap.js y logo-trazos.js (ya los tienes en la misma carpeta).
//
// Para probarla sin esperar a una visita nueva: añade ?intro a la dirección (index.html?intro). Con ?intro=no no sale.
// Cuando la cortina empieza a abrirse se lanza el evento "intro:abre" en document, y al terminar "intro:fin",
// por si quieres que algún efecto de la página espere a la intro.

(() => {
    const FRECUENCIA = "sesion"; // "sesion" = una vez por visita · "una-vez" = solo la primera vez que entra · "siempre" = en cada carga
    const CLAVE = "intro-vista";
    const CLAVE_COLOR = "colores-galeria"; // dónde guarda colores-galeria.js la paleta

    const script = document.currentScript;
    if (!script) return;
    const base = script.src;

    const raiz = document.documentElement;
    const parametros = new URLSearchParams(location.search);
    const forzar = parametros.has("intro") && parametros.get("intro") !== "no";
    const prohibir = parametros.get("intro") === "no";
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const almacen = () => (FRECUENCIA === "una-vez" ? localStorage : sessionStorage);
    function yaVista() {
        try {
            return FRECUENCIA !== "siempre" && almacen().getItem(CLAVE) === "1";
        } catch {
            return false;
        }
    }
    function marcarVista() {
        try {
            almacen().setItem(CLAVE, "1");
        } catch {
            /* sin almacenamiento: saldrá en cada carga */
        }
    }

    if (prohibir || (!forzar && (reducir || yaVista()))) return;
    marcarVista();

    // ---- Colores de la paleta de la web ----
    let color = { tono: 277, sat: "45%", tono2: 43 }; // los de reserva de colores-galeria.css
    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_COLOR));
        if (guardado && guardado.tono !== undefined) color = { ...color, ...guardado };
    } catch {
        /* se usan los de reserva */
    }
    const COLORES = {
        fondo: `hsl(${color.tono} ${color.sat} 14%)`,
        trazo: `hsl(${color.tono} ${color.sat} 95%)`,
        acento: `hsl(${color.tono2} 70% 62%)`,
    };

    // ---- Tapa la página ya, antes de que se vea nada ----
    const estilo = document.createElement("style");
    estilo.textContent = `
html.intro-activa { overflow: hidden !important; }
html.intro-cubierta::before { content: ""; position: fixed; inset: 0; z-index: 2147483646; background: ${COLORES.fondo}; }
.intro { position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center; overflow: hidden; color: ${COLORES.trazo}; cursor: pointer; }
.intro__panel { position: absolute; left: 0; right: 0; height: 50.5%; background: ${COLORES.fondo}; will-change: transform; }
.intro__panel--arriba { top: 0; }
.intro__panel--abajo { bottom: 0; }
.intro__centro { position: relative; display: grid; justify-items: center; gap: clamp(1rem, 3.5vh, 2.2rem); padding: 1rem; }
.intro__logo { display: block; height: min(58vh, 34rem); width: auto; max-width: 84vw; overflow: visible; filter: drop-shadow(0 0 1.4rem hsl(${color.tono2} 70% 55% / 0.35)); }
.intro__logo path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.intro__titulo { margin: 0; max-width: 90vw; text-align: center; font-weight: 600; font-size: clamp(0.75rem, 2.2vw, 1.05rem); letter-spacing: 0.35em; text-transform: uppercase; opacity: 0; }
.intro .intro__saltar { position: absolute; right: 1.25rem; bottom: 1.25rem; padding: 0.5rem 1.1rem; margin: 0; border: 0.1rem solid currentColor; border-radius: 2rem; background: transparent; box-shadow: none; transform: none; color: inherit; font: inherit; font-size: 0.85rem; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; opacity: 0.75; transition: opacity 0.2s; }
.intro .intro__saltar:hover, .intro .intro__saltar:focus-visible { opacity: 1; box-shadow: none; transform: none; }
.intro .intro__saltar:focus-visible { outline: 0.2rem solid ${COLORES.acento}; outline-offset: 0.2rem; }
`;
    document.head.append(estilo);
    raiz.classList.add("intro-activa", "intro-cubierta");

    // ---- Limpieza (se llama al terminar, al saltar o si algo falla) ----
    let intro = null;
    let lineas = [];
    let fin = false;
    const temporizadorSeguridad = setTimeout(() => limpiar(), 15000);

    function limpiar() {
        if (fin) return;
        fin = true;
        clearTimeout(temporizadorSeguridad);
        lineas.forEach((l) => l.kill());
        document.removeEventListener("keydown", alPulsarTecla);
        intro?.remove();
        document.querySelectorAll("body > [data-intro-inerte]").forEach((el) => {
            el.removeAttribute("inert");
            el.removeAttribute("data-intro-inerte");
        });
        raiz.classList.remove("intro-activa", "intro-cubierta");
        estilo.remove();
        document.dispatchEvent(new CustomEvent("intro:fin"));
    }

    function alPulsarTecla(e) {
        if (e.key === "Escape" || e.key === "Enter") saltar();
    }
    // Si se vuelve a la página con "atrás" y el navegador la recupera tal cual estaba, que no quede tapada
    window.addEventListener("pageshow", (e) => e.persisted && limpiar());

    let saltar = () => limpiar(); // se redefine cuando está todo montado

    // ---- Montaje ----
    const dom = new Promise((ok) =>
        document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", ok, { once: true }) : ok()
    );
    const cargada = new Promise((ok) =>
        document.readyState === "complete" ? ok() : window.addEventListener("load", ok, { once: true })
    );
    const conLimite = (promesa, ms) =>
        Promise.race([promesa, new Promise((_, fallo) => setTimeout(() => fallo(new Error("Tiempo agotado")), ms))]);

    async function preparar() {
        const [{ cargarGsap }, trazos] = await Promise.all([
            import(new URL("./cargar-gsap.js", base).href),
            import(new URL("./logo-trazos.js", base).href),
        ]);
        await cargarGsap(["DrawSVGPlugin"]);
        return trazos;
    }

    Promise.all([dom, conLimite(preparar(), 6000)])
        .then(([, trazos]) => montar(trazos))
        .catch((error) => {
            console.warn("Intro: no se puede mostrar, se sigue con la página.", error);
            limpiar();
        });

    function montar({ TRAZOS, GROSOR, ANCHO, ALTO }) {
        if (fin) return;
        gsap.registerPlugin(DrawSVGPlugin);
        const NS = "http://www.w3.org/2000/svg";

        intro = document.createElement("div");
        intro.className = "intro";
        intro.setAttribute("role", "dialog");
        intro.setAttribute("aria-modal", "true");
        intro.setAttribute("aria-label", "Bienvenida");
        intro.innerHTML = `
            <div class="intro__panel intro__panel--arriba"></div>
            <div class="intro__panel intro__panel--abajo"></div>
            <div class="intro__centro">
                <svg class="intro__logo" viewBox="0 0 ${ANCHO} ${ALTO}" aria-hidden="true" focusable="false"><g></g></svg>
                <p class="intro__titulo"></p>
            </div>
            <button type="button" class="intro__saltar">Saltar</button>`;

        const titulo = document.querySelector("#header h1, body > header h1");
        const textoTitulo = titulo ? titulo.textContent.trim() : "";
        intro.querySelector(".intro__titulo").textContent = textoTitulo;
        if (!textoTitulo) intro.querySelector(".intro__titulo").remove();

        const grupo = intro.querySelector("g");
        TRAZOS.forEach((d) => {
            const p = document.createElementNS(NS, "path");
            p.setAttribute("d", d);
            p.setAttribute("stroke-width", GROSOR * 1.1);
            grupo.append(p);
        });

        // La página que hay debajo no se puede tocar ni leer con lector de pantalla mientras dure la intro
        [...document.body.children].forEach((el) => {
            if (!el.hasAttribute("inert")) {
                el.setAttribute("inert", "");
                el.setAttribute("data-intro-inerte", "");
            }
        });
        document.body.append(intro);
        raiz.classList.remove("intro-cubierta"); // ahora tapa el propio elemento, con el mismo color
        document.addEventListener("keydown", alPulsarTecla);
        intro.querySelector(".intro__saltar").focus({ preventScroll: true });

        const paths = gsap.utils.toArray(".intro__logo path", intro);
        const tituloEl = intro.querySelector(".intro__titulo");
        const logo = intro.querySelector(".intro__logo");
        const saltarBtn = intro.querySelector(".intro__saltar");
        const arriba = intro.querySelector(".intro__panel--arriba");
        const abajo = intro.querySelector(".intro__panel--abajo");

        gsap.set(paths, { stroke: COLORES.acento, drawSVG: "0% 0%" });

        // 1) Se dibuja el logo (raíces → copa) y los trazos pasan del color de acento al claro. 2) Aparece el título
        const dibujo = gsap.timeline({ defaults: { ease: "power1.inOut" }, onComplete: () => esperarYSalir() });
        dibujo
            .to(paths, { drawSVG: "0% 100%", duration: 1.0, stagger: { amount: 1.3 } }, 0.15)
            .to(paths, { stroke: COLORES.trazo, duration: 0.9, stagger: { amount: 0.6 }, ease: "none" }, 1.5)
            .to(tituloEl, { opacity: 0.9, duration: 0.8, ease: "power1.out" }, 1.7)
            .to({}, { duration: 0.4 }); // un momento para verlo entero
        lineas.push(dibujo);

        let saliendo = false;
        function esperarYSalir() {
            // Si la página aún está cargando imágenes, se espera un poco más (máximo 2,5 s) para que al abrir la cortina ya esté lista
            Promise.race([cargada, new Promise((ok) => setTimeout(ok, 2500))]).then(() => salir(false));
        }

        function salir(rapido) {
            if (saliendo || fin) return;
            saliendo = true;
            document.removeEventListener("keydown", alPulsarTecla);
            dibujo.kill();
            const d = rapido ? 0.55 : 0.95;
            const cortina = gsap.timeline({ onComplete: limpiar });
            lineas.push(cortina);
            cortina
                .to([logo, tituloEl, saltarBtn].filter(Boolean), { opacity: 0, scale: 1.04, duration: rapido ? 0.25 : 0.45, ease: "power1.in" })
                .add(() => document.dispatchEvent(new CustomEvent("intro:abre")), ">-0.05")
                .to(arriba, { yPercent: -100, duration: d, ease: "power3.inOut" }, "<")
                .to(abajo, { yPercent: 100, duration: d, ease: "power3.inOut" }, "<");
        }

        saltar = () => salir(true);
        intro.addEventListener("click", () => saltar());
    }
})();
