import { sumar, potencia, multiplicar } from "../comun/calculos2.js";

//==================================================================================================
// CAPITAL FINAL INTERÉS COMPUESTO
//==================================================================================================
function calcularCapitalFinal() {
    let p = Number(document.querySelector("#capitalInicial").value);
    let r = parseFloat(document.querySelector("#interesAnual").value);
    let t = Number(document.querySelector("#años").value);

    let a = 0;
    let b = 0;
    let c = 0;
    let message = "El capital final es de : ";

    //A = P(1+r)^t
    a = sumar(1, r);
    b = potencia(a, t);
    c = multiplicar(p, b);

    message += c.toFixed(2) + "€.";
    document.querySelector("#mates-05").textContent = message;
}

export function iniciar() {
    const formulario = document.querySelector("#capital");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularCapitalFinal();
    });

    formulario.addEventListener("reset", () => {
        document.querySelector("#mates-05").textContent = "";
    });
}
