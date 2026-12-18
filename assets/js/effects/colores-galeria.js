// Lee los colores de las fotos de la galería y los pasa al CSS
// Carga el CSS de colores en cualquier página que importe este módulo
const hoja = document.createElement("link");
hoja.rel = "stylesheet";
hoja.href = new URL("../../css/colores-galeria.css", import.meta.url).href;
document.head.append(hoja);

const CLAVE = "colores-galeria";

function aplicarColor(color) {
    const raiz = document.documentElement.style;
    raiz.setProperty("--tono", color.tono);
    raiz.setProperty("--sat", color.sat);
    raiz.setProperty("--tono-2", color.tono2);
}

// Recupera el último color elegido en la galería
function leerColor() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE));
    } catch {
        return null;
    }
}

const guardado = leerColor();
if (guardado) aplicarColor(guardado);

document.addEventListener("DOMContentLoaded", () => {
    const fotos = document.querySelectorAll(".galeria figure");

    // La imagen puede venir por CSS (figure, ::before, ::after) o por <img>
    function buscarUrl(figura) {
        const img = figura.querySelector("img");
        if (img) return img.currentSrc || img.src;

        for (const pseudo of [null, "::before", "::after"]) {
            const estilo = getComputedStyle(figura, pseudo);
            for (const valor of [estilo.backgroundImage, estilo.content]) {
                const coincide = valor.match(/url\(["']?(.*?)["']?\)/);
                if (coincide) return coincide[1];
            }
        }
        return null;
    }

    // Agrupa los píxeles por tono y devuelve los dos más presentes
    function sacarColores(imagen) {
        const lienzo = document.createElement("canvas");
        lienzo.width = lienzo.height = 50;
        const ctx = lienzo.getContext("2d");
        ctx.drawImage(imagen, 0, 0, 50, 50);
        const datos = ctx.getImageData(0, 0, 50, 50).data;

        const grupos = Array.from({ length: 24 }, (_, i) => ({ tono: i * 15 + 7, peso: 0, sat: 0 }));

        for (let i = 0; i < datos.length; i += 4) {
            const [r, g, b] = [datos[i] / 255, datos[i + 1] / 255, datos[i + 2] / 255];
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const dif = max - min;
            const luz = (max + min) / 2;
            if (dif < 0.08 || luz < 0.1 || luz > 0.92) continue; // grises, negros y blancos

            let tono;
            if (max === r) tono = ((g - b) / dif + 6) % 6;
            else if (max === g) tono = (b - r) / dif + 2;
            else tono = (r - g) / dif + 4;

            const grupo = grupos[Math.floor((tono * 60) / 15) % 24];
            const sat = dif / (1 - Math.abs(2 * luz - 1));
            grupo.peso += dif;
            grupo.sat += sat * dif;
        }

        grupos.sort((a, b) => b.peso - a.peso);
        const primero = grupos[0];
        if (primero.peso === 0) return null;

        const distancia = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
        const segundo = grupos.find((g) => g.peso > 0 && distancia(g.tono, primero.tono) > 45) || primero;
        const sat = Math.min(65, Math.max(25, Math.round((primero.sat / primero.peso) * 100)));

        return { tono: primero.tono, sat: sat + "%", tono2: segundo.tono };
    }

    function pintarPagina(color) {
        aplicarColor(color);
        try {
            localStorage.setItem(CLAVE, JSON.stringify(color));
        } catch {
            console.warn("No se puede guardar el color");
        }
    }

    fotos.forEach((figura, indice) => {
        const url = buscarUrl(figura);
        if (!url) return console.warn("No encuentro la imagen de", figura);

        const imagen = new Image();
        imagen.crossOrigin = "anonymous";
        imagen.onload = () => {
            try {
                const color = sacarColores(imagen);
                if (!color) return;

                figura.style.setProperty("--tono-foto", color.tono);
                figura.style.setProperty("--sat-foto", color.sat);
                if (indice === 0 && !guardado) pintarPagina(color);

                // Al pasar el ratón, pulsar o enfocar, toda la página cambia de color
                figura.tabIndex = 0;
                ["mouseenter", "focus", "click"].forEach((evento) =>
                    figura.addEventListener(evento, () => pintarPagina(color))
                );
            } catch (error) {
                console.warn("No se pueden leer los píxeles (abre la página con un servidor local):", error);
            }
        };
        imagen.src = url;
    });
});
