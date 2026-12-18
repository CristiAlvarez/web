// DrawSVG: el efecto dibuja el logo, trazo a trazo, de abajo (raíces) hacia arriba (copa)
import { TRAZOS, GROSOR } from "./logo-trazos.js";
import "./titulo-3d.js"; // efecto del h1 (SplitText)

gsap.registerPlugin(DrawSVGPlugin);

const NS = "http://www.w3.org/2000/svg";
const grupo = document.querySelector("#trazos");

TRAZOS.forEach((d) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("class", "trazo");
    p.setAttribute("stroke-width", GROSOR * 1.1);
    grupo.append(p);
});

const trazos = gsap.utils.toArray("#svg-stage .trazo");
gsap.set("#svg-stage", { opacity: 1 });

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.set(trazos, { drawSVG: "0% 100%" }); // logo completo, sin animación
} else {
    gsap.timeline({ repeat: -1, repeatDelay: 0.5, defaults: { ease: "power1.inOut" } })
        // 1. Se dibuja el logo
        .fromTo(trazos, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 1.6, stagger: { each: 0.045 } })
        // 2. Pausa para verlo entero
        .to({}, { duration: 2.5 })
        // 3. Se borra en sentido contrario
        .to(trazos, { drawSVG: "100% 100%", duration: 1.2, stagger: { each: 0.02, from: "end" } });
}
