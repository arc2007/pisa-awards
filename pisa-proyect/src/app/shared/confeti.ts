const COLORES = ['#f5b700', '#2fbf71', '#ff5d8f', '#3fa7ff', '#ffffff', '#9b5de5'];

/** Lanza confeti por toda la pantalla (sin librerías). */
export function lanzarConfeti(cantidad = 160): void {
  const capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999';
  document.body.appendChild(capa);

  for (let i = 0; i < cantidad; i++) {
    const p = document.createElement('i');
    const tam = 6 + Math.random() * 8;
    p.style.cssText = `position:absolute;top:-20px;left:${Math.random() * 100}%;width:${tam}px;height:${tam * 0.45}px;
      background:${COLORES[i % COLORES.length]};border-radius:2px;opacity:.95`;
    capa.appendChild(p);
    p.animate(
      [
        { transform: `translate(0,0) rotate(0deg)` },
        {
          transform: `translate(${(Math.random() - 0.5) * 300}px, ${window.innerHeight + 40}px) rotate(${Math.random() * 1080}deg)`,
        },
      ],
      { duration: 2200 + Math.random() * 1800, delay: Math.random() * 400, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' },
    );
  }
  setTimeout(() => capa.remove(), 4800);
}
