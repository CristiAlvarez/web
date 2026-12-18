import "../js/effects/colores-galeria.js";
import "../js/effects/menu-panel.js";
import "../js/effects/reloj.js";

const root = new URL("../../", import.meta.url);

async function includeHTML(selector, path) {
    const destino = document.querySelector(selector);

    // Si la página no tiene ese contenedor (p. ej. el menú de index.html, que lleva su nav escrito a mano), se deja como está
    if (!destino) return;

    const response = await fetch(new URL(path, root));

    if (!response.ok) {
        throw new Error(`Error cargando ${path}: ${response.status}`);
    }

    const html = await response.text();
    destino.innerHTML = html.replaceAll("{{root}}", root.href);
}

await Promise.all([includeHTML("#header", "layouts/header.html"), includeHTML("#menu", "layouts/nav.html"), includeHTML("#footer", "layouts/footer.html")]);
