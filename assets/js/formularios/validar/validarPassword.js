/**
 * @file validarPassword.js
 * Validación de un campo de contraseña de un formulario.
 *
 * PROPÓSITO
 * Comprobar que la contraseña que escribe el usuario es lo bastante segura
 * ANTES de enviar el formulario. Exige, además de una longitud adecuada, que
 * mezcle cuatro tipos de carácter: mayúsculas, minúsculas, números y
 * caracteres especiales.
 *
 * CÓMO FUNCIONA
 * - Exporta una única función, {@link validarPassword}, que recibe el campo
 *   (un `<input type="password">`) y devuelve un texto:
 *     · "" (cadena vacía)  → la contraseña es correcta.
 *     · un mensaje         → el PRIMER error encontrado.
 * - Es una función "pura" respecto a la página: solo LEE el campo. No escribe
 *   mensajes ni cambia estilos; eso corresponde a quien la llame (por ejemplo,
 *   un script que muestre el mensaje en un `<output>` al enviar el formulario
 *   o al salir del campo).
 * - Los límites de longitud no están escritos aquí: se leen del HTML del
 *   propio campo (`minlength`, `maxlength` y `required`), de modo que el mismo
 *   código sirve para cualquier campo de contraseña.
 * - Los patrones, los límites por defecto y las funciones auxiliares viven en
 *   `utils.js`.
 *
 * QUÉ NO HACE
 * - No comprueba que dos campos coincidan (contraseña y "repetir contraseña"):
 *   esa comparación es otra validación distinta.
 * - No comprueba contraseñas comunes ni filtradas ("Password1!" cumple todas
 *   las reglas). Es una validación de formato, no de seguridad real.
 * - No sustituye a la validación del servidor: la del navegador se puede
 *   saltar, así que el servidor debe repetirla.
 *
 * @module validarPassword
 * @requires ./utils.js
 */

import { leer, estaVacio, longitudCorrecta, calcularMinimo, calcularMaximo, crearMensajeLongitud, PATRON_MAYUSCULA, PATRON_MINUSCULA, PATRON_NUMERO, PATRON_ESPECIAL } from "./utils.js";

/**
 * Valida el contenido de un campo de contraseña HTML.
 *
 * Comprueba, en este orden:
 * 1. Si el campo es obligatorio y está vacío.
 * 2. Si el campo opcional está vacío.
 * 3. Si la longitud cumple los requisitos mínimos y máximos.
 * 4. Si contiene al menos una letra mayúscula.
 * 5. Si contiene al menos una letra minúscula.
 * 6. Si contiene al menos un número.
 * 7. Si contiene al menos un carácter especial.
 *
 * Devuelve una cadena vacía cuando la contraseña es válida.
 *
 * @param {HTMLInputElement} campo Campo de formulario de tipo password.
 * @returns {string} Mensaje de error si la validación falla o cadena vacía ("")
 * si la contraseña es válida.
 *
 * @example
 * const password = document.querySelector("#password");
 * const error = validarPassword(password);
 *
 * if (error !== "") {
 *     console.error(error);
 * }
 */

export function validarPassword(campo) {
    const texto = leer(campo);
    const minimo = calcularMinimo(campo);
    const maximo = calcularMaximo(campo);

    if (campo.required && estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (estaVacio(texto)) {
        return ""; // opcional y vacío: no hay nada más que comprobar
    }

    if (!longitudCorrecta(texto, minimo, maximo)) {
        return crearMensajeLongitud(minimo, maximo);
    }

    if (!PATRON_MAYUSCULA.test(texto)) {
        return "El campo debe tener, al menos, una letra mayúscula";
    }

    if (!PATRON_MINUSCULA.test(texto)) {
        return "El campo debe tener, al menos, una letra minúscula";
    }

    if (!PATRON_NUMERO.test(texto)) {
        return "El campo debe tener, al menos, un número";
    }

    if (!PATRON_ESPECIAL.test(texto)) {
        return "El campo debe tener, al menos, un carácter especial";
    }

    return "";
}
