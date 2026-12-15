/**
 * @file validarIgual.js
 * Regla de validación de un campo que debe repetir lo escrito en otro
 * (repetir correo, repetir contraseña).
 *
 * Este archivo solo dice QUÉ es un valor correcto: tiene una sola función,
 * que devuelve el mensaje de error o "" si el valor es correcto.
 * Con qué campo se compara lo dice el propio campo en el HTML:
 * <input id="email2" data-igual="email"> se compara con #email.
 *
 * Es un módulo (se carga con type="module" o con import): funciona siempre
 * en modo estricto, así que no hace falta escribir "use strict".
 */

import { leer, estaVacio } from "./utils.js";

/**
 * Valida que un campo tenga el mismo texto que otro.
 *
 * Comprueba, en este orden:
 * 1. si está vacío: es un error si el campo es obligatorio (required);
 *    si es opcional, es correcto y no se comprueba nada más;
 * 2. que el texto sea igual al del campo cuyo id está en data-igual.
 *
 * campo.dataset.igual lee el atributo data-igual del HTML.
 *
 * @param {HTMLInputElement} campo - Campo que repite a otro. Debe tener data-igual.
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // <input id="email2" data-igual="email">, #email = "ana@correo.es"
 * // campo.value = "ana@correo.es"
 * validarIgual(campo); // ""
 * // campo.value = "ana@correo.com"
 * validarIgual(campo); // "no coincide con el campo email"
 */
export function validarIgual(campo) {
    const original = document.getElementById(campo.dataset.igual);
    const texto = leer(campo);

    if (campo.required && estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (estaVacio(texto)) {
        return ""; // opcional y vacío: no hay nada más que comprobar
    }

    if (original === null) {
        return ""; // data-igual apunta a un id que no existe: no hay con qué comparar
    }

    if (texto !== leer(original)) {
        return "no coincide con el campo " + original.id;
    }

    return "";
}
