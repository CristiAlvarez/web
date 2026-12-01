import { CONFIG } from "./config.js";
import { Botonera } from "./botonera.js";

// ===================================
// CONTROLES
// Traduce teclas y botones en llamadas al juego.
// Depende de: CONFIG
// ===================================

const esTactil = window.matchMedia("(pointer: coarse)").matches;

// Qué hace cada acción. Las usan por igual el teclado y los botones.
function crearAcciones(juego) {
    const activo = () => juego.marioActivo;

    const acciones = {
        crear: () => juego.crearMario(),
        cambiar: () => juego.cambiarMarioActivo(),
        avanzar: () => activo()?.avanzar(CONFIG.VELOCIDAD),
        retroceder: () => activo()?.retroceder(CONFIG.VELOCIDAD),
        saltar: () => activo()?.saltar(),
        aumentar: () => activo()?.aumentar(),
        encoger: () => activo()?.encoger(),
        rotar: () => activo()?.rotar(90),
        duplicar: () => juego.duplicarActivo(),
        reiniciar: () => activo()?.reiniciar(),
    };
    // Con la partida terminada no se obedece ninguna orden
    for (const [nombre, funcion] of Object.entries(acciones)) {
        acciones[nombre] = () => {
            if (!juego.pausado) funcion();
        };
    }

    return acciones;
}

// tecla (evento.code) -> acción
const TECLAS = {
    Enter: "crear",
    Tab: "cambiar",
    ArrowRight: "avanzar",
    ArrowLeft: "retroceder",
    Space: "saltar",
    KeyA: "aumentar",
    KeyE: "encoger",
    KeyR: "rotar",
    KeyD: "duplicar",
    Backspace: "reiniciar",
};

// Teclas cuyo comportamiento normal del navegador hay que anular
const TECLAS_SIN_DEFECTO = ["Tab", "Space", "Backspace"];

export function iniciarControles(juego) {
    const acciones = crearAcciones(juego);

    if (esTactil) {
        iniciarControlesTactiles(acciones);
    } else {
        iniciarControlesTeclado(acciones);
    }
}

export function iniciarControles(juego) {
    const acciones = crearAcciones(juego);

    if (esTactil) {
        new Botonera(acciones, juego.escenario);
    } else {
        iniciarControlesTeclado(acciones);
    }
}

function iniciarControlesTeclado(acciones) {
    document.addEventListener("keydown", (evento) => {
        const accion = TECLAS[evento.code];

        if (!accion) return;

        if (TECLAS_SIN_DEFECTO.includes(evento.code)) {
            evento.preventDefault();
        }

        acciones[accion]();
    });
}
