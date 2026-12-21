// Galería con miniaturas (Thumbnails): un visor grande y, debajo, las miniaturas.
// Al cambiar de foto la imagen se "degrada": se va pixelando hasta quedar en grandes bloques,
// en ese momento se funde con la nueva y esta recupera la nitidez poco a poco.
//
// Uso: añadir data-thumbnails al <article> que contiene la lista <ul class="galeria">.
// Las fotos se leen de las propias miniaturas (su background-image), así que no hay que repetir rutas.
// Sin librerías (canvas). Con "reducir movimiento" el cambio es directo. Teclado: ← → en el visor o las miniaturas.

const DURACION_MS = 1100; // duración de la transición
const BLOQUE_MAX_RATIO = 1 / 16; // tamaño máximo del bloque, respecto al ancho del visor

const ESTILOS = `
.thumbs-escenario {
    position: relative; width: 100%; aspect-ratio: 16 / 9; max-height: 75vh; overflow: hidden;
    margin-top: 1rem; border-radius: 0.5rem; background: var(--superficie, rgb(206, 179, 179));
    box-shadow: 0 0.4rem 1.2rem rgb(0 0 0 / 0.25);
}
.thumbs-escenario canvas { display: block; width: 100%; height: 100%; }
.thumbs-flecha {
    position: absolute; top: 50%; translate: 0 -50%; width: 2.75rem; height: 2.75rem; padding: 0;
    border: 0; border-radius: 50%; cursor: pointer; font: 2rem/1 sans-serif;
    color: #fff; background: rgb(0 0 0 / 0.45); transition: background 0.2s, scale 0.2s;
}
.thumbs-flecha:hover, .thumbs-flecha:focus-visible { background: var(--acento, rgb(0 0 0 / 0.75)); scale: 1.08; }
.thumbs-ant { left: 0.75rem; }
.thumbs-sig { right: 0.75rem; }

/* Barra bajo el visor: a un lado el pie de foto y, al otro, las miniaturas */
.thumbs-barra { display: flex; align-items: center; gap: 1.25rem; margin-top: 0.9rem; }
.thumbs-pie { display: flex; flex-direction: column; flex: 0 0 8rem; margin: 0; line-height: 1.25; color: var(--principal, inherit); }
.thumbs-pie strong { font-size: 1.15rem; }
.thumbs-pie span { font-size: 0.9rem; opacity: 0.75; }
@media (max-width: 43.75rem) {
    .thumbs-barra { flex-direction: column; align-items: stretch; gap: 0.4rem; }
    .thumbs-pie { flex: none; flex-direction: row; align-items: baseline; justify-content: space-between; }
}

/* La lista de fotos pasa a ser una tira de miniaturas */
ul.galeria.galeria--miniaturas {
    flex: 1; min-width: 0; flex-wrap: nowrap; justify-content: safe center; gap: 0.6rem; list-style: none;
    /* Sin barras de scroll: la tira se sigue pudiendo deslizar en horizontal (táctil, rueda, teclado), pero nunca en vertical.
       El relleno vertical da sitio a la miniatura activa cuando se inclina o crece, y el margen negativo evita que la barra crezca. */
    margin: -0.6rem 0; padding: 0.9rem 0.6rem; overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
}
ul.galeria.galeria--miniaturas::-webkit-scrollbar { display: none; }
ul.galeria.galeria--miniaturas li { flex: 0 0 clamp(4.5rem, 17%, 10.5rem); min-width: 0; height: auto; aspect-ratio: 16 / 10; }
ul.galeria.galeria--miniaturas li figure.img-before {
    cursor: pointer; border-radius: 0.3rem; opacity: 0.55; outline: 3px solid transparent; outline-offset: 2px;
    transition: opacity 0.25s, outline-color 0.25s, transform 0.25s;
}
ul.galeria.galeria--miniaturas li figure.img-before::before { transition: transform 0.4s ease; }
ul.galeria.galeria--miniaturas li figure.img-before:hover { opacity: 0.9; transform: none; }
ul.galeria.galeria--miniaturas li figure.img-before:hover::before { transform: scale(1.12); }
ul.galeria.galeria--miniaturas li.activa figure.img-before { opacity: 1; outline-color: var(--acento, #b08a2e); }
ul.galeria.galeria--miniaturas li figure.img-before:focus-visible { outline-color: var(--principal, #4a2670); }
/* el pie de foto sigue ahí para los lectores de pantalla, pero no se ve */
ul.galeria.galeria--miniaturas figcaption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function urlDeFondo(figura) {
    const m = getComputedStyle(figura, "::before").backgroundImage.match(/url\(["']?(.*?)["']?\)/);
    return m ? m[1] : null;
}

function cargarImagen(url) {
    return new Promise((ok) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => ok(null); // si una foto falla, el visor la deja en blanco y sigue funcionando
        img.src = url;
    });
}

function iniciar(articulo) {
    const lista = articulo.querySelector("ul.galeria");
    if (!lista) return;
    const items = [...lista.querySelectorAll("li")];
    const figuras = items.map((li) => li.querySelector("figure"));
    const urls = figuras.map(urlDeFondo);
    // Si las hojas de estilos aún no han resuelto las imágenes, se reintenta al terminar de cargar la página
    if (urls.some((u) => !u)) {
        if (document.readyState !== "complete") window.addEventListener("load", () => iniciar(articulo), { once: true });
        return;
    }
    const textos = figuras.map((f, i) => f.querySelector("figcaption")?.textContent.trim() || `Foto ${i + 1}`);

    // ---- estructura ----
    const escenario = document.createElement("div");
    escenario.className = "thumbs-escenario";
    escenario.tabIndex = 0;
    escenario.setAttribute("role", "group");
    escenario.setAttribute("aria-roledescription", "visor de fotos");
    escenario.innerHTML = `<canvas role="img"></canvas>
        <button type="button" class="thumbs-flecha thumbs-ant" aria-label="Foto anterior">‹</button>
        <button type="button" class="thumbs-flecha thumbs-sig" aria-label="Foto siguiente">›</button>
        `;
    const barra = document.createElement("div");
    barra.className = "thumbs-barra";
    barra.innerHTML = `<p class="thumbs-pie" aria-live="polite"><strong></strong><span></span></p>`;
    lista.before(escenario);
    escenario.after(barra);
    barra.append(lista);
    lista.classList.add("galeria--miniaturas");
    lista.setAttribute("role", "group");
    lista.setAttribute("aria-label", "Miniaturas");

    const canvas = escenario.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const pieTexto = barra.querySelector(".thumbs-pie strong"), pieNum = barra.querySelector(".thumbs-pie span");
    const chica = lienzo(1, 1);
    const cctx = chica.getContext("2d");

    // ---- imágenes y niveles de reducción (para que al pixelar el color de cada bloque sea el promedio de la zona) ----
    const imagenes = urls.map(() => null);
    const listas = urls.map((u, i) => cargarImagen(u).then((img) => (imagenes[i] = img)));
    const niveles = new WeakMap();
    function nivelesDe(img) {
        const W = canvas.width, H = canvas.height;
        let n = niveles.get(img);
        if (n && n[0].width === W && n[0].height === H) return n;
        const base = lienzo(W, H);
        const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        const sw = W / s, sh = H / s;
        base.getContext("2d").drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, W, H);
        n = [base];
        for (let w = W, h = H; w > 8 && h > 8; ) {
            w = Math.ceil(w / 2); h = Math.ceil(h / 2);
            const c = lienzo(w, h);
            c.getContext("2d").drawImage(n[n.length - 1], 0, 0, w, h);
            n.push(c);
        }
        niveles.set(img, n);
        return n;
    }

    // Dibuja la foto i con bloques de tamaño b (1 = nítida) y opacidad alfa
    function dibujarFoto(i, b, alfa) {
        const img = imagenes[i];
        if (!img || alfa <= 0) return;
        const W = canvas.width, H = canvas.height;
        const n = nivelesDe(img);
        ctx.globalAlpha = alfa;
        if (b < 1.5) {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(n[0], 0, 0);
        } else {
            const k = Math.min(n.length - 1, Math.floor(Math.log2(b)));
            const w = Math.max(1, Math.round(W / b)), h = Math.max(1, Math.round(H / b));
            chica.width = w; chica.height = h;
            cctx.imageSmoothingQuality = "high";
            cctx.drawImage(n[k], 0, 0, n[k].width, n[k].height, 0, 0, w, h);
            ctx.imageSmoothingEnabled = false; // bloques bien marcados
            ctx.drawImage(chica, 0, 0, w, h, 0, 0, W, H);
        }
        ctx.globalAlpha = 1;
    }

    // ---- estado y animación ----
    let actual = 0, anim = null, raf = 0;

    function pintar() {
        ctx.fillStyle = getComputedStyle(escenario).backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (!anim) return dibujarFoto(actual, 1, 1);
        const p = Math.min(1, (performance.now() - anim.t0) / DURACION_MS);
        const pico = Math.max(8, canvas.width * BLOQUE_MAX_RATIO);
        const b = Math.pow(pico, Math.sin(Math.PI * p)); // 1 → pico → 1, de forma progresiva
        const a = suave(0.4, 0.6, p); // en lo más pixelado se cambia de foto
        dibujarFoto(anim.desde, b, 1);
        dibujarFoto(anim.hasta, b, a);
        if (p >= 1) { actual = anim.hasta; anim = null; }
    }
    function bucle() {
        pintar();
        raf = anim ? requestAnimationFrame(bucle) : 0;
    }

    async function ir(n) {
        n = (n + items.length) % items.length;
        if (anim) { actual = anim.hasta; anim = null; } // si había un cambio a medias, se da por terminado
        if (n === actual && !raf) return;
        marcar(n);
        await listas[n];
        if (reducir || !imagenes[n] || !imagenes[actual]) { actual = n; pintar(); return; }
        anim = { desde: actual, hasta: n, t0: performance.now() };
        if (!raf) raf = requestAnimationFrame(bucle);
    }

    function marcar(n, inicial = false) {
        items.forEach((li, i) => {
            li.classList.toggle("activa", i === n);
            figuras[i].setAttribute("aria-pressed", String(i === n));
        });
        pieTexto.textContent = textos[n];
        pieNum.textContent = `${n + 1} / ${items.length}`;
        canvas.setAttribute("aria-label", textos[n]);
        // Solo se desplaza la propia tira (en horizontal) para centrar la miniatura; nunca la página
        const tira = items[n].parentElement;
        if (tira.scrollWidth > tira.clientWidth) {
            const rt = tira.getBoundingClientRect();
            const ri = items[n].getBoundingClientRect();
            tira.scrollBy({ left: ri.left - rt.left - (rt.width - ri.width) / 2, behavior: reducir || inicial ? "auto" : "smooth" });
        }
    }

    // ---- tamaño ----
    function ajustar() {
        const r = escenario.getBoundingClientRect();
        if (!r.width) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(r.width * dpr);
        canvas.height = Math.round(r.height * dpr);
        pintar();
    }
    new ResizeObserver(ajustar).observe(escenario);

    // ---- eventos ----
    figuras.forEach((f, i) => {
        f.tabIndex = 0;
        f.setAttribute("role", "button");
        f.setAttribute("aria-label", textos[i]);
        f.addEventListener("click", () => ir(i));
    });
    escenario.querySelector(".thumbs-ant").addEventListener("click", () => ir((anim ? anim.hasta : actual) - 1));
    escenario.querySelector(".thumbs-sig").addEventListener("click", () => ir((anim ? anim.hasta : actual) + 1));
    articulo.addEventListener("keydown", (e) => {
        const dentro = e.target.closest(".thumbs-escenario, ul.galeria--miniaturas");
        if (!dentro) return;
        const ahora = anim ? anim.hasta : actual;
        if (e.key === "ArrowLeft") { e.preventDefault(); ir(ahora - 1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); ir(ahora + 1); }
        else if ((e.key === "Enter" || e.key === " ") && e.target.matches("figure")) { e.preventDefault(); ir(figuras.indexOf(e.target)); }
    });

    marcar(0, true);
    listas[0].then(ajustar);
}

function arrancar() {
    const estilo = document.createElement("style");
    estilo.textContent = ESTILOS;
    document.head.append(estilo);
    document.querySelectorAll("[data-thumbnails]").forEach(iniciar);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
else arrancar();
