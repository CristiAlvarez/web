function iniciar(logo) {
    if (logo.dataset.vivus) return; // evita iniciarlo dos veces
    logo.dataset.vivus = "1";

    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let listo = false;
    let pendiente = false;

    // assets/js/effects/vivus.js → ../../svg/logo.svg = assets/svg/logo.svg
    const svg = new URL("../../svg/logo/logo2-blanco.svg", import.meta.url).href;

    const vivus = new window.Vivus(logo, {
        file: svg,
        type: "oneByOne",
        duration: 120,
        start: "manual",
        onReady: (v) => {
            listo = true;
            if (reducir) {
                v.finish();
                logo.classList.add("terminado");
            } else if (pendiente) {
                dibujar();
            }
        },
    });

    function dibujar() {
        if (reducir) return;
        if (!listo) {
            pendiente = true;
            return;
        }
        pendiente = false;
        if (vivus.getStatus() === "progress") return;

        logo.classList.remove("terminado");
        vivus.reset().play(1, () => logo.classList.add("terminado"));
    }

    new IntersectionObserver(
        ([entrada]) => {
            if (entrada.isIntersecting) dibujar();
        },
        { threshold: 0.4 },
    ).observe(logo);

    logo.addEventListener("mouseenter", dibujar);
    logo.addEventListener("click", dibujar);
}

/* Espera a que includes.html.js inserte el footer */
function buscar() {
    const logo = document.querySelector("#logo-footer");
    if (!logo) return false;
    iniciar(logo);
    return true;
}

if (!buscar()) {
    const observador = new MutationObserver(() => {
        if (buscar()) observador.disconnect();
    });
    observador.observe(document.documentElement, { childList: true, subtree: true });
}
