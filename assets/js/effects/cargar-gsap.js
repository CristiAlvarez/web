// Carga GSAP (y los plugins que se pidan) solo si la página no lo trae ya.
// Varias partes de la web lo piden a la vez (menú, botones...): cada archivo se descarga una sola vez.
const BASE = "https://cdn.jsdelivr.net/npm/gsap@3.15/dist/";
const pendientes = (window.__cargasGsap ??= {});

function cargar(src, yaEsta) {
    if (yaEsta()) return Promise.resolve();
    return (pendientes[src] ??= new Promise((ok, fallo) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = ok;
        s.onerror = () => { delete pendientes[src]; fallo(new Error("No se pudo cargar " + src)); };
        document.head.append(s);
    }));
}

// plugins: nombres de los plugins de GSAP, en orden (p. ej. ["CustomEase", "CustomWiggle"])
export async function cargarGsap(plugins = []) {
    await cargar(BASE + "gsap.min.js", () => !!window.gsap);
    for (const nombre of plugins) await cargar(`${BASE}${nombre}.min.js`, () => !!window[nombre]);
}
