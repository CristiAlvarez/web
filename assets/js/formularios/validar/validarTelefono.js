/**
 * @file validarTelefono.js
 * Regla de validación de un número de teléfono español.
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

import { leer, estaVacio, PATRON_TELEFONO } from "./utils.js";

/**
 * Valida un número de teléfono español sin prefijo ni espacios.
 *
 * Comprueba, en este orden:
 * 1. que no esté vacío;
 * 2. que sean 9 dígitos y el primero sea 6, 7, 8 o 9.
 *
 * La longitud la controla el patrón ({8} después del primer dígito):
 * a diferencia de validarTexto, esta función no lee maxlength.
 *
 * @param {HTMLInputElement} campo - Campo del formulario. Solo se usa su valor (campo.value).
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // campo.value = "612345678"
 * validarTelefono(campo); // ""
 * // campo.value = "512345678"
 * validarTelefono(campo); // "debe tener 9 dígitos y empezar por 6, 7, 8 o 9"
 */
export function validarTelefono(campo) {
    const texto = leer(campo);

    if (campo.required && estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (!PATRON_TELEFONO.test(texto)) {
        return "debe tener 9 dígitos y empezar por 6, 7, 8 o 9";
    }

    return "";
}
