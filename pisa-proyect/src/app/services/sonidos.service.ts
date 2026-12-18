import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

/**
 * Sonidos de shitposting.
 *
 * - Cada toque en la app suena a uno ALEATORIO de la colección: los efectos
 *   sintetizados de abajo (no hace falta descargar nada) + los mp3/ogg/wav que
 *   se suban a <SQLITE_DIR>/sonidos (p. ej. bajados de myinstants).
 * - Algunos momentos tienen su sonido propio: votar, votarse a uno mismo,
 *   el redoble y el desvelar de la gala.
 * - El redoble y el desvelar de la gala usan grabaciones CC0 de src/assets/sonidos
 *   (créditos en el README); si no cargan, suenan los sintetizados.
 */
export type Momento = 'tap' | 'voto' | 'autovoto' | 'redoble' | 'revelar';

type Efecto = (ctx: AudioContext) => void;

const STORAGE_KEY = 'silencio';

const GRABACIONES = {
  redoble: 'assets/sonidos/redoble.mp3',
  fanfarria: 'assets/sonidos/fanfarria.ogg',
  aplausos: 'assets/sonidos/aplausos.mp3',
} as const;
type Grabacion = keyof typeof GRABACIONES;

/** En redoble.mp3 la caja arranca a los 2,4 s y el platillo entra a los 4,8 s. */
const REDOBLE_DESDE = 2.35;
const REDOBLE_PLATILLO = 4.8;
/** Lo que tarda el redoble en llegar al platillo: la gala desvela justo entonces. */
export const MS_REDOBLE = Math.round((REDOBLE_PLATILLO - REDOBLE_DESDE) * 1000);

interface Sonando {
  nombre: Grabacion;
  src: AudioBufferSourceNode;
  volumen: GainNode;
}

@Injectable({ providedIn: 'root' })
export class SonidosService {
  private http = inject(HttpClient);
  private ctx?: AudioContext;
  private externos: string[] = [];
  private ultimo = '';
  private audioActual?: HTMLAudioElement;
  private grabaciones = new Map<Grabacion, AudioBuffer>();
  private sonandoGala: Sonando[] = [];
  private salidaGala?: AudioNode;

  readonly silenciado = signal(leerSilencio());

  /** Todos los efectos sintetizados que entran en la rueda aleatoria. */
  private readonly coleccion: Efecto[] = [
    boom, pop, boing, cuac, bocina, trombonTriste, pedo, laser, sirena, moneda,
    salto, explosion, silbato, muelle, glitch, ding, bajon, risaRobot, eructo, tambor,
  ];

  /** Carga la lista de sonidos subidos al servidor (si los hay). */
  cargarExternos(): void {
    this.http.get<string[]>(`${environment.apiUrl}/sonidos`).subscribe({
      next: (archivos) =>
        (this.externos = archivos.map((a) => `${environment.apiUrl}/sonidos/${encodeURIComponent(a)}`)),
      error: () => (this.externos = []),
    });
  }

  /**
   * Descarga y decodifica las grabaciones de la gala. Se decodifican fuera del
   * AudioContext principal para no crearlo antes de que nadie toque la pantalla.
   */
  cargarGala(): void {
    let decodificador: OfflineAudioContext;
    try {
      decodificador = new OfflineAudioContext(2, 1, 44100);
    } catch {
      return;
    }
    for (const [nombre, url] of Object.entries(GRABACIONES) as [Grabacion, string][]) {
      if (this.grabaciones.has(nombre)) continue;
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((datos) => decodificador.decodeAudioData(datos))
        .then((buffer) => this.grabaciones.set(nombre, buffer))
        .catch(() => {}); // sin grabación, suena el sintetizado
    }
  }

  /**
   * Apaga en medio segundo lo que siga sonando de la gala (al cambiar de diapositiva),
   * o solo esa grabación si se indica.
   */
  callarGala(solo?: Grabacion): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const callar = this.sonandoGala.filter((s) => !solo || s.nombre === solo);
    for (const { src, volumen } of callar) {
      volumen.gain.cancelScheduledValues(t);
      volumen.gain.setValueAtTime(volumen.gain.value, t);
      volumen.gain.linearRampToValueAtTime(0.0001, t + 0.5);
      try {
        src.stop(t + 0.5);
      } catch {}
    }
    this.sonandoGala = this.sonandoGala.filter((s) => !callar.includes(s));
  }

  alternarSilencio(): void {
    this.silenciado.update((s) => !s);
    if (this.silenciado()) this.callarGala();
    try {
      localStorage.setItem(STORAGE_KEY, String(this.silenciado()));
    } catch {}
  }

  sonar(momento: Momento = 'tap'): void {
    if (this.silenciado()) return;
    navigator.vibrate?.(momento === 'autovoto' ? [60, 40, 60] : 12);

    const ctx = this.contexto();
    switch (momento) {
      case 'voto':
        return ctx && (Math.random() < 0.5 ? bocina(ctx) : boom(ctx));
      case 'autovoto':
        return ctx && (trombonTriste(ctx), pedo(ctx, 1.7));
      case 'redoble':
        if (ctx && !this.grabacion(ctx, 'redoble', { desde: REDOBLE_DESDE })) redoble(ctx);
        return;
      case 'revelar': {
        if (!ctx) return;
        // Fanfarria y público encima del platillo del redoble, que sigue sonando.
        const fanfarria = this.grabacion(ctx, 'fanfarria', { volumen: 0.7 });
        const aplausos = this.grabacion(ctx, 'aplausos', { volumen: 1.8, apagarA: 7 });
        if (!fanfarria && !aplausos) {
          boom(ctx);
          bocina(ctx, 0.25);
        }
        return;
      }
      default:
        return this.aleatorio(ctx);
    }
  }

  /**
   * Suena una grabación de la gala, si ya está cargada.
   * `apagarA`: segundos tras los que se va apagando (en 3 s).
   */
  private grabacion(
    ctx: AudioContext,
    nombre: Grabacion,
    { desde = 0, volumen = 1, apagarA }: { desde?: number; volumen?: number; apagarA?: number } = {},
  ): boolean {
    const buffer = this.grabaciones.get(nombre);
    if (!buffer) return false;
    this.callarGala(nombre); // p. ej. la fanfarria del desvelar si luego se desempata

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.value = volumen;
    src.connect(g).connect(this.salida(ctx));

    const t = ctx.currentTime;
    src.start(t, desde);
    if (apagarA !== undefined) {
      g.gain.setValueAtTime(volumen, t + apagarA);
      g.gain.linearRampToValueAtTime(0.0001, t + apagarA + 3);
      src.stop(t + apagarA + 3);
    }

    const sonando: Sonando = { nombre, src, volumen: g };
    this.sonandoGala.push(sonando);
    src.onended = () => (this.sonandoGala = this.sonandoGala.filter((s) => s !== sonando));
    return true;
  }

  /** Compresor común para que fanfarria, aplausos y platillo juntos no saturen. */
  private salida(ctx: AudioContext): AudioNode {
    if (!this.salidaGala) {
      const compresor = ctx.createDynamicsCompressor();
      compresor.threshold.value = -12;
      compresor.ratio.value = 4;
      compresor.connect(ctx.destination);
      this.salidaGala = compresor;
    }
    return this.salidaGala;
  }

  /**
   * Uno al azar, sin repetir el último. Si hay audios subidos, suenan ellos
   * el 80 % de las veces; el resto, un efecto sintetizado.
   */
  private aleatorio(ctx?: AudioContext): void {
    const usarExterno = this.externos.length > 0 && Math.random() < 0.8;
    const lista = usarExterno ? this.externos.length : this.coleccion.length;
    let i = Math.floor(Math.random() * lista);
    const clave = (usarExterno ? 'e' : 's') + i;
    if (clave === this.ultimo && lista > 1) i = (i + 1) % lista;
    this.ultimo = (usarExterno ? 'e' : 's') + i;

    if (!usarExterno) {
      if (ctx) this.coleccion[i](ctx);
      return;
    }
    this.audioActual?.pause(); // que no se pisen si pulsas muy rápido
    this.audioActual = new Audio(this.externos[i]);
    this.audioActual.volume = 0.8;
    this.audioActual.play().catch(() => {});
  }

  private contexto(): AudioContext | undefined {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch {
      return undefined;
    }
  }
}

// ---------- Piezas ----------

function envolvente(ctx: AudioContext, inicio: number, duracion: number, volumen = 0.5): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, inicio);
  g.gain.exponentialRampToValueAtTime(volumen, inicio + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  g.connect(ctx.destination);
  return g;
}

function osc(ctx: AudioContext, tipo: OscillatorType, salida: AudioNode, inicio: number, dur: number) {
  const o = ctx.createOscillator();
  o.type = tipo;
  o.connect(salida);
  o.start(inicio);
  o.stop(inicio + dur);
  return o;
}

function vibrato(ctx: AudioContext, destino: AudioParam, velocidad: number, profundidad: number, inicio: number, dur: number) {
  const lfo = ctx.createOscillator();
  const g = ctx.createGain();
  lfo.frequency.value = velocidad;
  g.gain.value = profundidad;
  lfo.connect(g).connect(destino);
  lfo.start(inicio);
  lfo.stop(inicio + dur);
}

function filtro(ctx: AudioContext, tipo: BiquadFilterType, freq: number, salida: AudioNode, q = 1) {
  const f = ctx.createBiquadFilter();
  f.type = tipo;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(salida);
  return f;
}

function ruido(ctx: AudioContext, segundos: number): AudioBufferSourceNode {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * segundos), ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  return src;
}

function distorsion(ctx: AudioContext, salida: AudioNode, cantidad = 30): WaveShaperNode {
  const n = 256;
  const curva = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curva[i] = ((3 + cantidad) * x * 20 * (Math.PI / 180)) / (Math.PI + cantidad * Math.abs(x));
  }
  const ws = ctx.createWaveShaper();
  ws.curve = curva;
  ws.connect(salida);
  return ws;
}

// ---------- Efectos ----------

/** "Vine boom". */
function boom(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sine', distorsion(ctx, envolvente(ctx, t, 1.2, 0.9)), t, 1.2);
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.9);
}

function pop(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sine', envolvente(ctx, t, 0.12, 0.5), t, 0.12);
  o.frequency.setValueAtTime(900, t);
  o.frequency.exponentialRampToValueAtTime(180, t + 0.1);
}

function boing(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'triangle', envolvente(ctx, t, 0.5, 0.5), t, 0.5);
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(520, t + 0.08);
  o.frequency.exponentialRampToValueAtTime(160, t + 0.45);
  vibrato(ctx, o.frequency, 18, 60, t, 0.5);
}

function cuac(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sawtooth', filtro(ctx, 'bandpass', 1200, envolvente(ctx, t, 0.25, 0.8), 4), t, 0.25);
  o.frequency.setValueAtTime(420, t);
  o.frequency.linearRampToValueAtTime(300, t + 0.22);
}

/** Bocina de estadio. */
function bocina(ctx: AudioContext, retraso = 0): void {
  const t = ctx.currentTime + retraso;
  const f = filtro(ctx, 'lowpass', 2400, envolvente(ctx, t, 1.1, 0.35));
  for (const nota of [466, 587, 698]) {
    for (const detune of [-12, 12]) {
      const o = osc(ctx, 'sawtooth', f, t, 1.1);
      o.frequency.value = nota;
      o.detune.value = detune;
    }
  }
}

/** "Wah wah wah waaah". */
function trombonTriste(ctx: AudioContext): void {
  const notas = [233, 220, 208, 196];
  notas.forEach((nota, i) => {
    const t = ctx.currentTime + i * 0.42;
    const dur = i === notas.length - 1 ? 1.2 : 0.38;
    const f = filtro(ctx, 'lowpass', 400, envolvente(ctx, t, dur, 0.45));
    f.frequency.linearRampToValueAtTime(1400, t + 0.15);
    const o = osc(ctx, 'sawtooth', f, t, dur);
    o.frequency.value = nota;
    if (i === notas.length - 1) vibrato(ctx, o.frequency, 6, 6, t, dur);
  });
}

function pedo(ctx: AudioContext, retraso = 0): void {
  const t = ctx.currentTime + retraso;
  const o = osc(ctx, 'sawtooth', filtro(ctx, 'lowpass', 380, envolvente(ctx, t, 0.7, 0.9)), t, 0.7);
  o.frequency.setValueAtTime(95, t);
  o.frequency.linearRampToValueAtTime(60, t + 0.7);
  vibrato(ctx, o.frequency, 23, 35, t, 0.7);
}

function laser(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'square', envolvente(ctx, t, 0.3, 0.25), t, 0.3);
  o.frequency.setValueAtTime(1800, t);
  o.frequency.exponentialRampToValueAtTime(120, t + 0.28);
}

function sirena(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sawtooth', filtro(ctx, 'lowpass', 1800, envolvente(ctx, t, 1.2, 0.3)), t, 1.2);
  o.frequency.setValueAtTime(600, t);
  for (let i = 1; i <= 4; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 1100 : 600, t + i * 0.3);
}

/** Moneda de videojuego. */
function moneda(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'square', envolvente(ctx, t, 0.4, 0.2), t, 0.4);
  o.frequency.setValueAtTime(988, t);
  o.frequency.setValueAtTime(1319, t + 0.08);
}

/** Salto de 8 bits. */
function salto(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'square', envolvente(ctx, t, 0.25, 0.2), t, 0.25);
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(880, t + 0.2);
}

function explosion(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const f = filtro(ctx, 'lowpass', 1200, envolvente(ctx, t, 1.4, 1));
  f.frequency.exponentialRampToValueAtTime(80, t + 1.2);
  const src = ruido(ctx, 1.4);
  src.connect(f);
  src.start(t);
}

/** Silbato de dibujos (sube y baja). */
function silbato(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sine', envolvente(ctx, t, 0.8, 0.35), t, 0.8);
  o.frequency.setValueAtTime(500, t);
  o.frequency.exponentialRampToValueAtTime(2000, t + 0.35);
  o.frequency.exponentialRampToValueAtTime(400, t + 0.75);
}

function muelle(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sine', envolvente(ctx, t, 0.9, 0.45), t, 0.9);
  o.frequency.setValueAtTime(300, t);
  vibrato(ctx, o.frequency, 14, 180, t, 0.9);
}

function glitch(ctx: AudioContext): void {
  const t = ctx.currentTime;
  for (let i = 0; i < 6; i++) {
    const o = osc(ctx, 'square', envolvente(ctx, t + i * 0.05, 0.04, 0.2), t + i * 0.05, 0.04);
    o.frequency.value = 200 + Math.random() * 2000;
  }
}

function ding(ctx: AudioContext): void {
  const t = ctx.currentTime;
  for (const [nota, vol] of [[1568, 0.3], [3136, 0.1]] as const) {
    const o = osc(ctx, 'sine', envolvente(ctx, t, 1.2, vol), t, 1.2);
    o.frequency.value = nota;
  }
}

/** Bajón tipo "bruh" (cuerda grave que cae). */
function bajon(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sawtooth', filtro(ctx, 'lowpass', 600, envolvente(ctx, t, 0.6, 0.6)), t, 0.6);
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.5);
}

function risaRobot(ctx: AudioContext): void {
  const t = ctx.currentTime;
  for (let i = 0; i < 4; i++) {
    const ti = t + i * 0.14;
    const o = osc(ctx, 'square', filtro(ctx, 'bandpass', 900, envolvente(ctx, ti, 0.11, 0.5), 3), ti, 0.11);
    o.frequency.setValueAtTime(380 - i * 25, ti);
    o.frequency.linearRampToValueAtTime(300 - i * 25, ti + 0.1);
  }
}

function eructo(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const f = filtro(ctx, 'bandpass', 300, envolvente(ctx, t, 0.6, 1), 2);
  const o = osc(ctx, 'sawtooth', f, t, 0.6);
  o.frequency.setValueAtTime(80, t);
  o.frequency.linearRampToValueAtTime(65, t + 0.6);
  vibrato(ctx, o.frequency, 40, 15, t, 0.6);
}

function tambor(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const o = osc(ctx, 'sine', envolvente(ctx, t, 0.3, 0.8), t, 0.3);
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(50, t + 0.25);
  const src = ruido(ctx, 0.1);
  src.connect(filtro(ctx, 'highpass', 3000, envolvente(ctx, t, 0.1, 0.3)));
  src.start(t);
}

/** Redoble para antes de desvelar. */
function redoble(ctx: AudioContext): void {
  for (let i = 0; i < 40; i++) {
    const t = ctx.currentTime + i * 0.05;
    const src = ruido(ctx, 0.05);
    src.connect(filtro(ctx, 'bandpass', 220, envolvente(ctx, t, 0.05, 0.25 + (i / 40) * 0.5)));
    src.start(t);
  }
}

function leerSilencio(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}
