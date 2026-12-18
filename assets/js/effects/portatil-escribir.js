// Portátil visto en perspectiva, con los colores del logo (dorado → morado de la paleta adaptativa).
// El article que lleva data-escribir="portatil" hace de PANTALLA (la tapa, algo inclinada hacia atrás);
// justo debajo se dibuja la base, con el teclado en perspectiva y el logo en la esquina inferior derecha.
// Mientras se escribe, cada carácter hunde y ilumina su tecla. Sin librerías.
// Colores: salen de --tono, --tono-2 y --sat (los mismos que usa el logo); se pueden cambiar con las --pt-*.

import { TRAZOS, GROSOR, ANCHO as LOGO_W, ALTO as LOGO_H } from "./logo-trazos.js";

export const ESTILOS_PORTATIL = `
[data-escribir].pt-pantalla-real, .escribir-portatil {
    --pt-dorado: hsl(var(--tono-2, 43) var(--sat, 45%) 42%);   /* extremo superior del degradado del logo */
    --pt-oscuro: hsl(var(--tono, 277) var(--sat, 45%) 32%);    /* extremo inferior del degradado del logo */
    --pt-linea:  hsl(var(--tono, 277) var(--sat, 45%) 22%);
    --pt-marco:  hsl(var(--tono, 277) var(--sat, 45%) 13%);
    --pt-papel:  hsl(var(--tono, 277) 45% 97%);
    --pt-suave:  hsl(var(--tono, 277) 32% 90%);
    --pt-borde:  hsl(var(--tono, 277) 26% 74%);
}
/* El article se convierte en la pantalla (tapa) del portátil, inclinada hacia atrás */
[data-escribir].pt-pantalla-real {
    --pt-bisel: clamp(0.5rem, 1.5vw, 0.85rem);
    position: relative; box-sizing: border-box; overflow-x: clip; /* sin overflow:hidden, para que la tapa crezca con el texto */
    width: 86%; max-width: 44.7rem; margin: 1.5rem auto 0;
    aspect-ratio: 16 / 9; /* proporción de pantalla; crece si el texto no cabe */
    padding: calc(var(--pt-bisel) + clamp(0.8rem, 2.2vw, 1.4rem));
    color: hsl(var(--tono, 277) var(--sat, 45%) 14%);
    border: 3px solid transparent; border-bottom: 0; border-radius: 18px 18px 0 0;
    /* pantalla blanca + canto de la tapa con el degradado del logo */
    background: linear-gradient(#fff, #fff) padding-box, linear-gradient(to bottom, var(--pt-dorado), var(--pt-oscuro)) border-box;
    /* el bisel oscuro alrededor de la pantalla */
    box-shadow: inset 0 0 0 var(--pt-bisel) var(--pt-marco);
    transform-origin: 50% 100%;
    transform: perspective(1500px) rotateX(-10deg); /* arriba más ancho: la tapa se inclina hacia atrás (ver ajustarPantalla) */
    /* el texto se adapta a la pantalla en vez de salirse */
    font-size: clamp(0.85rem, 0.55rem + 0.9vw, 1.05rem);
    overflow-wrap: anywhere;
}
[data-escribir].pt-pantalla-real::before { /* cámara */
    content: ""; position: absolute; top: calc(var(--pt-bisel) / 2 - 2px); left: 50%; width: 4px; height: 4px; margin-left: -2px;
    border-radius: 50%; background: var(--pt-dorado); opacity: 0.8;
}
[data-escribir].pt-pantalla-real :is(h1, h2, h3, h4) {
    font-size: clamp(1.15rem, 0.7rem + 1.8vw, 1.9rem); line-height: 1.15; letter-spacing: normal;
    margin: 0 0 0.5em; padding: 0; background: none; text-align: left; white-space: normal; max-width: 100%;
}
[data-escribir].pt-pantalla-real :is(p, li) { font-size: 1em; line-height: 1.45; margin: 0 0 0.7em; max-width: 100%; }
[data-escribir].pt-pantalla-real > :last-child { margin-bottom: 0; }
[data-escribir].pt-pantalla-real :is(h1, h2, h3, h4, p, li, a) { color: inherit; }
[data-escribir].pt-pantalla-real .letra.cursor::after { background: var(--pt-oscuro); }

/* La base, pegada justo debajo de la pantalla */
.escribir-portatil { display: block; width: 100%; max-width: 52rem; margin: 0 auto 2rem; padding: 0; line-height: 0; }
.escribir-portatil svg { display: block; width: 100%; height: auto; overflow: visible; }
.pt-sombra { fill: url(#pt-g-sombra); }
.pt-losa   { fill: url(#pt-g-losa); stroke: var(--pt-linea); stroke-width: 1.2; stroke-linejoin: round; }
.pt-base   { fill: var(--pt-papel); stroke: var(--pt-linea); stroke-width: 1.4; stroke-linejoin: round; }
.pt-hueco  { fill: var(--pt-suave); stroke: var(--pt-linea); stroke-width: 1.1; stroke-linejoin: round; }
.pt-bisagra{ fill: url(#pt-g-losa); stroke: var(--pt-linea); stroke-width: 1.1; stroke-linejoin: round; }
.pt-pad    { fill: var(--pt-papel); stroke: var(--pt-linea); stroke-width: 1; stroke-linejoin: round; }
.pt-lado   { fill: var(--pt-borde); stroke: var(--pt-linea); stroke-width: 0.9; stroke-linejoin: round; }
.pt-cara   { fill: var(--pt-papel); stroke: var(--pt-linea); stroke-width: 0.9; stroke-linejoin: round; transition: transform 0.07s, fill 0.07s; }
.pt-rotulo { font-family: ui-monospace, monospace; text-anchor: middle; fill: var(--pt-linea); opacity: 0.6; transition: transform 0.07s; pointer-events: none; }
.pt-viva .pt-cara   { fill: var(--pt-dorado); transform: translateY(1.5px); }
.pt-viva .pt-rotulo { fill: #fff; opacity: 1; transform: translateY(1.5px); }
.pt-logo   { fill: none; stroke: url(#pt-g-logo); stroke-linecap: round; stroke-linejoin: round; }
`;

// ---------------------------------------------------------------- perspectiva
// La superficie plana (460 × 226) se proyecta sobre un trapecio: el borde lejano (la bisagra) mide A veces el cercano.
const A = 0.86, K = 1 / A - 1;
const W = 460, BASE_H = 226, CX = W / 2;
const HS = 150; // alto visual de la superficie
const GROSOR_BASE = 9;
const AL_TOTAL = HS + GROSOR_BASE + 17;
const den = (v) => 1 + K * (1 - v);
const P = (x, y) => { const v = y / BASE_H, d = den(v); return [CX + (x - CX) / d, (HS * v) / d]; };
const escalaX = (y) => 1 / den(y / BASE_H);
const escalaY = (y) => ((HS / BASE_H) * (1 + K)) / den(y / BASE_H) ** 2;
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const pt = (p) => `${f1(p[0])} ${f1(p[1])}`;
const poli = (pts, dy = 0) => "M" + pts.map(([x, y]) => pt(P(x, y + dy))).join("L") + "Z";
const rect = (x, y, w, h, dy = 0) => poli([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], dy);

// ---------------------------------------------------------------- teclado
const PASO = 21.7, ALTO = 16.7, ANCHO_TECLA = 18.7;
const TECLADO = { w: 307.3, y: 21.7, h: 117 };
const X0 = (W - TECLADO.w) / 2 + 6.6;
const Y = [29, 50.7, 72.4, 94.1, 115.8];

const FILAS = [
    [..."1234567890'¡"].map((c) => [c, 1]).concat([["borrar", 1.5]]),
    [["tab", 1.5], ..."qwertyuiop`+"].map((c) => (Array.isArray(c) ? c : [c, 1])),
    [["mayus", 1.5], ..."asdfghjklñ´"].map((c) => (Array.isArray(c) ? c : [c, 1])).concat([["enter", 1]]),
    [["shiftI", 1.25], ..."<zxcvbnm,.-"].map((c) => (Array.isArray(c) ? c : [c, 1])).concat([["shiftD", 1.25]]),
    [["ctrlI", 1.25], ["win", 1.25], ["altI", 1.25], [" ", 6.25], ["altD", 1.25], ["ctrlD", 1.25], ["fn", 1]],
];

// Caracteres que se escriben con otra tecla
const EQUIV = { "!": "1", '"': "2", "·": "3", $: "4", "%": "5", "&": "6", "/": "7", "(": "8", ")": "9", "=": "0", "?": "'", "¿": "¡", ";": ",", ":": ".", _: "-", "*": "+", ">": "<", "…": ".", "—": "-", "–": "-", "«": "2", "»": "2", ç: "c", "\n": "enter", "\t": "tab" };
const CON_MAYUS = new Set([..."!\"·$%&/()=?¿;:_*>"]);
const MANO_IZQ = new Set([..."1234567890qwertasdfgzxcvb<º"].slice(0, 22)); // teclas de la mitad izquierda (para la tecla Mayús contraria)

// ---------------------------------------------------------------- dibujo
function esquinaRedondeada(a, esquina, b, r) {
    // a → esquina → b, con la esquina redondeada un radio r
    const u = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
    const d1 = u(esquina, a), d2 = u(esquina, b);
    const p1 = [esquina[0] + d1[0] * r, esquina[1] + d1[1] * r];
    const p2 = [esquina[0] + d2[0] * r, esquina[1] + d2[1] * r];
    return `L${pt(p1)}Q${pt(esquina)} ${pt(p2)}`;
}

function construirSVG() {
    const teclas = {};
    let keys = "";
    FILAS.forEach((fila, r) => {
        let x = X0;
        fila.forEach(([c, u]) => {
            const w = u * PASO - (PASO - ANCHO_TECLA);
            const cx = x + w / 2, cy = Y[r] + ALTO / 2;
            teclas[c] = { c };
            const [tx, ty] = P(cx, cy + 2.3);
            const rotulo = c.length === 1 && c !== " " ? `<text class="pt-rotulo" x="${f1(tx)}" y="${f1(ty)}" font-size="${f1(6.4 * escalaX(cy))}">${c === "<" ? "&lt;" : c}</text>` : "";
            keys += `<g data-t="${c}"><path class="pt-lado" d="${rect(x, Y[r], w, ALTO, 2.6)}"/><g class="pt-cara-g"><path class="pt-cara" d="${rect(x, Y[r], w, ALTO)}"/>${rotulo}</g></g>`;
            x += u * PASO;
        });
    });

    // contorno de la superficie: trapecio con las esquinas cercanas redondeadas
    const fL = P(1, 0), fR = P(W - 1, 0), nL = P(1, BASE_H), nR = P(W - 1, BASE_H);
    const r = 15;
    const base = `M${pt(fL)}${esquinaRedondeada(fL, nL, nR, r)}${esquinaRedondeada(nL, nR, fR, r)}L${pt(fR)}Z`;
    const losa = `M${pt([nL[0] + 1, nL[1] - 8])}L${pt([nL[0] + 1, nL[1] + GROSOR_BASE - 9])}Q${pt([nL[0] + 1, nL[1] + GROSOR_BASE])} ${pt([nL[0] + 12, nL[1] + GROSOR_BASE])}H${f1(nR[0] - 12)}Q${pt([nR[0] - 1, nR[1] + GROSOR_BASE])} ${pt([nR[0] - 1, nR[1] + GROSOR_BASE - 9])}L${pt([nR[0] - 1, nR[1] - 8])}Z`;

    // logo en la esquina inferior derecha, bajo el teclado
    const lw = 52, lh = lw * (LOGO_H / LOGO_W);
    const lx = TECLADO_DER - lw - 4, ly = 146;
    const [mx, my] = P(lx + lw / 2, ly + lh / 2);
    const s = lw / LOGO_W, sx = s * escalaX(ly + lh / 2), sy = s * escalaY(ly + lh / 2);
    const trazos = TRAZOS.map((d) => `<path d="${d}"/>`).join("");

    const svg = `<svg viewBox="0 0 ${W} ${AL_TOTAL}" xmlns="http://www.w3.org/2000/svg" focusable="false">
<defs>
<linearGradient id="pt-g-losa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:hsl(var(--tono-2, 43) var(--sat, 45%) 42%)"/><stop offset="1" style="stop-color:hsl(var(--tono, 277) var(--sat, 45%) 32%)"/></linearGradient>
<linearGradient id="pt-g-logo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${LOGO_H}"><stop offset="0.1" style="stop-color:hsl(var(--tono-2, 43) var(--sat, 45%) 42%)"/><stop offset="0.9" style="stop-color:hsl(var(--tono, 277) var(--sat, 45%) 32%)"/></linearGradient>
<radialGradient id="pt-g-sombra"><stop offset="0" stop-color="#000" stop-opacity="0.32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="pt-sombra" cx="${CX}" cy="${HS + GROSOR_BASE + 3}" rx="${CX - 8}" ry="9"/>
<path class="pt-losa" d="${losa}"/>
<path class="pt-base" d="${base}"/>
<path class="pt-bisagra" d="${rect(26, 0, W - 52, 11)}"/>
<path class="pt-hueco" d="${rect((W - TECLADO.w) / 2, TECLADO.y, TECLADO.w, TECLADO.h)}"/>
<path class="pt-pad" d="${rect(CX - 54.2, 150, 108.4, 64)}"/>
<g>${keys}</g>
<g transform="translate(${f1(mx)} ${f1(my)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-LOGO_W / 2} ${-LOGO_H / 2})"><g class="pt-logo" stroke-width="${f1(GROSOR * 2.3)}">${trazos}</g></g>
</svg>`;
    return { svg, teclas };
}
const TECLADO_DER = (W + TECLADO.w) / 2;

// ---------------------------------------------------------------- la tapa
// La inclinación de la tapa se calcula con su alto: así arriba siempre es ~5 % más ancha, sea cual sea el texto,
// y el borde superior no invade lo que hay encima (se compensa con el margen superior).
const ANGULO = 12, ENSANCHE = 1.05;
export function ajustarPantalla(el) {
    const poner = () => {
        const h = el.offsetHeight;
        if (!h) return;
        const sen = Math.sin((ANGULO * Math.PI) / 180), cos = Math.cos((ANGULO * Math.PI) / 180);
        const persp = (h * sen * ENSANCHE) / (ENSANCHE - 1);
        const sube = h * (cos * ENSANCHE - 1); // lo que sobresale el borde superior
        el.style.transform = `perspective(${persp.toFixed(0)}px) rotateX(${-ANGULO}deg)`;
        el.style.marginTop = `calc(1.5rem + ${Math.max(0, sube).toFixed(0)}px)`;
    };
    poner();
    if ("ResizeObserver" in window) new ResizeObserver(poner).observe(el);
}

// ---------------------------------------------------------------- el portátil
export function crearPortatil() {
    const { svg, teclas } = construirSVG();
    const figura = document.createElement("figure");
    figura.className = "escribir-portatil";
    figura.setAttribute("aria-hidden", "true"); // es decorativa
    figura.innerHTML = svg;

    const nodoTecla = {};
    figura.querySelectorAll("[data-t]").forEach((g) => (nodoTecla[g.dataset.t] = g));
    const temporizadores = {};

    function buscar(c) {
        let b = c.toLowerCase();
        if (b !== "ñ") b = b.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (EQUIV[c]) b = EQUIV[c];
        else if (EQUIV[b]) b = EQUIV[b];
        return teclas[b] ? { id: b, mayus: c !== c.toLowerCase() || CON_MAYUS.has(c) } : null;
    }
    function iluminar(id) {
        const g = nodoTecla[id];
        if (!g) return;
        g.classList.add("pt-viva");
        clearTimeout(temporizadores[id]);
        temporizadores[id] = setTimeout(() => g.classList.remove("pt-viva"), 110);
    }

    // Cada carácter hunde y ilumina su tecla (con Mayús cuando es mayúscula)
    function pulsar(c) {
        const r = buscar(c);
        if (!r) return;
        iluminar(r.id);
        if (r.mayus && r.id !== " ") iluminar(MANO_IZQ.has(r.id) ? "shiftD" : "shiftI");
    }
    function apagar() {}

    return { figura, pulsar, apagar };
}
