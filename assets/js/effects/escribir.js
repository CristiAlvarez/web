// Efecto de escritura a máquina (como Typed.js, sin el fondo de terminal).
// Se aplica a cualquier elemento con el atributo data-escribir: escribe su título y sus párrafos,
// letra a letra y con un cursor parpadeante, la primera vez que se ve en pantalla.
// Con data-escribir="portatil" (o "maquina") el propio article hace de pantalla de un portátil: debajo se dibuja
// la base con el teclado y dos manos que teclean cada letra mientras se escribe el texto.
// Sin librerías. Con "reducir movimiento" el texto se ve entero y la máquina queda quieta.

import { crearPortatil, ajustarPantalla, ESTILOS_PORTATIL } from "./portatil-escribir.js";

const VELOCIDAD_MS = 30; // tiempo por letra (menos = más rápido)
const PAUSA_COMA_MS = 120;
const PAUSA_PUNTO_MS = 320;
const PAUSA_BLOQUE_MS = 450; // entre el título y cada párrafo
const CURSOR_FINAL_MS = 3000; // el cursor desaparece pasado este tiempo (0 = se queda)

const ESTILOS = `
[data-escribir] .letra { opacity: 0; }
[data-escribir] .letra.escrita { opacity: 1; }
[data-escribir] .letra.cursor { position: relative; }
[data-escribir] .letra.cursor::after {
    content: "";
    position: absolute;
    left: 100%;
    top: 0.1em;
    height: 1em;
    width: 2px;
    margin-left: 1px;
    background: var(--principal, currentColor);
    animation: escribir-parpadeo 0.8s steps(1) infinite;
}
[data-escribir] .letra.cursor.inicio::after { left: 0; margin-left: 0; }
@keyframes escribir-parpadeo { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
    [data-escribir] .letra { opacity: 1; }
    [data-escribir] .letra.cursor::after { display: none; }
}
`;

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Envuelve cada letra en un <span>, respetando enlaces u otras etiquetas dentro del texto
function dividirEnLetras(elemento) {
    const letras = [];
    const recorrido = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
    const nodos = [];
    while (recorrido.nextNode()) nodos.push(recorrido.currentNode);

    nodos.forEach((nodo) => {
        const texto = nodo.textContent.replace(/\s+/g, " ");
        if (!texto.trim()) return;
        const trozo = document.createDocumentFragment();
        [...texto].forEach((c) => {
            const s = document.createElement("span");
            s.className = "letra";
            s.textContent = c;
            trozo.append(s);
            letras.push(s);
        });
        nodo.replaceWith(trozo);
    });
    return letras;
}

async function escribir(bloques, contenedor, maquina) {
    let anterior = null;
    contenedor.classList.add("escribiendo");
    for (const letras of bloques) {
        for (let i = 0; i < letras.length; i++) {
            const letra = letras[i];
            anterior?.classList.remove("cursor", "inicio");
            letra.classList.add("escrita", "cursor");
            anterior = letra;
            maquina?.pulsar(letra.textContent); // una tecla por carácter (el espacio, con los pulgares)

            const c = letra.textContent;
            let espera = VELOCIDAD_MS * (0.6 + Math.random() * 0.8); // ritmo algo humano
            if (c === "," || c === ";" || c === ":") espera += PAUSA_COMA_MS;
            if (c === "." || c === "!" || c === "?") espera += PAUSA_PUNTO_MS;
            await dormir(espera);
        }
        maquina?.pulsar("\n"); // Intro al acabar cada bloque
        await dormir(PAUSA_BLOQUE_MS);
    }
    contenedor.classList.remove("escribiendo"); // las manos dejan de pulsar
    maquina?.apagar();
    if (CURSOR_FINAL_MS > 0) {
        await dormir(CURSOR_FINAL_MS);
        anterior?.classList.remove("cursor");
    }
}

function preparar(contenedor) {
    // Con data-escribir="portatil": portátil al pie, a todo lo ancho del contenedor
    const modo = contenedor.dataset.escribir;
    const maquina = modo === "portatil" || modo === "maquina" ? crearPortatil() : null;
    if (maquina) {
        contenedor.classList.add("pt-pantalla-real"); // el article pasa a ser la pantalla
        contenedor.after(maquina.figura); // la base del portátil, justo debajo
        ajustarPantalla(contenedor); // inclinación de la tapa sin invadir lo de arriba
    }
    if (reducir) return; // texto entero, sin efecto

    // Los h3 no se escriben: se ven enteros desde el principio
    const bloques = [...contenedor.querySelectorAll("h1, h2, h4, p, li")].map(dividirEnLetras).filter((l) => l.length);
    if (!bloques.length) return;
    bloques[0][0].classList.add("cursor", "inicio"); // cursor parpadeando antes de empezar

    const observador = new IntersectionObserver(
        (entradas) => {
            if (!entradas.some((e) => e.isIntersecting)) return;
            observador.disconnect();
            escribir(bloques, contenedor, maquina);
        },
        { threshold: 0.35 },
    );
    observador.observe(contenedor);
}

const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function iniciar() {
    const estilo = document.createElement("style");
    estilo.textContent = ESTILOS + ESTILOS_PORTATIL;
    document.head.append(estilo);

    document.querySelectorAll("[data-escribir]").forEach(preparar);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
else iniciar();
