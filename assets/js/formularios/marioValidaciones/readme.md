# marioValidaciones

Complemento de **juego retro de 8 bits** para el formulario de inscripción.

Funciona **en paralelo** a la validación: no la modifica ni la necesita. Si se quita, el formulario se valida exactamente igual.

## Cómo se juega

- Cada campo que pasa a **correcto** (verde) da una moneda y **100 puntos**.

- Cada campo que pasa a **incorrecto** (rojo) quita un **corazón**, y el aviso flotante muestra **su mensaje de error**, el mismo que aparece en `<output id="errores">`.

- Con los **3 corazones** perdidos aparece la ventana **«¡BOTARATE!»** con el mensaje de error del campo.

- El botón **«▶ OTRA VIDA»** devuelve los corazones y lleva el cursor al campo que hay que corregir.

- Si un campo ya estaba en rojo y sigue en rojo, **no** quita otra vida.

- El botón **Borrar** del formulario empieza una partida nueva.

- El botón **«SONIDO: SÍ/NO»** del marcador activa o silencia los sonidos.

## Archivos

```
assets/
├── css/
│   └── marioValidaciones.css                ← estilos del juego
└── js/
    └── formularios/
        └── marioValidaciones/
            ├── marioValidaciones.js         ← el juego
            └── README.md                    ← este archivo
```

## Cómo se instala

En `inscripcion.html` se añaden tres líneas.

En el `<head>`, la fuente de píxeles y la hoja de estilos:

```html
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet" /> <link rel="stylesheet" href="../../assets/css/marioValidaciones.css" />
```

Al final del `<body>`, **después** del script de la validación:

```html
<script type="module" src="../../assets/js/formularios/inscripcion.js"></script>
<script type="module" src="../../assets/js/formularios/marioValidaciones/marioValidaciones.js"></script>
```

Para **quitar** el juego, basta con borrar esas tres líneas.

## Cómo funciona

La validación marca cada campo con el atributo `aria-invalid`:

- `aria-invalid="false"` → campo correcto (verde).

- `aria-invalid="true"` → campo incorrecto (rojo).

El juego no llama a ninguna función de la validación. Solo **observa** ese atributo con un `MutationObserver`:

```javascript
observador.observe(formulario, {
    subtree: true, // todos los campos de dentro del formulario
    attributes: true, // cambios de atributos…
    attributeFilter: ["aria-invalid"], // …pero solo de aria-invalid
    attributeOldValue: true, // y recordar el valor anterior
});
```

Cada vez que `aria-invalid` cambia, el observador llama a `vigilarCampos`:

- si pasa a `"false"` → `ganarPuntos(campo)`;

- si pasa a `"true"` → `perderVida(campo)`;

- si no cambia de verdad (seguía igual) → nada.

Por eso el juego va funcionando solo en los campos que ya se validan. Cuando en clase se añade la validación de un campo nuevo, el juego empieza a funcionar también en él, sin tocar este archivo.

## Gráficos y sonidos

No hay archivos de imagen ni de sonido.

- **Gráficos:** el corazón y la moneda son matrices de texto. Cada letra es un píxel, y `dibujarPixeles` las convierte en SVG.

```javascript
const PIXELES_CORAZON = [".XX.XX.", "XBRXRRX", "XRRRRRX", ".XRRRX.", "..XRX..", "...X..."];
```

- **Sonidos:** se generan con la Web Audio API, con ondas cuadradas como las de las consolas antiguas. Cada sonido es una lista de notas `[frecuencia en Hz, duración en segundos]`.

Los gráficos, los sonidos y las melodías son **originales**: no usan personajes, gráficos ni sonidos de ningún videojuego comercial.

## Qué se puede cambiar

Todo está en constantes al principio de `marioValidaciones.js`:

- `VIDAS_INICIALES`: número de corazones (3).

- `PUNTOS_POR_ACIERTO`: puntos por cada campo correcto (100).

- `DURACION_AVISO` y `DURACION_AVISO_FALLO`: milisegundos que se ven los avisos de acierto y de fallo. Si se cambia el de fallo, hay que cambiar también `animation-duration` de `.juego-aviso.fallo` en el CSS.

- `PALABRAS_EXITO`: palabras de ánimo que salen al azar.

- `PIXELES_CORAZON` y `PIXELES_MONEDA`: los dibujos.

- `COLORES`: los colores de cada letra de los dibujos.

- `SONIDOS`: las notas de cada sonido.

## Accesibilidad

- Los avisos flotantes son decorativos (`aria-hidden`). El mensaje de error que muestran es una copia: el mensaje real sigue en `<output id="errores">`, que es el que leen los lectores de pantalla.

- La ventana «¡BOTARATE!» se anuncia como alerta (`role="alertdialog"`) y recibe el foco.

- Con el ajuste del sistema «reducir movimiento», no hay animaciones.

## Ideas para practicar

1. Cambia `VIDAS_INICIALES` a 5. ¿Qué funciones usan esa constante?

2. Dibuja una estrella de píxeles y úsala en lugar de la moneda.

3. Añade un sonido especial para cuando un campo **se corrige**, es decir, pasa de rojo a verde. Pista: en `vigilarCampos`, `cambios[i].oldValue` dice cómo estaba antes.

4. Haz que los puntos se guarden en `localStorage` y que se muestre el récord.

## Créditos

- Fuente **Press Start 2P**, de CodeMan38, con licencia SIL Open Font License, servida por Google Fonts.
