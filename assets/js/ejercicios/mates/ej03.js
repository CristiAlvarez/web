import { potencia, multiplicar, restar, raizCuadrada, sumar, dividir } from "../comun/calculos2.js";

//==================================================================================================
// ECUACIÓN DE SEGUNDO GRADO (1,- 5, 6) resultado 3
//==================================================================================================
function calcularEcuacion() {
    let a = Number(document.querySelector("#cocienteA").value);
    let b = Number(document.querySelector("#cocienteB").value);
    let c = Number(document.querySelector("#cocienteC").value);

    let bb = 0;
    let multi = 0;
    let resta = 0;
    let raiz = 0;
    let dividendo = 0;
    let divisor = 0;
    let resultado = 0;

    let message = "El resultado de la ecuación de segundo grado con los datos introducidos es: ";

    // E = (-b + √ b² - 4ac) / 2a
    bb = potencia(b, 2); // b²
    multi = multiplicar(4, multiplicar(a, c)); // 4ac
    resta = restar(bb, multi); // b² - 4ac
    raiz = raizCuadrada(resta); // √ b² - 4ac
    dividendo = sumar(-b, raiz); // -b + √ b² - 4ac
    divisor = multiplicar(2, a); // 2a
    resultado = dividir(dividendo, divisor); // (-b + √ b² - 4ac) / 2a

    message += resultado;

    document.querySelector("#mates-03").textContent = message;
}

export function iniciar() {
    const formulario = document.querySelector("#ecuacion");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularEcuacion();
    });
    formulario.addEventListener("reset", () => {
        document.querySelector("#mates-03").textContent = "";
    });
}
