import { createFullscreenTriangle, createPrograms, type Program } from "@/lib/gl";
import { onPace, pace, reportFrame } from "@/lib/pace";
import * as shaders from "@/three/shaders/ink";

interface Target {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
}
interface PingPong {
  read: Target;
  write: Target;
  swap(): void;
}
interface Quality {
  /** Texels along the short side of the viewport. */
  sim: number;
  dye: number;
  iterations: number;
  /** Upper bound for the display canvas pixel ratio. */
  dpr: number;
}

const TIERS: Quality[] = [
  { sim: 160, dye: 640, iterations: 18, dpr: 1.5 },
  { sim: 128, dye: 448, iterations: 14, dpr: 1 },
  { sim: 96, dye: 320, iterations: 10, dpr: 0.75 },
  { sim: 64, dye: 224, iterations: 8, dpr: 0.5 },
];

/** Ink that is not being fed is gone after this long, so the loop can stop. */
const SETTLE_MS = 6500;

type Point = { x: number; y: number };

interface Front {
  mode: "flood" | "drain";
  origin: Point;
  start: number;
  duration: number;
  reach: number;
  seed: number;
  done: () => void;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/**
 * One GPU fluid simulation for the whole site. Everything visible is a single
 * canvas; see shaders/ink.ts for how the pigment field becomes an inversion mask.
 */
export class InkEngine {
  private gl: WebGL2RenderingContext;
  private quad: ReturnType<typeof createFullscreenTriangle>;
  private programs: Record<
    | "advect" | "splatVelocity" | "splatDye" | "curl" | "forces" | "divergence"
    | "pressure" | "project" | "ripple" | "front" | "fill" | "display",
    Program
  >;
  private velocity!: PingPong;
  private dye!: PingPong;
  private pressure!: PingPong;
  private ripple!: PingPong;
  private curl!: Target;
  private divergence!: Target;

  private base: number;
  private tier: number;
  private stale = false;
  private stopPace: () => void;
  private aspect = 1;
  private cssHeight = 1;
  private raf = 0;
  private last = 0;
  private lastInput = 0;
  private clock = 0;
  private pendingScroll = 0;
  private pointer: Point | null = null;
  private queue: { from: Point; to: Point; dt: number }[] = [];
  private lastMoveAt = 0;
  private front: Front | null = null;
  private held = false;
  private disposed = false;

  constructor(private canvas: HTMLCanvasElement, coarse: boolean) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) {
      throw new Error("Float render targets are not available");
    }
    this.gl = gl;
    this.base = coarse ? 2 : 0;
    this.tier = Math.min(this.base + pace(), TIERS.length - 1);
    this.quad = createFullscreenTriangle(gl);
    const sources = {
      advect: shaders.ADVECT,
      splatVelocity: shaders.SPLAT_VELOCITY,
      splatDye: shaders.SPLAT_DYE,
      curl: shaders.CURL,
      forces: shaders.FORCES,
      divergence: shaders.DIVERGENCE,
      pressure: shaders.PRESSURE,
      project: shaders.PROJECT,
      ripple: shaders.RIPPLE,
      front: shaders.FRONT,
      fill: shaders.FILL,
      display: shaders.DISPLAY,
    };
    const built = createPrograms(gl, Object.values(sources).map((frag) => [frag]));
    this.programs = Object.fromEntries(Object.keys(sources).map((name, i) => [name, built[i]])) as typeof this.programs;
    this.allocate();
    this.render();
    this.show(false);
    // Changing size wipes the water, so a covered screen waits until it has drained.
    this.stopPace = onPace(() => (this.stale = true));
  }

  /** Blending a full-screen layer costs every frame, so it only exists while there is ink to see. */
  private show(visible: boolean) {
    this.canvas.style.visibility = visible ? "" : "hidden";
  }

  /* ---------------------------------------------------------------- input */

  /** Pointer position in CSS pixels. */
  move(x: number, y: number) {
    const now = performance.now();
    const p = this.toField(x, y);
    const gap = now - this.lastMoveAt;
    this.lastMoveAt = now;
    if (this.pointer && gap < 250) {
      const dt = Math.min(Math.max(gap, 4), 50) / 1000;
      this.queue.push({ from: this.pointer, to: p, dt });
      if (this.queue.length > 12) this.queue.shift();
    }
    this.pointer = p;
    this.wake();
  }

  /** Forget the last position, so the next touch does not draw a line from it. */
  lift() {
    this.pointer = null;
  }

  /** Let one drop fall at a point. */
  drop(x: number, y: number, amount = 1) {
    const p = this.toField(x, y);
    const angle = Math.random() * Math.PI * 2;
    const to = { x: p.x + Math.cos(angle) * 0.004, y: p.y + Math.sin(angle) * 0.004 };
    this.pourDye(p, to, 0.045 * amount, 0.9);
    this.pushVelocity(p, to, { x: Math.cos(angle) * 0.35, y: Math.sin(angle) * 0.35 }, 0.05);
    this.stepRipple(p, 0.35 * amount, 0);
    this.wake();
  }

  scroll(deltaPx: number) {
    if (this.raf) this.pendingScroll += deltaPx / this.cssHeight;
  }

  /* ---------------------------------------------------------- transitions */

  /** Cover the page instantly. Used behind the prelude. */
  cover() {
    this.finishFront();
    this.held = true;
    this.fill(this.dye.read, 1);
    this.render();
    this.show(true);
  }

  flood(x: number, y: number, duration = 750) {
    return this.runFront("flood", x, y, duration);
  }

  drain(x: number, y: number, duration = 1100) {
    return this.runFront("drain", x, y, duration);
  }

  private runFront(mode: Front["mode"], x: number, y: number, duration: number) {
    this.finishFront();
    this.held = true;
    const origin = this.toField(x, y);
    const reach = Math.hypot(Math.max(origin.x, this.aspect - origin.x), Math.max(origin.y, 1 - origin.y)) + 0.6;
    return new Promise<void>((done) => {
      this.front = { mode, origin, duration, reach, start: performance.now(), seed: Math.random() * 40, done };
      this.wake();
    });
  }

  private finishFront() {
    const f = this.front;
    this.front = null;
    f?.done();
  }

  /* ------------------------------------------------------------ lifecycle */

  resize() {
    const covered = this.held && this.front === null;
    this.release();
    this.allocate();
    this.pointer = null;
    this.queue.length = 0;
    if (covered) this.fill(this.dye.read, 1);
    this.render();
  }

  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  resume() {
    if (this.front || performance.now() - this.lastInput < SETTLE_MS) this.wake(false);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopPace();
    this.pause();
    this.finishFront();
    this.release();
    this.quad.dispose();
    Object.values(this.programs).forEach((p) => this.gl.deleteProgram(p.handle));
  }

  private wake(active = true) {
    if (active) this.lastInput = performance.now();
    if (this.raf || this.disposed || document.hidden) return;
    this.show(true);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const elapsed = now - this.last;
    this.last = now;
    reportFrame(now);
    if (this.stale && !this.held && !this.front) this.adapt();
    const dt = Math.min(Math.max(elapsed, 1), 33) / 1000;
    this.clock += dt;
    this.step(dt, now);
    this.render();

    if (this.front || now - this.lastInput < SETTLE_MS) {
      this.raf = requestAnimationFrame(this.frame);
      return;
    }
    this.raf = 0;
    if (!this.held) this.clear();
  };

  private adapt() {
    this.stale = false;
    const tier = Math.min(this.base + pace(), TIERS.length - 1);
    if (tier === this.tier) return;
    this.tier = tier;
    this.resize();
  }

  /* ----------------------------------------------------------- simulation */

  private step(dt: number, now: number) {
    const { gl } = this;
    const shift = -this.pendingScroll;
    this.pendingScroll = 0;

    const strokes = this.queue.splice(0);
    let impulse = 0;
    let at: Point = { x: -9, y: -9 };
    for (const { from, to, dt: gap } of strokes) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const speed = Math.hypot(dx, dy) / gap;
      // Fast strokes are thin and long. Slow ones pool.
      const radius = 0.034 - 0.014 * Math.min(speed / 3, 1);
      const force = Math.min(1, 3.2 / Math.max(speed, 0.001)) * 0.7;
      this.pushVelocity(from, to, { x: (dx / gap) * force, y: (dy / gap) * force }, radius * 1.25);
      this.pourDye(from, to, radius, Math.min(0.16 + speed * 0.55, 0.85));
      impulse = Math.min(speed * 0.035, 0.09);
      at = to;
    }
    if (this.front) this.advanceFront(now);

    let p = this.use("curl", this.curl);
    this.bind(p, "uVelocity", this.velocity.read, 0);
    gl.uniform2f(p.u.uTexel, 1 / this.curl.width, 1 / this.curl.height);
    this.quad.draw();

    p = this.use("forces", this.velocity.write);
    this.bind(p, "uVelocity", this.velocity.read, 0);
    this.bind(p, "uCurl", this.curl, 1);
    this.bind(p, "uDye", this.dye.read, 2);
    gl.uniform2f(p.u.uTexel, 1 / this.curl.width, 1 / this.curl.height);
    gl.uniform1f(p.u.uDt, dt);
    gl.uniform1f(p.u.uAspect, this.aspect);
    gl.uniform1f(p.u.uTime, this.clock);
    gl.uniform1f(p.u.uVorticity, 14);
    gl.uniform1f(p.u.uCurrent, this.held ? 0.02 : 0.085);
    this.quad.draw();
    this.velocity.swap();

    p = this.use("divergence", this.divergence);
    this.bind(p, "uVelocity", this.velocity.read, 0);
    gl.uniform2f(p.u.uTexel, 1 / this.divergence.width, 1 / this.divergence.height);
    this.quad.draw();

    // Warm-start from the previous pressure: fewer iterations for the same result.
    p = this.use("pressure", this.pressure.write);
    this.bind(p, "uDivergence", this.divergence, 1);
    gl.uniform2f(p.u.uTexel, 1 / this.divergence.width, 1 / this.divergence.height);
    for (let i = 0; i < TIERS[this.tier].iterations; i++) {
      this.target(this.pressure.write);
      this.bind(p, "uPressure", this.pressure.read, 0);
      this.quad.draw();
      this.pressure.swap();
    }

    p = this.use("project", this.velocity.write);
    this.bind(p, "uPressure", this.pressure.read, 0);
    this.bind(p, "uVelocity", this.velocity.read, 1);
    gl.uniform2f(p.u.uTexel, 1 / this.divergence.width, 1 / this.divergence.height);
    this.quad.draw();
    this.velocity.swap();

    this.advect(this.velocity, dt, shift, Math.exp(-dt * 1.5), 0, 0);
    // Covered water keeps its pigment until the drain reaches it.
    const decay = this.held ? 1 : Math.exp(-dt * 0.62);
    this.advect(this.dye, dt, this.held ? 0 : shift, decay, this.held ? 0 : dt * 0.035, this.held ? 0 : 0.03);
    if (this.held && !this.front) this.fill(this.dye.read, 1);

    this.stepRipple(at, impulse, shift);
  }

  private advanceFront(now: number) {
    const f = this.front!;
    const t = Math.min((now - f.start) / f.duration, 1);
    const radius = easeInOut(t) * f.reach;
    const p = this.use("front", this.dye.write);
    this.bind(p, "uTarget", this.dye.read, 0);
    this.gl.uniform2f(p.u.uOrigin, f.origin.x, f.origin.y);
    this.gl.uniform1f(p.u.uAspect, this.aspect);
    this.gl.uniform1f(p.u.uRadius, radius);
    this.gl.uniform1f(p.u.uMode, f.mode === "flood" ? 0 : 1);
    this.gl.uniform1f(p.u.uSeed, f.seed);
    this.quad.draw();
    this.dye.swap();
    this.lastInput = now;
    if (t < 1) return;
    this.held = f.mode === "flood";
    this.fill(this.dye.read, this.held ? 1 : 0);
    this.finishFront();
  }

  private advect(field: PingPong, dt: number, shift: number, decay: number, fade: number, diffuse: number) {
    const { gl } = this;
    const p = this.use("advect", field.write);
    this.bind(p, "uVelocity", this.velocity.read, 0);
    this.bind(p, "uSource", field.read, 1);
    gl.uniform2f(p.u.uTexel, 1 / field.read.width, 1 / field.read.height);
    gl.uniform1f(p.u.uDt, dt);
    gl.uniform1f(p.u.uAspect, this.aspect);
    gl.uniform1f(p.u.uDecay, decay);
    gl.uniform1f(p.u.uFade, fade);
    gl.uniform1f(p.u.uDiffuse, diffuse);
    gl.uniform1f(p.u.uShift, shift);
    this.quad.draw();
    field.swap();
  }

  private pushVelocity(from: Point, to: Point, force: Point, radius: number) {
    const { gl } = this;
    const p = this.use("splatVelocity", this.velocity.write);
    this.bind(p, "uTarget", this.velocity.read, 0);
    gl.uniform2f(p.u.uFrom, from.x, from.y);
    gl.uniform2f(p.u.uTo, to.x, to.y);
    gl.uniform2f(p.u.uForce, force.x, force.y);
    gl.uniform1f(p.u.uAspect, this.aspect);
    gl.uniform1f(p.u.uRadius, radius);
    this.quad.draw();
    this.velocity.swap();
  }

  private pourDye(from: Point, to: Point, radius: number, amount: number) {
    const { gl } = this;
    const p = this.use("splatDye", this.dye.write);
    this.bind(p, "uTarget", this.dye.read, 0);
    gl.uniform2f(p.u.uFrom, from.x, from.y);
    gl.uniform2f(p.u.uTo, to.x, to.y);
    gl.uniform1f(p.u.uAspect, this.aspect);
    gl.uniform1f(p.u.uRadius, radius);
    gl.uniform1f(p.u.uAmount, amount);
    gl.uniform1f(p.u.uTime, this.clock);
    this.quad.draw();
    this.dye.swap();
  }

  private stepRipple(at: Point, impulse: number, shift: number) {
    const { gl } = this;
    const p = this.use("ripple", this.ripple.write);
    this.bind(p, "uRipple", this.ripple.read, 0);
    gl.uniform2f(p.u.uTexel, 1 / this.ripple.read.width, 1 / this.ripple.read.height);
    gl.uniform2f(p.u.uTo, at.x, at.y);
    gl.uniform1f(p.u.uAspect, this.aspect);
    gl.uniform1f(p.u.uImpulse, impulse);
    gl.uniform1f(p.u.uShift, shift);
    this.quad.draw();
    this.ripple.swap();
  }

  private render() {
    const { gl } = this;
    const p = this.programs.display;
    gl.useProgram(p.handle);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.bind(p, "uDye", this.dye.read, 0);
    this.bind(p, "uRipple", this.ripple.read, 1);
    gl.uniform2f(p.u.uDyeTexel, 1 / this.dye.read.width, 1 / this.dye.read.height);
    gl.uniform2f(p.u.uRippleTexel, 1 / this.ripple.read.width, 1 / this.ripple.read.height);
    gl.uniform1f(p.u.uAspect, this.aspect);
    gl.uniform1f(p.u.uTime, this.clock);
    this.quad.draw();
  }

  /* ------------------------------------------------------------ resources */

  private toField(x: number, y: number): Point {
    return { x: x / this.cssHeight, y: 1 - y / this.cssHeight };
  }

  private use(name: keyof InkEngine["programs"], target: Target) {
    const p = this.programs[name];
    this.gl.useProgram(p.handle);
    this.target(target);
    return p;
  }

  private target(t: Target) {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, t.fbo);
    this.gl.viewport(0, 0, t.width, t.height);
  }

  private bind(p: Program, name: string, t: Target, unit: number) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, t.texture);
    this.gl.uniform1i(p.u[name], unit);
  }

  private fill(t: Target, value: number) {
    const p = this.use("fill", t);
    this.gl.uniform1f(p.u.uValue, value);
    this.quad.draw();
  }

  private clear() {
    for (const f of [this.velocity, this.dye, this.pressure, this.ripple]) {
      this.fill(f.read, 0);
      this.fill(f.write, 0);
    }
    this.render();
    this.show(false);
  }

  private allocate() {
    const { gl, canvas } = this;
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    const q = TIERS[this.tier];
    const dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    this.aspect = width / height;
    this.cssHeight = height;

    const size = (short: number): [number, number] =>
      this.aspect >= 1 ? [Math.round(short * this.aspect), short] : [short, Math.round(short / this.aspect)];
    const sim = size(q.sim);
    const dye = size(Math.min(q.dye, Math.min(canvas.width, canvas.height)));
    const ripple = size(Math.min(q.sim * 2, 256));

    this.velocity = this.pingPong(sim, gl.RG16F, gl.RG);
    this.pressure = this.pingPong(sim, gl.R16F, gl.RED);
    this.curl = this.makeTarget(sim, gl.R16F, gl.RED);
    this.divergence = this.makeTarget(sim, gl.R16F, gl.RED);
    this.dye = this.pingPong(dye, gl.R16F, gl.RED);
    this.ripple = this.pingPong(ripple, gl.RG16F, gl.RG);
  }

  private pingPong(size: [number, number], internal: number, format: number): PingPong {
    return {
      read: this.makeTarget(size, internal, format),
      write: this.makeTarget(size, internal, format),
      swap() {
        [this.read, this.write] = [this.write, this.read];
      },
    };
  }

  private makeTarget([width, height]: [number, number], internal: number, format: number): Target {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error("Render target is not supported");
    }
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, fbo, width, height };
  }

  private release() {
    const { gl } = this;
    const targets = [this.curl, this.divergence];
    for (const f of [this.velocity, this.dye, this.pressure, this.ripple]) targets.push(f.read, f.write);
    for (const t of targets) {
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.fbo);
    }
  }
}
