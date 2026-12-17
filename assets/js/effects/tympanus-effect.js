// Genera el mapa de desplazamiento (ruido en grises), así no necesitas otra imagen
function crearMapa(celdas) {
    const base = document.createElement("canvas");
    base.width = base.height = celdas;
    const b = base.getContext("2d");

    for (let x = 0; x < celdas; x++) {
        for (let y = 0; y < celdas; y++) {
            const g = Math.floor(Math.random() * 256);
            b.fillStyle = `rgb(${g},${g},${g})`;
            b.fillRect(x, y, 1, 1);
        }
    }

    const mapa = document.createElement("canvas");
    mapa.width = mapa.height = 512;
    const m = mapa.getContext("2d");
    m.imageSmoothingQuality = "high";
    m.drawImage(base, 0, 0, 512, 512);
    return mapa.toDataURL();
}

const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Cambia aquí las 2 imágenes y los parámetros de cada efecto
const efectos = [
    {
        selector: ".distorsion-1",
        image1: "https://picsum.photos/id/1011/800/1000",
        image2: "https://picsum.photos/id/1018/800/1000",
        celdas: 8, // manchas grandes y líquidas
        intensity: 0.35,
        angle: Math.PI / 4,
    },
    {
        selector: ".distorsion-2",
        image1: "https://picsum.photos/id/1015/800/1000",
        image2: "https://picsum.photos/id/1016/800/1000",
        celdas: 32, // grano más fino
        intensity: 0.25,
        angle: -Math.PI / 6,
    },
];

if (window.hoverEffect) {
    efectos.forEach(({ selector, celdas, ...opciones }) => {
        new hoverEffect({
            ...opciones,
            parent: document.querySelector(selector),
            displacementImage: crearMapa(celdas),
            imagesRatio: 1000 / 800, // alto / ancho de tus imágenes
            speedIn: sinMovimiento ? 0 : 1.6,
            speedOut: sinMovimiento ? 0 : 1.2,
        });
    });
}
