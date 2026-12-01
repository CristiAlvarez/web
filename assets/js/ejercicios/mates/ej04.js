import { multiplicar, PI } from "../comun/calculos2.js";

//==================================================================================================
// LONGITUD CIRCUNFERENCIA
//==================================================================================================
function calcularLongitudCircunferencia() {
    let radio = Number(document.querySelector("#rCircunferencia").value);

    let longitud = 0;

    let message = "La longitud de una circunferencia de radio " + radio + " es: ";

    //L = 2πr
    longitud = multiplicar(2, PI);
    longitud = multiplicar(longitud, radio);

    message += longitud.toFixed(2);

    document.querySelector("#mates-04").textContent = message;
}

export function iniciar() {
    const formulario = document.querySelector("#longCircun");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularLongitudCircunferencia();
    });

    formulario.addEventListener("reset", () => {
        document.querySelector("#mates-04").textContent = "";
    });
}
