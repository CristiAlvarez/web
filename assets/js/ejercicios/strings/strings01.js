//===============================================================================
//         GENERADOR DE USUARIO WEB
//===============================================================================
function generarUsuario({ nombre, apellido }) {
    // .trim() --> elimina los espacios en blanco al inicio y al final del string
    const nombreLimpio = nombre.trim();
    const apellidoLimpio = apellido.trim();

    // .chartAt() --> devuelve el string correspondiente a la posición del array indicado
    const inicialNombre = nombreLimpio.charAt(0);
    const inicialApellido = apellidoLimpio.charAt(0);

    // .toUpperCase() --> convierte en mayúsculas todo el texto retornado
    const iniciales = `${inicialNombre}.${inicialApellido}.`.toUpperCase();

    // .replaceAll() --> elimina espacios internos
    const apellidoJunto = apellidoLimpio.replaceAll(" ", "");

    // .toLowerCase() --> convierte en minúsculas todo el texto retornado
    const usuario = `${inicialNombre}${apellidoJunto}`.toLowerCase();
    const longitudNombre = usuario.length;

    return { iniciales, usuario, longitudNombre };
}

//

export function iniciar() {
    const formUsuario = document.querySelector("#formUsuario");

    const salidaUsuario = formUsuario.querySelector("output");
    let message = "";
    formUsuario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const datos = new FormData(formUsuario);

        const nombre = datos.get("usuarioNombre");
        const apellido = datos.get("usuarioApellido");

        const resultado = generarUsuario({ nombre, apellido });

        message = `Iniciales: ${resultado.iniciales} `;
        message += ` | `;
        message += `Usuario: ${resultado.usuario} `;
        message += ` | `;
        message += `Longitud : ${resultado.longitudNombre} caracteres`;

        salidaUsuario.value = message;
    });
}
