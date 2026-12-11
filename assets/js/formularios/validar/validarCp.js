/**
 * @file validarCp.js
 * Regla de validación de un código postal español.
 *
 * Este archivo solo dice QUÉ es un valor correcto: tiene una sola función,
 * que devuelve el mensaje de error o "" si el valor es correcto.
 * No sabe nada del id ni de la clase del campo: qué campos se validan con
 * esta función lo decide la tabla VALIDACIONES de inscripcion.js.
 *
 * Recibe el campo entero (no solo su valor) para que todas las funciones
 * de validación se llamen igual desde la tabla: validacion.validar(campo).
 *
 * Es un módulo (se carga con type="module" o con import): funciona siempre
 * en modo estricto, así que no hace falta escribir "use strict".
 */

import { leer, estaVacio, PATRON_CP } from "./utils.js";

/**
 * Valida un código postal español.
 *
 * Comprueba, en este orden:
 * 1. que no esté vacío;
 * 2. que sean 5 dígitos y los dos primeros estén entre 01 y 52.
 *
 * La longitud la controla el patrón: esta función no lee maxlength.
 *
 * @param {HTMLInputElement} campo - Campo del formulario. Solo se usa su valor (campo.value).
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // campo.value = "28001"
 * validarCp(campo); // ""
 * // campo.value = "53001"
 * validarCp(campo); // "debe tener 5 dígitos y empezar por 01 a 52"
 */
export function validarCp(campo) {
    const texto = leer(campo);

    if (campo.required && estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (!PATRON_CP.test(texto)) {
        return "debe tener 5 dígitos y empezar por 01 a 52";
    }

    return "";
}
