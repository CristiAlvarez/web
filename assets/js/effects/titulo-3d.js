// Título 3D (pen de GreenSock con SplitText): solo para el h1 de la portada
gsap.registerPlugin(SplitText);

// Velocidad del efecto: 1 = la del pen original, 0.5 = el doble de lento
const VELOCIDAD = 0.5;

const lineas = gsap.utils.toArray(".titulo-3d .line");

if (lineas.length) {
    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let splits = [];
    let tl;
    let anchoAnterior = window.innerWidth;

    function crear() {
        if (reducirMovimiento) {
            gsap.set(lineas.slice(1), { display: "none" }); // título quieto, sin copias
            return;
        }
        splits = lineas.map((linea) => new SplitText(linea, { type: "chars", charsClass: "char" }));

        // El radio del "tubo" depende del tamaño de letra (como en el pen original)
        const tamano = parseFloat(getComputedStyle(lineas[0]).fontSize);
        const transformOrigin = `50% 50% ${-tamano * 0.7}`;

        gsap.set(lineas, { perspective: 700, transformStyle: "preserve-3d" });

        tl = gsap.timeline({ repeat: -1 });
        tl.timeScale(VELOCIDAD);
        splits.forEach((split, i) => {
            tl.fromTo(
                split.chars,
                { rotationX: -90 },
                { rotationX: 90, stagger: 0.08, duration: 0.9, ease: "none", transformOrigin },
                i * 0.45, // desfase entre líneas
            );
        });
    }

    function limpiar() {
        tl?.kill();
        splits.forEach((split) => split.revert());
        splits = [];
    }

    // Esperar a la tipografía, para que SplitText mida bien las letras
    document.fonts.ready.then(crear);

    // Al cambiar el ancho de la ventana cambia el tamaño de letra: se recalcula
    let espera;
    window.addEventListener("resize", () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
            if (window.innerWidth === anchoAnterior || reducirMovimiento) return;
            anchoAnterior = window.innerWidth;
            limpiar();
            crear();
        }, 250);
    });
}
