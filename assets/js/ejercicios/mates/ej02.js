import { potencia, sumar, raizCuadrada } from "../comun/calculos2.js";

//==================================================================================================
// TEOREMA DE PITAGORAS
//==================================================================================================
function calcularTeoremaPitagoras() {
    let a = Number(document.querySelector("#catetoA").value);
    let b = Number(document.querySelector("#catetoB").value);

    let aa = 0;
    let bb = 0;
    let suma = 0;
    let resultado = 0;

    let message = "La hipotenusa de un triángulo con lados de " + a + " cm y " + b + " cm, es: ";

    aa = potencia(a, 2);
    bb = potencia(b, 2);
    suma = sumar(aa, bb);
    resultado = raizCuadrada(suma);
    message += resultado;

    document.querySelector("#mates-02").textContent = message;
}

function pedirCatetos() {
    let formulario = document.querySelector("#hipotenusa");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularTeoremaPitagoras();
    });
}

export function iniciar() {
    pedirCatetos();
}
