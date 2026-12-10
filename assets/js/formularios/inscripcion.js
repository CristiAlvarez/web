function estaVacio(texto) {
    return texto === "";
}

function tieneLongitudCorrecta(texto) {
    return texto.length >= 2 && texto.length <= 50;
}

function tieneSoloLetras(texto) {
    const patron = /^[a-zA-ZáéíóúÁÉÍÓÚàèòÀÈÒïÏüÜñÑçÇ' -]+$/;

    return patron.test(texto);
}

function obtenerError(nombre) {
    if (estaVacio(nombre)) {
        return "El nombre es obligatorio";
    }

    if (!tieneLongitudCorrecta(nombre)) {
        return "El nombre debe tener entre 2 y 50 caracteres";
    }

    if (!tieneSoloLetras(nombre)) {
        return "El nombre solo puede tener letras, espacios, guiones y apóstrofes";
    }

    return "";
}

function validarNombre() {
    const campo = document.querySelector("#nombre");
    const salida = document.querySelector("#error-nombre");
    const nombre = campo.value.trim();

    const error = obtenerError(nombre);
    if (error !== "") {
        salida.textContent = error;
        campo.setAttribute("aria-invalid", "true"); // avisa a los lectores de pantalla
        return false;
    }

    salida.textContent = "Nombre correcto";
    campo.setAttribute("aria-invalid", "false");
    return true;
}

function validarApellido() {
    const campo = document.querySelector("#apellidos");
    const salida = document.querySelector("#error-apellidos");
    const apellidos = campo.value.trim();

    const error = obtenerError(apellidos);
    if (error !== "") {
        salida.textContent = error;
        campo.setAttribute("aria-invalid", "true");
        return false;
    }
    salida.textContent = "Apellidos correctos";
    campo.setAttribute("aria-invalid", "false");
    return true;
}

function limpiarMensaje() {
    document.querySelector("#nombre-mensaje").textContent = "";
    document.querySelector("#nombre").removeAttribute("aria-invalid");
}

function prepararFormulario() {
    const formulario = document.querySelector("#form-inscripcion");
    const campo = document.querySelector("#nombre");
    const apellidos = document.querySelector("#apellidos");

    campo.addEventListener("blur", () => {
        validarNombre();
    });
    apellidos.addEventListener("blur", () => {
        validarApellido();
    });

    formulario.addEventListener("submit", (evento) => {
        if (!validarNombre()) {
            evento.preventDefault(); // si hay un error, el formulario no se envía
            campo.focus(); // lleva el cursor al campo que hay que corregir
        }
    });

    // "reset": el usuario pulsa el botón de borrar
    formulario.addEventListener("reset", () => {
        limpiarMensaje();
    });
}

// 8. Punto de entrada del archivo
function iniciar() {
    prepararFormulario();
}
iniciar();
