/**
 * @file validarDni.js
 * Valida el campo #dni del formulario de inscripción: un DNI o un NIE.
 *
 * - DNI: 8 números y una letra (12345678Z).
 * - NIE: X, Y o Z, 7 números y una letra (X1234567L).
 * - La letra se comprueba con el algoritmo oficial: el número se divide
 *   entre 23 y el resto indica la posición de la letra en LETRAS_DNI
 *   (en el NIE, la X vale 0, la Y vale 1 y la Z vale 2).
 *
 * Las reglas se leen del HTML del campo:
 * - required: si es obligatorio.
 * - minlength y maxlength: la longitud (9 caracteres en el formulario).
 *
 * Los patrones y las funciones pequeñas (leer, estaVacio, separarDni,
 * calcularLetraDni…) están en utils.js.
 *
 * Reglas del script:
 * - Todas las funciones se declaran con "function" y tienen nombre.
 * - Las funciones flecha (=>) solo se usan en los eventos.
 * - Las constantes se declaran al principio del script y de cada función.
 *
 * Es un módulo: funciona siempre en modo estricto.
 */

import { leer, estaVacio, longitudCorrecta, calcularMinimo, calcularMaximo, crearMensajeLongitud, separarDni, calcularLetraDni } from "./utils.js";

/**
 * Valida un DNI o un NIE y devuelve el primer error que encuentra.
 *
 * Comprueba, en este orden:
 * 1. Que no esté vacío, si el campo es obligatorio (required).
 * 2. Si está vacío y es opcional, es correcto: no se comprueba nada más.
 * 3. La longitud, sin los espacios de los bordes (minlength y maxlength).
 * 4. La forma: un DNI (8 números y una letra) o un NIE (X, Y o Z,
 *    7 números y una letra). La separa separarDni con PATRON_DNI y PATRON_NIE.
 * 5. Que la letra sea la que corresponde al número (calcularLetraDni).
 *
 * El mensaje no dice cuál sería la letra correcta: así no se puede
 * «adivinar» un DNI probando números.
 *
 * @param {HTMLInputElement} campo - El campo #dni del formulario.
 * @returns {string} El mensaje del primer error, o "" si el DNI es correcto.
 *
 * @example
 * // <input id="dni" minlength="9" maxlength="9" required>
 * validarDni(campo); // campo.value = ""          → "campo obligatorio"
 * validarDni(campo); // campo.value = "1234"      → "debe tener 9 caracteres"
 * validarDni(campo); // campo.value = "ABCDEFGHI" → "debe ser un DNI (8 números y una letra) o un NIE (X, Y o Z, 7 números y una letra)"
 * validarDni(campo); // campo.value = "12345678A" → "la letra no corresponde a ese número: revisa el número y la letra"
 * validarDni(campo); // campo.value = "12345678Z" → ""
 * validarDni(campo); // campo.value = "X1234567L" → ""
 */

export function validarDni(campo) {
    const texto = leer(campo);
    const minimo = calcularMinimo(campo);
    const maximo = calcularMaximo(campo);

    let partes;

    if (campo.required && estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (estaVacio(texto)) {
        return ""; // opcional y vacío: no hay nada más que comprobar
    }

    if (!longitudCorrecta(texto, minimo, maximo)) {
        return crearMensajeLongitud(minimo, maximo);
    }

    partes = separarDni(texto);

    if (partes === null) {
        return "debe ser un DNI (8 números y una letra) o un NIE (X, Y o Z, 7 números y una letra)";
    }

    if (partes.letra !== calcularLetraDni(partes.numero)) {
        return "la letra no corresponde a ese número: revisa el número y la letra";
    }

    return "";
}
