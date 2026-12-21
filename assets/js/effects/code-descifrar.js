// Texto que se "descifra": las etiquetas <code> (&lt;multiplicar&gt;, &lt;potencia&gt;...) aparecen como
// símbolos al azar y se van convirtiendo, de izquierda a derecha, en su texto real.
//  · Se dispara al entrar en pantalla (una vez), con un pequeño escalonado entre las del mismo bloque.
//  · Se repite al pasar el ratón por encima (o al tocar, en táctil).
//  · Solo se cambian los nodos de texto: si un <code> lleva algo dentro (como el <sup> de "(PI)") se conserva.
//  · La longitud del texto no cambia (los símbolos son ASCII y la fuente es monoespaciada), así que no hay saltos de línea.
//  · Con "reducir movimiento" activado no se hace nada y el texto se queda tal cual.
//  · El texto real está siempre en la página (buscador del navegador, lectores de pantalla...) salvo en el instante en que se anima.
//
// Uso: <script type="module" src="…/effects/code-descifrar.js"></script>
// Para dejar un <code> sin efecto: data-descifrar="no".

const SELECTOR = "main code:not([data-descifrar='no']):not(pre code)";
const SIMBOLOS = "01<>/{}+-=*#%&$@~^";
const PAUSA_ENTRE_MS = 140; // escalonado entre etiquetas que aparecen a la vez
const FOTOGRAMA_MS = 45; // cada cuánto cambian los símbolos al azar
const REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)");

const azar = () => SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)];

// Nodos de texto del <code>, con su texto final guardado
function nodosDeTexto(el) {
    const nodos = [];
    const rec = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (rec.nextNode()) {
        const nodo = rec.currentNode;
        if (nodo.data.trim()) nodos.push({ nodo, final: nodo.data });
    }
    return nodos;
}

// Pinta el texto con las primeras "reveladas" letras reales y el resto al azar (los espacios no se tocan)
function pintar(info, reveladas) {
    let n = 0;
    for (const { nodo, final } of info.nodos) {
        let s = "";
        for (const c of final) {
            s += n < reveladas || /\s/.test(c) ? c : azar();
            if (!/\s/.test(c)) n++;
        }
        nodo.data = s;
    }
}

function descifrar(el) {
    const info = el._descifrar;
    cancelAnimationFrame(info.raf);
    info.activo = true;
    const duracion = Math.min(1200, 350 + info.total * 45);
    const t0 = performance.now();
    let ultimo = -Infinity;

    const paso = (t) => {
        const p = Math.min((t - t0) / duracion, 1);
        if (p === 1) {
            pintar(info, info.total);
            info.activo = false;
            info.cifrado = false;
            return;
        }
        if (t - ultimo >= FOTOGRAMA_MS) {
            ultimo = t;
            pintar(info, Math.floor(p * info.total));
        }
        info.raf = requestAnimationFrame(paso);
    };
    info.raf = requestAnimationFrame(paso);
}

function iniciar() {
    if (REDUCIR.matches || !("IntersectionObserver" in window)) return;
    const etiquetas = [...document.querySelectorAll(SELECTOR)];
    if (!etiquetas.length) return;

    const visor = new IntersectionObserver(
        (entradas) => {
            let k = 0;
            for (const e of entradas) {
                const info = e.target._descifrar;
                if (!e.isIntersecting) {
                    // Estaba cifrado de antemano pero al final no se ve (p. ej. el menú empujó el contenido hacia abajo)
                    if (info.cifrado && !info.activo) {
                        pintar(info, info.total);
                        info.cifrado = false;
                    }
                    continue;
                }
                visor.unobserve(e.target);
                // Se cifra ya y se empieza a descifrar tras su turno, para no ver el texto real mientras espera
                info.activo = true;
                info.cifrado = true;
                pintar(info, 0);
                setTimeout(() => descifrar(e.target), k++ * PAUSA_ENTRE_MS);
            }
        },
        { threshold: 0.6 },
    );

    for (const el of etiquetas) {
        const nodos = nodosDeTexto(el);
        if (!nodos.length) continue;
        const total = nodos.reduce((suma, { final }) => suma + final.replace(/\s/g, "").length, 0);
        el._descifrar = { nodos, total, raf: 0, activo: false, cifrado: false };
        // Las que ya se ven al cargar se dejan "cifradas" de entrada, para que no haya un fogonazo del texto real.
        // El resto se queda con su texto real hasta que toque.
        const r = el.getBoundingClientRect();
        if (r.top >= 0 && r.bottom <= window.innerHeight) {
            pintar(el._descifrar, 0);
            el._descifrar.cifrado = true;
        }
        visor.observe(el);

        const repetir = () => {
            if (!REDUCIR.matches && !el._descifrar.activo) descifrar(el);
        };
        el.addEventListener("pointerenter", (ev) => ev.pointerType === "mouse" && repetir());
        el.addEventListener("click", repetir);
    }

    // Si activan "reducir movimiento" con la página abierta, todo vuelve al texto real
    REDUCIR.addEventListener("change", () => {
        if (!REDUCIR.matches) return;
        for (const el of etiquetas) {
            if (!el._descifrar) continue;
            cancelAnimationFrame(el._descifrar.raf);
            pintar(el._descifrar, el._descifrar.total);
        }
    });
}

iniciar();
