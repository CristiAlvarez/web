import { CONFIG } from "./config.js";

// ===================================
// BOTONERA TÁCTIL
// Mando en pantalla para móvil y tableta. Se coloca justo debajo
// del escenario y ejecuta las mismas acciones que el teclado.
//   - Flechas: se pueden mantener pulsadas para seguir moviéndose.
//   - Salto: botón grande a la derecha.
//   - Resto de acciones: botones pequeños en el centro.
// No conoce el juego: solo recibe un objeto con las acciones.
// Depende de: CONFIG
// ===================================

// Botones de cada zona. "accion" coincide con las claves de crearAcciones() (controles.js)
const GRUPOS = {
    mover: [
        { accion: "retroceder", texto: "◀", etiqueta: "Retroceder", repetir: true },
        { accion: "avanzar", texto: "▶", etiqueta: "Avanzar", repetir: true },
    ],

    saltar: [{ accion: "saltar", texto: "SALTAR", etiqueta: "Saltar" }],

    acciones: [
        { accion: "crear", icono: "🆕", texto: "Nuevo", color: "rojo" },
        { accion: "cambiar", icono: "🔁", texto: "Cambiar", color: "rojo" },
        { accion: "aumentar", icono: "🔼", texto: "Aumentar", color: "azul" },
        { accion: "encoger", icono: "🔽", texto: "Encoger", color: "azul" },
        { accion: "rotar", icono: "🔄", texto: "Rotar", color: "azul" },
        { accion: "duplicar", icono: "👯", texto: "Duplicar", color: "azul" },
        { accion: "reiniciar", icono: "↩️", texto: "Reiniciar", color: "gris" },
    ],
};

export class Botonera {
    constructor(acciones, escenario) {
        this.acciones = acciones;

        // Crear elemento HTML
        this.elemento = document.createElement("div");
        this.elemento.className = "botonera";
        this.elemento.setAttribute("role", "group");
        this.elemento.setAttribute("aria-label", "Controles del juego");

        for (const [grupo, botones] of Object.entries(GRUPOS)) {
            const zona = document.createElement("div");
            zona.className = `botonera-${grupo}`;

            for (const definicion of botones) {
                zona.appendChild(this.crearBoton(definicion));
            }

            this.elemento.appendChild(zona);
        }

        // La botonera va justo debajo del escenario
        escenario.after(this.elemento);
    }

    // ===================================
    // CREACIÓN DE BOTONES
    // ===================================

    crearBoton(definicion) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "boton-pad";
        boton.setAttribute("aria-label", definicion.etiqueta ?? definicion.texto);

        if (definicion.color) {
            boton.classList.add(definicion.color);
        }

        if (definicion.icono) {
            const icono = document.createElement("span");
            icono.className = "icono";
            icono.setAttribute("aria-hidden", "true");
            icono.textContent = definicion.icono;
            boton.appendChild(icono);
        }

        const texto = document.createElement("span");
        texto.className = "texto";
        texto.textContent = definicion.texto;
        boton.appendChild(texto);

        this.conectar(boton, definicion);

        return boton;
    }

    // ===================================
    // EVENTOS
    // Se usa "pointerdown" (en vez de "click") para que la acción
    // se ejecute en el mismo instante en que se toca la pantalla.
    // ===================================

    conectar(boton, definicion) {
        const ejecutar = () => this.acciones[definicion.accion]();

        let repeticion = null; // temporizador de los botones que se pueden mantener pulsados

        const soltar = () => {
            clearInterval(repeticion);
            repeticion = null;
            boton.classList.remove("presionado");
        };

        boton.addEventListener("pointerdown", (evento) => {
            evento.preventDefault();

            // Así el botón sigue recibiendo el "soltar" aunque el dedo se desplace
            boton.setPointerCapture(evento.pointerId);

            boton.classList.add("presionado");
            navigator.vibrate?.(8); // pequeña vibración, donde el móvil lo permita

            ejecutar();

            if (definicion.repetir) {
                clearInterval(repeticion);
                repeticion = setInterval(ejecutar, CONFIG.REPETICION_BOTON);
            }
        });

        boton.addEventListener("pointerup", soltar);
        boton.addEventListener("pointercancel", soltar);
        boton.addEventListener("lostpointercapture", soltar);

        // Activación sin puntero (lector de pantalla, teclado externo): "detail" vale 0
        boton.addEventListener("click", (evento) => {
            if (evento.detail === 0) ejecutar();
        });

        // Evita el menú contextual al mantener pulsado
        boton.addEventListener("contextmenu", (evento) => evento.preventDefault());
    }
}
