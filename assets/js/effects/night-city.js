// Night City: paralaje de pixel art con 4 capas que se desplazan a distinta velocidad.
//  · Capas (CC0, Sprite Pilot): cielo, lejos, medio y cerca. Todas se repiten sin costura en horizontal.
//  · Velocidad de cada capa = movimiento de la cámara × 0 (cielo), 0.2 (lejos), 0.5 (medio) y 1 (cerca), como indica el autor.
//  · La cámara avanza sola. Se puede arrastrar la escena con el ratón o el dedo (al soltar, sigue con la inercia),
//    y con las flechas ← → cuando el botón de pausa tiene el foco.
//  · Un botón permite pausar el movimiento (así no hay nada que se mueva sin que se pueda detener).
//  · Se dibuja en un <canvas> a la resolución real de la pantalla, pero con los píxeles sin suavizar (pixel art nítido).
//  · Solo se anima mientras la escena se ve en pantalla. Con "reducir movimiento" empieza en pausa.
//  · Además de noche, amanece, hace de día y atardece (ver "Ciclo de día y noche" más abajo). El botón de pausa también detiene el reloj.
//
// Uso en la página:
//   <figure class="night-city" data-night-city>
//       <figcaption>Night City</figcaption>
//   </figure>
//   <script type="module" src="…/assets/js/effects/night-city.js"></script>
// El script crea el canvas y el botón dentro del <figure>. Sin JavaScript solo se ve el pie de foto.
//
// Imágenes: las 4 capas están en assets/img/img-js/atropos/, en WebP y con los nombres de Sprite Pilot:
//   night-city-1-sky.webp · night-city-2-far.webp · night-city-3-middle.webp · night-city-4-near.webp
// Si tus archivos se llaman de otra forma o están en otra carpeta, cambia CARPETA y CAPAS aquí abajo.

const CARPETA = new URL("../../img/img-js/atropos/", import.meta.url);
const CAPAS = [
    { archivo: "night-city-1-sky.webp", velocidad: 0 },
    { archivo: "night-city-2-far.webp", velocidad: 0.2 },
    { archivo: "night-city-3-middle.webp", velocidad: 0.5 },
    { archivo: "night-city-4-near.webp", velocidad: 1 },
];

const ANCHO = 384; // px originales de cada capa
const ALTO = 216;
const VELOCIDAD_BASE = 26; // píxeles originales por segundo que avanza la cámara (la capa de delante)
const PASO_TECLA = 40; // píxeles originales que se mueve con cada pulsación de flecha
const MAX_DPR = 2;

// ---------------------------------------------------------------------------------------------------------------
//  Ciclo de día y noche
//  Las capas de Sprite Pilot son de noche. Para que amanezca se recolorean en el navegador (sin más imágenes):
//   · Cielo: cada color de su paleta se cambia por el del amanecer / día, y las estrellas y la luna se apagan.
//   · Edificios: se aclaran con bruma (más cuanto más lejos) y se tiñen de naranja al amanecer y al atardecer.
//   · Ventanas y farolas: cada una se apaga y se enciende a su hora, no todas a la vez.
//   · Sale un sol de pixel art por detrás de los edificios, cruza el cielo y se pone.
//  Una vuelta entera = DURACION_CICLO segundos: noche → amanecer → día → atardecer → noche.
//  Para que una escena se quede siempre de noche: <figure class="night-city" data-night-city data-ciclo="no">
//  Para empezar a otra hora (0 = noche, 0.2 = amanecer, 0.45 = mediodía, 0.73 = atardecer): data-fase="0.45"
// ---------------------------------------------------------------------------------------------------------------
const DURACION_CICLO = 70; // segundos que dura un día completo
const PASOS = 10; // veces por segundo que se recalculan los colores (el resto de fotogramas solo mueve la cámara)
const QTOT = DURACION_CICLO * PASOS;

// Reparto del día (fracciones de la vuelta)
const AMANECER = [0.08, 0.3]; // la luz sube
const ATARDECER = [0.62, 0.84]; // la luz baja
const SOL = [0.1, 0.7]; // el sol está en el cielo (y detrás de los edificios al principio y al final)

const suave = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
const mezcla = (a, b, t) => a + (b - a) * t;
const luzDe = (p) => (p < ATARDECER[0] ? suave(AMANECER[0], AMANECER[1], p) : 1 - suave(ATARDECER[0], ATARDECER[1], p));
const calidezDe = (luz) => Math.pow(4 * luz * (1 - luz), 1.6); // máxima con medio sol: el naranja del amanecer y del atardecer

// Cielo: de arriba (u = 0) a abajo (u = 1)
const CIELO_DIA = [[52, 112, 206], [104, 164, 234], [154, 202, 246], [214, 236, 252]];
const CIELO_CALIDO = [[58, 66, 140], [122, 92, 156], [212, 120, 140], [252, 170, 120], [255, 204, 140]];
const BRUMA = [205, 225, 248];
const TINTE = [255, 176, 120];

// Cómo se aclara cada capa de día: gam = cuánto se levantan los tonos oscuros (menos de 1 = más claro), h = cuánta bruma se le mezcla,
// k = cuánto se tiñe de naranja al amanecer y al atardecer, vidrio = color de una ventana apagada
const AJUSTE_CAPA = [
    null,
    { gam: 0.75, h: 0.5, k: 0.28, vidrio: [57, 59, 117] },
    { gam: 0.6, h: 0.25, k: 0.2, vidrio: [42, 48, 95] },
    { gam: 0.75, h: 0.08, k: 0.1, vidrio: [41, 48, 100] },
];

function escala(paradas, u) {
    const x = Math.min(0.9999, Math.max(0, u)) * (paradas.length - 1);
    const i = Math.floor(x);
    const t = x - i;
    return paradas[i].map((v, c) => mezcla(v, paradas[i + 1][c], t));
}

function aleatorio(semilla) {
    // mulberry32: números repetibles, para que cada ventana tenga siempre su hora
    let s = semilla >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function posicionSol(p) {
    const s = (p - SOL[0]) / (SOL[1] - SOL[0]);
    if (s <= 0 || s >= 1) return null;
    return { x: 312 - 240 * s, y: 168 - 150 * Math.sin(Math.PI * s) };
}

function leerPixeles(img) {
    const c = document.createElement("canvas");
    c.width = ANCHO;
    c.height = ALTO;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, ANCHO, ALTO);
    return x.getImageData(0, 0, ANCHO, ALTO).data; // lanza un error si el navegador no deja leer la imagen (p. ej. abierta con file://)
}

function lienzoSalida() {
    const canvas = document.createElement("canvas");
    canvas.width = ANCHO;
    canvas.height = ALTO;
    const ctx = canvas.getContext("2d");
    return { canvas, ctx, datos: ctx.createImageData(ANCHO, ALTO) };
}

// ---- Cielo: se analiza una vez (paleta de franjas, estrellas, luna) y luego solo se recoloca ----
function analizarCielo(d) {
    const n = ANCHO * ALTO;
    const cuenta = new Map();
    for (let px = 0, i = 0; px < n; px++, i += 4) {
        const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        cuenta.set(k, (cuenta.get(k) || 0) + 1);
    }
    const lumK = (k) => 0.3 * (k >> 16) + 0.59 * ((k >> 8) & 255) + 0.11 * (k & 255);
    const paleta = [...cuenta].filter(([, c]) => c >= 1500).map(([k]) => k).sort((a, b) => lumK(a) - lumK(b));
    if (paleta.length < 2) return null;
    const indice = new Map(paleta.map((k, i) => [k, i]));
    const N = paleta.length;
    const idx = new Int8Array(n).fill(-1);
    const filaIdx = new Int8Array(ALTO);
    for (let y = 0; y < ALTO; y++) {
        const conteo = new Array(N).fill(0);
        for (let x = 0; x < ANCHO; x++) {
            const px = y * ANCHO + x;
            const i = px * 4;
            const v = indice.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
            if (v !== undefined) {
                idx[px] = v;
                conteo[v]++;
            }
        }
        let mejor = y ? filaIdx[y - 1] : 0;
        let max = 0;
        conteo.forEach((c, v) => {
            if (c > max) {
                max = c;
                mejor = v;
            }
        });
        filaIdx[y] = mejor;
    }
    // Todo lo que no es de la paleta (estrellas, luna, rayas de nube) se guarda como "diferencia respecto al fondo"
    const ex = new Int16Array(n * 3);
    const clase = new Uint8Array(n); // 0 fondo · 1 estrella · 2 luna · 3 nube · 4 halo de la luna
    const candidato = new Uint8Array(n);
    for (let y = 0; y < ALTO; y++) {
        const f = paleta[filaIdx[y]];
        const fr = f >> 16, fg = (f >> 8) & 255, fb = f & 255;
        for (let x = 0; x < ANCHO; x++) {
            const px = y * ANCHO + x;
            if (idx[px] >= 0) continue;
            const i = px * 4;
            const er = d[i] - fr, eg = d[i + 1] - fg, eb = d[i + 2] - fb;
            ex[px * 3] = er;
            ex[px * 3 + 1] = eg;
            ex[px * 3 + 2] = eb;
            const l = 0.3 * er + 0.59 * eg + 0.11 * eb;
            clase[px] = l > 45 ? 1 : 3;
            if (l > 20) candidato[px] = 1;
        }
    }
    // La luna es el grupo de píxeles brillantes más grande
    const visto = new Uint8Array(n);
    let mejor = null;
    for (let s = 0; s < n; s++) {
        if (!candidato[s] || visto[s]) continue;
        const pila = [s];
        visto[s] = 1;
        let tam = 0, x0 = ANCHO, x1 = 0, y0 = ALTO, y1 = 0;
        while (pila.length) {
            const p = pila.pop();
            const px = p % ANCHO, py = (p / ANCHO) | 0;
            tam++;
            if (px < x0) x0 = px;
            if (px > x1) x1 = px;
            if (py < y0) y0 = py;
            if (py > y1) y1 = py;
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                    const qx = px + dx, qy = py + dy;
                    if (qx < 0 || qy < 0 || qx >= ANCHO || qy >= ALTO) continue;
                    const q = qy * ANCHO + qx;
                    if (candidato[q] && !visto[q]) {
                        visto[q] = 1;
                        pila.push(q);
                    }
                }
        }
        if (!mejor || tam > mejor.tam) mejor = { tam, x0, x1, y0, y1 };
    }
    if (mejor && mejor.tam > 100) {
        // La luna lleva un halo que está pintado con colores de la paleta del cielo (los de más abajo): hay que tratarlo aparte,
        // porque si no se vería como un anillo de otro color al cambiar la paleta
        const cx = (mejor.x0 + mejor.x1) / 2, cy = (mejor.y0 + mejor.y1) / 2;
        const R = Math.max(mejor.x1 - mejor.x0, mejor.y1 - mejor.y0) / 2 + 14;
        const permitidos = new Int32Array(ALTO); // colores de paleta que tiene cada fila fuera del círculo de la luna
        for (let y = 0; y < ALTO; y++)
            for (let x = 0; x < ANCHO; x++) {
                const v = idx[y * ANCHO + x];
                if (v >= 0 && (x - cx) ** 2 + (y - cy) ** 2 > R * R) permitidos[y] |= 1 << v;
            }
        for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(ALTO - 1, Math.ceil(cy + R)); y++)
            for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(ANCHO - 1, Math.ceil(cx + R)); x++) {
                if ((x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
                const px = y * ANCHO + x;
                if (idx[px] >= 0) {
                    // un color de paleta que no se usa en esa fila fuera de la luna es parte del halo
                    if (!((permitidos[y] >> idx[px]) & 1)) {
                        clase[px] = 4;
                        idx[px] = -1; // se rehace abajo con el fondo de su fila
                    }
                    continue;
                }
                const l = 0.3 * ex[px * 3] + 0.59 * ex[px * 3 + 1] + 0.11 * ex[px * 3 + 2];
                clase[px] = l > 70 ? 2 : 4; // 2 = la luna, 4 = su halo (se apaga antes)
            }
    }
    // Lo tenue (rayas de nube, halo de la luna) cuelga del color de fondo que tiene al lado en su fila, para conservar el punteado del degradado
    for (let y = 0; y < ALTO; y++) {
        for (let x = 0; x < ANCHO; x++) {
            const px = y * ANCHO + x;
            if (clase[px] !== 3 && clase[px] !== 4) continue;
            let j = -1;
            // El punteado del degradado es un tablero de ajedrez: se busca primero un vecino con la misma paridad de columna
            for (let paso = 2; paso >= 1 && j < 0; paso--) {
                for (let r = paso; r < ANCHO && j < 0; r += paso) {
                    for (const q of [x - r, x + r]) {
                        if (q < 0 || q >= ANCHO) continue;
                        const v = y * ANCHO + q;
                        if (clase[v] === 0 && idx[v] >= 0) {
                            j = idx[v];
                            break;
                        }
                    }
                }
            }
            if (j < 0) j = filaIdx[y];
            const k = paleta[j];
            const i = px * 4;
            idx[px] = j;
            ex[px * 3] = d[i] - (k >> 16);
            ex[px * 3 + 1] = d[i + 1] - ((k >> 8) & 255);
            ex[px * 3 + 2] = d[i + 2] - (k & 255);
        }
    }
    return { paleta, N, idx, filaIdx, ex, clase, ...lienzoSalida() };
}

function pintarCielo(S, luz, cal, sol) {
    const out = S.datos.data;
    const P = S.paleta.map((k, i) => {
        const u = i / (S.N - 1);
        const noche = [k >> 16, (k >> 8) & 255, k & 255];
        const dia = escala(CIELO_DIA, u);
        const calido = escala(CIELO_CALIDO, u);
        const peso = cal * (0.25 + 0.75 * u);
        return noche.map((v, c) => mezcla(mezcla(v, dia[c], luz), calido[c], peso));
    });
    const vis = [1, 1 - suave(0.05, 0.45, luz), 1 - suave(0.05, 0.5, luz), mezcla(1, 0.55, luz), 1 - suave(0, 0.3, luz)];
    for (let px = 0, i = 0; px < ANCHO * ALTO; px++, i += 4) {
        const t = S.clase[px];
        if (t === 0) {
            const c = P[S.idx[px]];
            out[i] = c[0];
            out[i + 1] = c[1];
            out[i + 2] = c[2];
        } else {
            // estrellas y luna se apoyan en el color de la fila; las rayas y el halo, en su color de paleta
            const c = P[t === 1 || t === 2 ? S.filaIdx[(px / ANCHO) | 0] : S.idx[px]];
            const v = vis[t];
            out[i] = c[0] + S.ex[px * 3] * v;
            out[i + 1] = c[1] + S.ex[px * 3 + 1] * v;
            out[i + 2] = c[2] + S.ex[px * 3 + 2] * v;
        }
        out[i + 3] = 255;
    }
    const ctx = S.ctx;
    ctx.putImageData(S.datos, 0, 0);
    if (sol) dibujarSol(ctx, sol, luz);
}

function discoPixel(ctx, cx, cy, r) {
    for (let dy = -r; dy <= r; dy++) {
        const w = Math.floor(Math.sqrt(r * r - dy * dy + 0.25));
        ctx.fillRect(Math.round(cx) - w, Math.round(cy) + dy, 2 * w + 1, 1);
    }
}

function dibujarSol(ctx, sol, luz) {
    const t = suave(0.1, 0.7, luz);
    const c = [mezcla(255, 255, t), mezcla(140, 246, t), mezcla(60, 205, t)].map(Math.round);
    const color = `rgb(${c[0]} ${c[1]} ${c[2]})`;
    ctx.fillStyle = color;
    // Halo en tres anillos, como se haría a mano en pixel art
    [[24, 0.07], [18, 0.1], [13, 0.16]].forEach(([r, a]) => {
        ctx.globalAlpha = a;
        discoPixel(ctx, sol.x, sol.y, r);
    });
    ctx.globalAlpha = 1;
    discoPixel(ctx, sol.x, sol.y, 9);
    ctx.fillStyle = `rgb(255 ${Math.round(mezcla(200, 252, t))} ${Math.round(mezcla(120, 225, t))})`;
    discoPixel(ctx, sol.x - 1, sol.y - 1, 6);
}

// ---- Edificios: una tabla de colores por canal (rápida) y una hora para cada ventana ----
function analizarCapa(d, semilla) {
    const n = ANCHO * ALTO;
    const luce = new Uint8Array(n);
    for (let px = 0, i = 0; px < n; px++, i += 4) {
        if (d[i + 3] < 200) continue;
        const mx = Math.max(d[i], d[i + 1], d[i + 2]);
        const mn = Math.min(d[i], d[i + 1], d[i + 2]);
        const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        if (lum > 150 && (mx - mn) / Math.max(mx, 1) > 0.25) luce[px] = 1;
    }
    const comp = new Int32Array(n).fill(-1);
    const rnd = aleatorio(semilla);
    const hora = [];
    const brillo = [];
    let nComp = 0;
    for (let s = 0; s < n; s++) {
        if (!luce[s] || comp[s] !== -1) continue;
        const pila = [s];
        const miembros = [];
        comp[s] = -2;
        while (pila.length) {
            const p = pila.pop();
            miembros.push(p);
            const px = p % ANCHO;
            const vecinos = [px > 0 ? p - 1 : -1, px < ANCHO - 1 ? p + 1 : -1, p - ANCHO, p + ANCHO];
            for (const q of vecinos) if (q >= 0 && q < n && luce[q] && comp[q] === -1) {
                comp[q] = -2;
                pila.push(q);
            }
        }
        // Las ventanas y farolas son pequeñas; algo grande (una puerta iluminada) se deja como está
        if (miembros.length > 30) {
            miembros.forEach((p) => (comp[p] = -3));
            continue;
        }
        miembros.forEach((p) => (comp[p] = nComp));
        hora.push(0.12 + 0.58 * rnd()); // luz del día a la que se apaga esta ventana
        brillo.push(0.88 + 0.24 * rnd());
        nComp++;
    }
    for (let p = 0; p < n; p++) if (comp[p] < 0) comp[p] = -1;
    return { comp, hora, brillo };
}

function tablaCanal(c, luz, cal, A) {
    const t = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) {
        const dia = 255 * Math.pow(v / 255, A.gam) * (1 - A.h) + BRUMA[c] * A.h;
        const gris = v + (dia - v) * luz;
        t[v] = gris + (TINTE[c] - gris) * A.k * cal;
    }
    return t;
}

function pintarCapa(C, luz, cal) {
    const A = C.ajuste;
    const T = [0, 1, 2].map((c) => tablaCanal(c, luz, cal, A));
    const b = C.base;
    const o = C.datos.data;
    const comp = C.comp;
    const enc = 1 - 0.2 * luz; // las luces se ven algo más apagadas con el cielo claro
    for (let px = 0, i = 0; px < ANCHO * ALTO; px++, i += 4) {
        const a = b[i + 3];
        if (a === 0) continue;
        const k = comp[px];
        let r = b[i], g = b[i + 1], bl = b[i + 2];
        let on = 0;
        if (k >= 0) {
            // ventana encendida a medias: la apagada es un cristal del color del edificio
            on = 1 - suave(C.hora[k] - 0.05, C.hora[k] + 0.05, luz);
            const j = C.brillo[k];
            const lr = r, lg = g, lb = bl;
            r = A.vidrio[0] * j;
            g = A.vidrio[1] * j;
            bl = A.vidrio[2] * j;
            o[i] = mezcla(T[0][r | 0], lr * enc, on);
            o[i + 1] = mezcla(T[1][g | 0], lg * enc, on);
            o[i + 2] = mezcla(T[2][bl | 0], lb * enc, on);
        } else {
            o[i] = T[0][r];
            o[i + 1] = T[1][g];
            o[i + 2] = T[2][bl];
        }
        o[i + 3] = a;
    }
    C.ctx.putImageData(C.datos, 0, 0);
}

// Todo lo necesario para recolorear una escena (cada <figure> tiene la suya, porque cada una puede ir a una hora distinta)
function prepararCiclo(imagenes) {
    const graduadas = imagenes.map((img, i) => {
        if (!img) return null;
        const d = leerPixeles(img);
        if (i === 0) {
            const S = analizarCielo(d);
            return S && { tipo: "cielo", ...S, clave: "" };
        }
        return { tipo: "capa", base: d, ajuste: AJUSTE_CAPA[i], ...analizarCapa(d, 1000 + i), ...lienzoSalida(), clave: "" };
    });
    return graduadas[0] ? graduadas : null; // sin el cielo analizado no se puede hacer el ciclo
}

const REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)");

const ESTILOS = `
.night-city {
    /* Mismo tamaño que los efectos Atropos de la galería: comparten --ancho-efecto (se define en atropos.css) */
    position: relative; overflow: hidden; width: 100%; max-width: var(--ancho-efecto, 44rem); margin: 0 auto;
    aspect-ratio: ${ANCHO} / ${ALTO};
    background: linear-gradient(#0b1030, #25285a 70%, #3b2f5c); /* cielo de repuesto mientras cargan las capas */
}
.night-city__lienzo {
    display: block; width: 100%; height: 100%; image-rendering: pixelated; cursor: grab;
    touch-action: pan-y; /* el scroll vertical de la página sigue funcionando; el horizontal mueve la cámara */
    -webkit-user-select: none; user-select: none;
}
.night-city--arrastrando .night-city__lienzo { cursor: grabbing; }

.night-city figcaption {
    position: absolute; left: 1rem; bottom: 0.8rem; margin: 0; padding: 0; pointer-events: none;
    font-weight: 800; font-size: clamp(1rem, 3.2vw, 1.9rem); letter-spacing: 0.12em; text-transform: uppercase; line-height: 1.1;
    color: #fff; -webkit-text-fill-color: #fff; text-shadow: 0 2px 0 rgb(0 0 0 / 0.65), 0 0 0.8rem rgb(0 0 0 / 0.55);
}

.night-city .night-city__pausa {
    position: absolute; right: 0.7rem; bottom: 0.7rem; display: grid; place-items: center;
    width: 2.6rem; height: 2.6rem; padding: 0; margin: 0; border: 0.12rem solid rgb(255 255 255 / 0.85); border-radius: 50%;
    background: rgb(8 10 30 / 0.62); color: #fff; box-shadow: none; transform: none; cursor: pointer;
    transition: background-color 0.2s;
}
.night-city .night-city__pausa:hover, .night-city .night-city__pausa:active { background: rgb(8 10 30 / 0.85); box-shadow: none; transform: none; }
.night-city .night-city__pausa:focus-visible { outline: 0.2rem solid var(--acento, #f2c14e); outline-offset: 0.2rem; }
.night-city__pausa svg { width: 1.1rem; height: 1.1rem; fill: currentColor; pointer-events: none; }
.night-city__pausa .nc-play { display: none; }
.night-city--pausado .night-city__pausa .nc-play { display: block; }
.night-city--pausado .night-city__pausa .nc-pause { display: none; }

.night-city__oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) { .night-city .night-city__pausa { transition: none; } }
`;

const style = document.createElement("style");
style.textContent = ESTILOS;
document.head.append(style);

function cargarImagen(url) {
    return new Promise((resolver) => {
        const img = new Image();
        img.onload = () => resolver(img);
        img.onerror = () => resolver(null);
        img.src = url;
    });
}

// Las capas se cargan una sola vez aunque haya varias escenas en la página
let capasPromesa = null;
function cargarCapas() {
    capasPromesa ??= Promise.all(CAPAS.map((c) => cargarImagen(new URL(c.archivo, CARPETA).href)));
    return capasPromesa;
}

const ICONO_PAUSA = `<svg class="nc-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>`;
const ICONO_PLAY = `<svg class="nc-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>`;

function iniciar(figura) {
    const lienzo = document.createElement("canvas");
    lienzo.className = "night-city__lienzo";
    lienzo.setAttribute("role", "img");
    lienzo.setAttribute("aria-label", "Ciudad en pixel art con edificios y una azotea con farolas. Las capas se desplazan a distinta velocidad y la escena pasa de la noche al amanecer, al día y otra vez a la noche.");

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "night-city__pausa";
    boton.innerHTML = ICONO_PAUSA + ICONO_PLAY;

    const ayuda = document.createElement("span");
    ayuda.className = "night-city__oculto";
    ayuda.id = `night-city-ayuda-${document.querySelectorAll(".night-city__lienzo").length}`;
    ayuda.textContent = "Con las flechas izquierda y derecha puedes mover la cámara. También puedes arrastrar la escena.";
    boton.setAttribute("aria-describedby", ayuda.id);

    figura.prepend(lienzo);
    figura.append(boton, ayuda);

    const ctx = lienzo.getContext("2d");
    let capas = [];
    let fuentes = []; // lo que se dibuja en cada capa: la imagen original o su versión recoloreada
    let graduadas = null; // datos para recolorear (null = la escena se queda de noche)
    const ciclo = figura.dataset.ciclo !== "no";
    let fase = Number.parseFloat(figura.dataset.fase);
    fase = Number.isFinite(fase) ? ((fase % 1) + 1) % 1 : 0; // 0 = noche, 1 = vuelta completa
    let escala = 1; // píxeles del canvas por cada píxel original
    let camara = 0; // posición de la cámara, en píxeles originales
    let velocidad = 0; // píxeles originales por segundo (con inercia)
    let pausado = REDUCIR.matches;
    let visible = false;
    let arrastrando = false;
    let ultimoT = 0;
    let fotograma = 0;

    function pintar() {
        const W = lienzo.width;
        const H = lienzo.height;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, W, H);
        const anchoCapa = ANCHO * escala;
        fuentes.forEach((img, i) => {
            if (!img) return;
            const desplazo = (((camara * CAPAS[i].velocidad * escala) % anchoCapa) + anchoCapa) % anchoCapa;
            // Las baldosas se colocan en píxeles enteros y cada una llega hasta el inicio de la siguiente: así no queda ninguna rendija entre ellas
            for (let k = 0; k * anchoCapa - desplazo < W; k++) {
                const izq = Math.round(k * anchoCapa - desplazo);
                const der = Math.round((k + 1) * anchoCapa - desplazo);
                ctx.drawImage(img, izq, 0, der - izq, H);
            }
        });
    }

    function ajustarTamano() {
        const ancho = lienzo.clientWidth;
        if (!ancho) return;
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const W = Math.round(ancho * dpr);
        const H = Math.round((W * ALTO) / ANCHO);
        if (lienzo.width === W && lienzo.height === H) return;
        lienzo.width = W;
        lienzo.height = H;
        escala = W / ANCHO;
        pintar();
    }

    // Recolorea las capas para la hora actual. Con todas = false solo hace una por fotograma, para no frenar la animación
    function sincronizar(todas) {
        if (!graduadas) return;
        const q = Math.floor(fase * QTOT) % QTOT;
        const p = q / QTOT;
        const luz = luzDe(p);
        const cal = calidezDe(luz);
        const sol = posicionSol(p);
        for (let i = 0; i < graduadas.length; i++) {
            const G = graduadas[i];
            if (!G) continue;
            const noche = luz === 0 && !(i === 0 && sol);
            if (noche) {
                fuentes[i] = capas[i];
                continue;
            }
            const clave = `${luz}|${cal}|${i === 0 && sol ? q : ""}`;
            if (G.clave === clave && fuentes[i] === G.canvas) continue;
            if (G.tipo === "cielo") pintarCielo(G, luz, cal, sol);
            else pintarCapa(G, luz, cal);
            G.clave = clave;
            fuentes[i] = G.canvas;
            if (!todas) break;
        }
    }

    function necesitaAnimar() {
        return visible && (arrastrando || !pausado || Math.abs(velocidad) > 0.05);
    }

    function paso(t) {
        fotograma = 0;
        const dt = Math.min((t - ultimoT) / 1000, 0.1) || 0;
        ultimoT = t;
        if (!arrastrando) {
            // La velocidad se acerca poco a poco a la de crucero: arranque suave y algo de inercia al soltar tras arrastrar.
            // En pausa frena en seguida y se queda del todo quieta.
            if (pausado) {
                velocidad *= Math.exp(-dt * 7);
                if (Math.abs(velocidad) < 0.4) velocidad = 0;
            } else {
                velocidad += (VELOCIDAD_BASE - velocidad) * (1 - Math.exp(-dt * 2.2));
            }
            camara += velocidad * dt;
        }
        if (graduadas && !pausado) {
            fase = (fase + dt / DURACION_CICLO) % 1;
            sincronizar(false);
        }
        pintar();
        if (necesitaAnimar()) fotograma = requestAnimationFrame(paso);
    }

    function despertar() {
        if (fotograma || !necesitaAnimar()) return;
        ultimoT = performance.now();
        fotograma = requestAnimationFrame(paso);
    }

    function fijarPausa(valor) {
        pausado = valor;
        figura.classList.toggle("night-city--pausado", pausado);
        boton.setAttribute("aria-label", pausado ? "Reanudar el movimiento de la ciudad" : "Pausar el movimiento de la ciudad");
        despertar();
    }

    // ---- Botón y teclado ----
    boton.addEventListener("click", () => fijarPausa(!pausado));
    boton.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        camara += e.key === "ArrowRight" ? PASO_TECLA : -PASO_TECLA;
        pintar();
        despertar();
    });

    // ---- Arrastrar con ratón o dedo ----
    let xAnterior = 0;
    let tAnterior = 0;
    lienzo.addEventListener("pointerdown", (e) => {
        if (e.button > 0) return;
        arrastrando = true;
        xAnterior = e.clientX;
        tAnterior = e.timeStamp;
        velocidad = 0;
        figura.classList.add("night-city--arrastrando");
        lienzo.setPointerCapture(e.pointerId);
    });
    lienzo.addEventListener("pointermove", (e) => {
        if (!arrastrando) return;
        const porPixel = ANCHO / lienzo.clientWidth; // píxeles originales por píxel de pantalla
        const dx = (e.clientX - xAnterior) * porPixel;
        const dt = (e.timeStamp - tAnterior) / 1000;
        xAnterior = e.clientX;
        tAnterior = e.timeStamp;
        camara -= dx; // se agarra el decorado: arrastrar a la derecha lleva la cámara a la izquierda
        if (dt > 0) velocidad += (-dx / dt - velocidad) * 0.4; // se recuerda la velocidad del gesto para lanzarla al soltar
        pintar();
    });
    const soltar = (e) => {
        if (!arrastrando) return;
        arrastrando = false;
        figura.classList.remove("night-city--arrastrando");
        if (e.timeStamp - tAnterior > 120) velocidad = 0; // se quedó quieto antes de soltar: no hay lanzamiento
        velocidad = Math.max(-600, Math.min(600, velocidad));
        despertar();
    };
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", soltar);

    // ---- Visibilidad y tamaño ----
    new IntersectionObserver(
        ([entrada]) => {
            visible = entrada.isIntersecting;
            if (visible) despertar();
        },
        { threshold: 0.05 }
    ).observe(figura);
    new ResizeObserver(ajustarTamano).observe(lienzo);
    REDUCIR.addEventListener?.("change", (e) => fijarPausa(e.matches));

    fijarPausa(pausado);
    ajustarTamano();

    cargarCapas().then((imagenes) => {
        capas = imagenes;
        fuentes = imagenes.slice();
        if (imagenes.every((img) => !img)) {
            console.warn(`Night City: no se han encontrado las capas en ${CARPETA.pathname}. Copia ahí las 4 imágenes (night-city-1-sky.webp … night-city-4-near.webp).`);
            return;
        }
        if (ciclo) {
            try {
                graduadas = prepararCiclo(imagenes);
                sincronizar(true);
            } catch (error) {
                graduadas = null; // p. ej. la página abierta con file://: el navegador no deja leer los píxeles y se queda de noche
                fuentes = imagenes.slice();
                console.warn("Night City: no se puede hacer el ciclo de día y noche, la escena se queda de noche.", error);
            }
        }
        ajustarTamano();
        pintar();
        despertar();
    });
}

document.querySelectorAll("[data-night-city]").forEach(iniciar);
