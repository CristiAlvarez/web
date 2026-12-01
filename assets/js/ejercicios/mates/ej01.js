import { potencia, multiplicar } from "../comun/calculos2.js";

//==================================================================================================
// AREA DE UN CÍRCULO
//==================================================================================================
function calcularAreaCirculo() {
    // let radio = parseFloat(prompt("Dame el radio"));
    let radio = Number(document.querySelector("#radioCirculo").value);

    let message = "El área del círculo con radio " + radio + " es: ";
    let resultado = 0;

    resultado = potencia(radio, 2);
    resultado = multiplicar(PI, resultado);

    message += resultado;

    document.querySelector("#mates-01").textContent = message;
}

function pedirRadioCirculo() {
    let formulario = document.querySelector("#formCirculo");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularAreaCirculo();
    });
}

export function iniciar() {
    pedirRadioCirculo();
}
