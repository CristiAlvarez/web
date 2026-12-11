/**
 * @file utils.js
 * Constantes y funciones pequeñas que usan las funciones de validación.
 * No tocan la página: reciben un dato y devuelven un resultado.
 *
 * - Los patrones (expresiones regulares) de todos los campos.
 * - leer, estaVacio y longitudCorrecta.
 *
 * Cada archivo importa solo lo que necesita, por ejemplo:
 *   import { leer, estaVacio, PATRON_TELEFONO } from "./utils.js";
 *
 * Es un módulo (se carga con type="module" o con import): funciona siempre
 * en modo estricto, así que no hace falta escribir "use strict".
 */

// ─────────────────────────────────────────────────────────────
//      --- Patrones de validación ---
// ─────────────────────────────────────────────────────────────

/**
 * Letras (con tildes, diéresis, ñ y ç), espacios, guiones y apóstrofos.
 * @type {RegExp}
 */
export const PATRON_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚàèòÀÈÒïÏüÜñÑçÇ' -]+$/;

/**
 * 9 dígitos; el primero es 6, 7, 8 o 9.
 * - ^      → empieza aquí: nada antes.
 * - [6789] → el primer carácter es un 6, un 7, un 8 o un 9.
 * - \d{8}  → después, exactamente 8 dígitos (\d = un dígito del 0 al 9).
 * - $      → termina aquí: nada después. En total, 9 dígitos.
 *
 * Ojo: el HTML tiene maxlength="9". Si el usuario pega "612 345 678",
 * el navegador lo corta a "612 345 6" ANTES de que se ejecute este código,
 * y el patrón falla en el espacio.
 * @type {RegExp}
 */
export const PATRON_TELEFONO = /^[6789]\d{8}$/;

/**
 * 5 dígitos; los dos primeros son una provincia: de 01 a 52.
 * - ^                           → empieza aquí: nada antes.
 * - (0[1-9]|[1-4][0-9]|5[0-2])  → la provincia: 01-09, 10-49 o 50-52.
 *                                  La barra | significa «o».
 * - [0-9]{3}                    → después, exactamente 3 dígitos.
 * - $                           → termina aquí: nada después. En total, 5 dígitos.
 *
 * Ojo: en el HTML el campo es type="text" con inputmode="numeric", NO type="number".
 * Un number perdería el cero inicial: "08001" se convertiría en 8001.
 * @type {RegExp}
 */
export const PATRON_CP = /^(0[1-9]|[1-4][0-9]|5[0-2])[0-9]{3}$/;

// ─────────────────────────────────────────────────────────────
//      --- Funciones auxiliares ---
// ─────────────────────────────────────────────────────────────

/**
 * Lee el texto escrito en un campo, sin espacios al principio ni al final.
 * El campo no se modifica: solo se devuelve una copia recortada.
 *
 * @param {HTMLInputElement} campo - Campo del formulario.
 * @returns {string} El valor del campo sin espacios en los extremos.
 * @example
 * // campo.value = "   ana "
 * leer(campo); // "ana"
 */
export function leer(campo) {
    return campo.value.trim();
}

/**
 * Indica si un texto está vacío.
 *
 * @param {string} texto - Texto que se comprueba.
 * @returns {boolean} true si el texto es "".
 * @example
 * estaVacio("");    // true
 * estaVacio("ana"); // false
 */
export function estaVacio(texto) {
    return texto === "";
}

/**
 * Indica si la longitud de un texto está entre un mínimo y un máximo (ambos incluidos).
 *
 * @param {string} texto - Texto que se comprueba.
 * @param {number} minimo - Número mínimo de caracteres.
 * @param {number} maximo - Número máximo de caracteres.
 * @returns {boolean} true si la longitud está dentro de los límites.
 * @example
 * longitudCorrecta("ana", 2, 50); // true
 * longitudCorrecta("a", 2, 50);   // false
 */
export function longitudCorrecta(texto, minimo, maximo) {
    return texto.length >= minimo && texto.length <= maximo;
}
