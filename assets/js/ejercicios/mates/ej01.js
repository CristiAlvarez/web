import { potencia, multiplicar, PI } from "../comun/calculos2.js";

//==================================================================================================
// AREA DE UN CÍRCULO
//==================================================================================================
function calcularAreaCirculo() {
    let radio = Number(document.querySelector("#radioCirculo").value);

    let message = "El área del círculo con radio " + radio + " es: ";
    let resultado = 0;

    //A = π · r²
    resultado = potencia(radio, 2);
    resultado = multiplicar(PI, resultado);

    message += resultado.toFixed(2);

    document.querySelector("#mates-01").textContent = message;
}

export function iniciar() {
    const formulario = document.querySelector("#AreaCirculo");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularAreaCirculo();
    });

    formulario.addEventListener("reset", () => {
        document.querySelector("#mates-01").textContent = "";
    });
}
