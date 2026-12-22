#!/usr/bin/env node
/**
 * build.mjs · Resuelve los includes en la compilación (sin dependencias, Node 18+)
 *
 * Qué hace:
 *  1. Copia el sitio a /dist
 *  2. En cada .html rellena los elementos vacíos #header, #menu y #footer con sus parciales
 *  3. Sustituye {{root}} por la ruta relativa a la raíz según la profundidad de la página
 *  4. Cambia el <script> de includes.html.js por el de los efectos comunes (comunes.js): los parciales ya van
 *     incrustados, pero la paleta de colores, el panel del menú y el reloj se siguen cargando desde ahí
 *  5. Inyecta <link> y <script> comunes (p. ej. Vivus) en las páginas que los necesitan
 *
 * Uso:  node build.mjs
 */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

/* ---------- CONFIGURACIÓN ---------- */
const ORIGEN = "."; // raíz del sitio
const DESTINO = "dist"; // carpeta de salida

// id del elemento vacío → archivo parcial que se incrusta dentro
// (los mismos que carga assets/js/includes.html.js)
const PARCIALES = {
    header: "layouts/header.html",
    menu: "layouts/nav.html",
    footer: "layouts/footer.html",
};

// Script de includes que se sustituye en las páginas compiladas por el de efectos comunes
const SCRIPT_INCLUDES = /<script\b[^>]*includes\.html\.js[^>]*>\s*<\/script>[ \t]*\r?\n?/gi;
const SCRIPT_COMUNES = "assets/js/effects/comunes.js";

// Etiquetas que se inyectan automáticamente en cada página compilada.
//  si:    solo se inyectan si la página compilada contiene este texto
//  en:    "head" (antes de </head>) o "body" (antes de </body>)
//  clave: si la página ya contiene este texto, no se duplica la etiqueta
//  html:  admite {{root}}
const INYECCIONES = [
    {
        si: 'id="logo-footer"',
        etiquetas: [
            { en: "head", clave: "effects/vivus.css", html: '<link rel="stylesheet" href="{{root}}assets/css/effects/vivus.css" />' },
            {
                en: "head",
                clave: "vivus.min.js",
                html: '<!-- vivus: https://github.com/maxwellito/vivus -->\n<script src="https://cdnjs.cloudflare.com/ajax/libs/vivus/0.4.6/vivus.min.js" defer></script>',
            },
            { en: "body", clave: "effects/vivus.js", html: '<script type="module" src="{{root}}assets/js/effects/vivus.js"></script>' },
        ],
    },
];

// Rutas que no se publican
const EXCLUIR = [DESTINO, "node_modules", ".git", ".github", "build.mjs", "package.json", "package-lock.json", ...Object.values(PARCIALES)];
/* --------------------------------------------------------------------- */

const alPosix = (ruta) => ruta.split(sep).join("/");

function* archivos(dir) {
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
        const ruta = join(dir, entrada.name);
        const rel = alPosix(relative(ORIGEN, ruta));
        if (EXCLUIR.some((x) => rel === x || rel.startsWith(x + "/"))) continue;
        if (entrada.isDirectory()) yield* archivos(ruta);
        else yield rel;
    }
}

// Carga los parciales una sola vez
const parciales = {};
for (const [id, ruta] of Object.entries(PARCIALES)) {
    try {
        parciales[id] = readFileSync(join(ORIGEN, ruta), "utf8").trim();
    } catch {
        console.warn(`⚠ No se encuentra el parcial "${ruta}" (#${id}): se omite`);
    }
}

function compilar(html, rel) {
    const profundidad = rel.split("/").length - 1;
    const root = "../".repeat(profundidad); // "" en la raíz, "../" en un nivel, etc.

    // <header id="header"></header> → con el contenido del parcial
    for (const [id, contenido] of Object.entries(parciales)) {
        const vacio = new RegExp(`(<([a-z][a-z0-9]*)\\b[^>]*\\bid=["']${id}["'][^>]*>)\\s*(</\\2>)`, "i");
        html = html.replace(vacio, (_, apertura, _tag, cierre) => `${apertura}\n${contenido}\n${cierre}`);
    }

    html = inyectar(html);

    const comunes = `<script type="module" src="${root}${SCRIPT_COMUNES}"></script>\n`;
    return html.replace(/\{\{\s*root\s*\}\}/g, root).replace(SCRIPT_INCLUDES, () => comunes);
}

/** Añade las etiquetas de INYECCIONES antes de </head> y </body> (sin duplicarlas) */
function inyectar(html) {
    for (const grupo of INYECCIONES) {
        if (!html.includes(grupo.si)) continue;

        for (const lugar of ["head", "body"]) {
            const nuevas = grupo.etiquetas.filter((e) => e.en === lugar && !html.includes(e.clave)).map((e) => e.html);
            if (!nuevas.length) continue;

            const cierre = `</${lugar}>`;
            const pos = html.toLowerCase().lastIndexOf(cierre);
            if (pos === -1) continue;

            const bloque = nuevas.map((linea) => `        ${linea.replaceAll("\n", "\n        ")}`).join("\n");
            html = `${html.slice(0, pos).replace(/[ \t]*$/, "")}${bloque}\n    ${html.slice(pos)}`;
        }
    }
    return html;
}

rmSync(DESTINO, { recursive: true, force: true });

let paginas = 0;
let otros = 0;
for (const rel of archivos(ORIGEN)) {
    const salida = join(DESTINO, rel);
    mkdirSync(dirname(salida), { recursive: true });

    if (rel.endsWith(".html")) {
        writeFileSync(salida, compilar(readFileSync(join(ORIGEN, rel), "utf8"), rel));
        paginas++;
    } else {
        copyFileSync(join(ORIGEN, rel), salida);
        otros++;
    }
}

console.log(`✔ ${paginas} páginas compiladas y ${otros} archivos copiados en ${DESTINO}/`);
