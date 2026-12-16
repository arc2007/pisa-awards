import { Component, OnDestroy, OnInit, inject, output } from '@angular/core';
import { SonidosService } from '../../../services/sonidos.service';
import { lanzarConfeti } from '../../../shared/confeti';

/**
 * Animación al terminar de votar todo. Hecha a propósito como si la hubiera generado
 * una IA mala: Comic Sans, WordArt arcoíris, faltas de ortografía y ranas girando.
 */
@Component({
  selector: 'app-fin-votacion',
  template: `
    <div class="capa" role="dialog" aria-label="Has votado todo" (click)="cerrar.emit()">
      <div class="ia">✨ Generado con IA ✨</div>

      <div class="ranas" aria-hidden="true">
        @for (r of ranas; track $index) {
          <span [style.left.%]="r.x" [style.animation-delay.s]="r.delay" [style.font-size.rem]="r.tam">🐸</span>
        }
      </div>

      <div class="centro">
        <div class="trofeo" aria-hidden="true">🏆</div>
        <h1 class="wordart">¡¡ENORABUENA!!</h1>
        <h2 class="wordart sub">HAS VOTADO TOD0 🐸🐸</h2>
        <p class="mano" aria-hidden="true">👍🖐️👍</p>
        <p class="frase">Eres una rana muy demócrata y responsable de 10 de 10 estrellas ⭐⭐⭐⭐⭐⭐⭐</p>
        <div class="render">
          <span>Renderizando felicitación… 87%</span>
          <span class="barra"><span></span></span>
        </div>
      </div>
    </div>
  `,
  styles: `
    .capa {
      position: fixed; inset: 0; z-index: 10000; overflow: hidden; cursor: pointer;
      display: grid; place-items: center; text-align: center;
      font-family: 'Comic Sans MS', 'Comic Sans', 'Chalkboard SE', 'Comic Neue', cursive;
      background: linear-gradient(45deg, #ff00cc, #ffcc00, #00ff99, #00ccff, #cc00ff, #ff00cc);
      background-size: 400% 400%;
      animation: fondo 3s linear infinite, entrar 0.5s cubic-bezier(.2, 2, .4, 1);
    }
    .ia {
      position: absolute; top: 14px; right: -38px; transform: rotate(35deg);
      background: #000; color: #0f0; padding: 0.3rem 3rem; font-size: 0.8rem; font-weight: 700;
      font-family: 'Courier New', monospace;
    }
    .centro { position: relative; z-index: 1; padding: 1rem; max-width: 420px; }
    .trofeo { font-size: 6rem; animation: girar 1.2s linear infinite; filter: drop-shadow(6px 6px 0 #000); }
    .wordart {
      margin: 0.2rem 0; font-size: 2.6rem; font-weight: 900; line-height: 1.05;
      background: linear-gradient(90deg, red, orange, yellow, lime, cyan, blue, magenta);
      -webkit-background-clip: text; background-clip: text; color: transparent;
      -webkit-text-stroke: 2px #000;
      transform: skewX(-10deg) rotate(-4deg);
      animation: latir 0.6s ease-in-out infinite alternate;
      filter: drop-shadow(4px 4px 0 #fff) drop-shadow(3px 3px 0 #000);
    }
    .sub { font-size: 1.6rem; transform: skewX(8deg) rotate(3deg); animation-delay: 0.3s; }
    .mano { font-size: 2.2rem; margin: 0.4rem 0; animation: temblar 0.25s infinite; }
    .frase {
      margin: 0.3rem 0 0.8rem; font-size: 1rem; color: #fff; font-weight: 700;
      text-shadow: 2px 2px 0 #000, -1px -1px 0 #000;
    }
    .render {
      display: grid; gap: 0.3rem; font-family: 'Courier New', monospace; font-size: 0.75rem; color: #000;
      background: #c0c0c0; border: 3px outset #fff; padding: 0.4rem 0.6rem; margin: 0 auto 0.9rem; max-width: 280px;
    }
    .render .barra { height: 14px; background: #fff; border: 2px inset #888; }
    .render .barra span { display: block; height: 100%; width: 87%; background: repeating-linear-gradient(90deg, #000080 0 10px, #fff 10px 12px); }
    .ranas span { position: absolute; top: -3rem; animation: caer 2.6s linear infinite; }

    @keyframes fondo { to { background-position: 400% 0; } }
    @keyframes entrar { from { transform: scale(0) rotate(-720deg); } }
    @keyframes girar { to { transform: rotateY(360deg); } }
    @keyframes latir { to { transform: skewX(-10deg) rotate(4deg) scale(1.12); } }
    @keyframes temblar { 50% { transform: translate(2px, -2px) rotate(2deg); } }
    @keyframes caer { to { transform: translateY(110vh) rotate(720deg); } }
  `,
})
export class FinVotacionComponent implements OnInit, OnDestroy {
  readonly cerrar = output<void>();
  private sonidos = inject(SonidosService);
  private temporizador?: ReturnType<typeof setTimeout>;

  readonly ranas = Array.from({ length: 14 }, () => ({
    x: Math.random() * 95,
    delay: Math.random() * 2.6,
    tam: 1.5 + Math.random() * 2.5,
  }));

  ngOnInit(): void {
    this.sonidos.sonar('revelar');
    lanzarConfeti(220);
    this.temporizador = setTimeout(() => this.cerrar.emit(), 9000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.temporizador);
  }
}
