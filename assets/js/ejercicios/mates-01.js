import { sumar, restar, multiplicar, dividir, potencia, PI, raizCuadrada } from "./comun/calculos.js";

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
pedirRadioCirculo();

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
pedirCatetos();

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

function pedirCocientes() {
    let formulario = document.querySelector("#ecuacion");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularEcuacion();
    });
}
pedirCocientes();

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

    message += longitud;

    document.querySelector("#mates-04").textContent = message;
}

function pedirRadioCircunferencia() {
    let formulario = document.querySelector("#longCircun");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularLongitudCircunferencia();
    });
}
pedirRadioCircunferencia();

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

function pedirValores() {
    let formulario = document.querySelector("#capital");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        calcularCapitalFinal();
    });
}

pedirValores();
