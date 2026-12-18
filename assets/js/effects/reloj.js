// Hora real y contador de tiempo en la web, arriba a la derecha junto al menú.
// El contador sigue sumando al cambiar de página y se reinicia al cerrar la pestaña.
//
// Va dentro de un Shadow DOM: así ninguna regla global de la web (span, time, div…
// de mediaqueris.css, tipografia.css, etc.) puede ocultarlo o cambiarle el estilo.
// Los colores de la paleta (--oscuro, --fondo, --tono…) sí le llegan, porque las
// variables CSS atraviesan el Shadow DOM.

const ESTILOS = `
:host {
    all: initial; /* parte de cero: no hereda nada de la web */
    position: fixed;
    top: 0;
    right: 4vw; /* mismo margen lateral que la barra del menú */
    z-index: 3;
    height: 3.5rem; /* alto de la barra */
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-end;
    font-family: var(--ff-montserrat, "Montserrat", sans-serif);
    font-variant-numeric: tabular-nums; /* los dígitos no "bailan" */
    line-height: 1.2;
    color: var(--oscuro, #222); /* móvil: barra clara */
    pointer-events: none; /* no tapa los clics del menú */
    user-select: none;
}

.hora {
    display: block;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.03em;
}

.visita {
    display: block;
    font-size: 0.82rem;
    font-weight: 600;
    white-space: nowrap;
    color: var(--principal, #5b3a8c); /* móvil: barra clara */
}

.etiqueta {
    font-weight: 400;
}

@media (min-width: 700px) {
    :host { right: 7.5vw; }
}

@media (min-width: 1024px) {
    :host { right: 10vw; }
}

/* Barra horizontal (≥40rem): fondo oscuro, texto claro */
@media (min-width: 40rem) {
    :host { color: var(--fondo, #fff); }
    /* El contador en el color de acento, para distinguirlo de la hora */
    .visita { color: hsl(var(--tono-2, 43) var(--sat, 45%) 72%); }
}

/* En pantallas muy estrechas solo se muestra el tiempo */
@media (max-width: 25rem) {
    .etiqueta { display: none; }
}
`;

const CLAVE = "tiempo-web-inicio";

function momentoDeEntrada() {
    try {
        let t = Number(sessionStorage.getItem(CLAVE));
        if (!t) {
            t = Date.now();
            sessionStorage.setItem(CLAVE, t);
        }
        return t;
    } catch {
        return Date.now(); // sin almacenamiento: cuenta solo desde esta página
    }
}

const entrada = momentoDeEntrada();
const dos = (n) => String(n).padStart(2, "0");

function formatear(ms) {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return (h ? `${h}:${dos(m)}` : dos(m)) + `:${dos(s % 60)}`;
}

// Etiqueta propia (no es ninguna etiqueta HTML conocida), para que tampoco le afecten reglas como "div { … }"
const caja = document.createElement("reloj-web");
caja.setAttribute("role", "group");
caja.setAttribute("aria-label", "Hora actual y tiempo en la web");

const sombra = caja.attachShadow({ mode: "open" });
sombra.innerHTML = `
    <style>${ESTILOS}</style>
    <time class="hora"></time>
    <span class="visita" title="Tiempo que llevas cotilleando"><span class="etiqueta">Cotilleando...</span> <span class="tiempo"></span></span>`;
document.body.append(caja);

const hora = sombra.querySelector(".hora");
const tiempo = sombra.querySelector(".tiempo");

function actualizar() {
    const ahora = new Date();
    const hhmm = ahora.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    const saludo = ahora.getHours() % 12 === 1 ? "Es la " : "Son las "; // la 1 va en singular
    hora.textContent = saludo + hhmm;
    hora.dateTime = ahora.toTimeString().slice(0, 5);
    tiempo.textContent = formatear(Date.now() - entrada);
}

// Se actualiza justo al cambiar cada segundo
function ciclo() {
    actualizar();
    setTimeout(ciclo, 1000 - (Date.now() % 1000));
}
ciclo();

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) actualizar(); // al volver a la pestaña se pone al día
});
