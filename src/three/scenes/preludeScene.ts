import { paced } from "@/lib/pace";
import { createFullscreenTriangle, createProgram } from "@/lib/gl";
import { PRELUDE } from "@/three/shaders/prelude";

/** Length of the drawn sequence, and how fast it is played. */
const SEQUENCE = 3.9;
const PACE = 1.8;
export const PRELUDE_SECONDS = SEQUENCE / PACE;

const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
const ramp = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Radius of the droplet, then the orb, in units of the shorter screen side. */
function radiusAt(t: number) {
  const born = 1 - Math.pow(1 - clamp(t / 0.75), 3);
  const settle = Math.sin(t * 9) * Math.exp(-t * 3.2) * 0.02;
  const droplet = 0.1 * born + settle * born;
  const orb = 0.17 * ramp(t, 0.95, 2.1);
  const swell = 0.03 * ramp(t, 2.1, 3.2);
  const burst = Math.pow(clamp((t - 3.25) / 0.65), 2.6) * 3.2;
  return Math.max(droplet + orb + swell + burst, 0.0001);
}

function drawMark(family: string) {
  const size = 512;
  const mark = document.createElement("canvas");
  mark.width = mark.height = size;
  const ctx = mark.getContext("2d", { willReadFrequently: true })!;
  const paint = () => {
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = `italic 560 270px ${family}`;
    ctx.fillText("UF", size * 0.485, size * 0.685);
  };
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  paint();
  const crisp = ctx.getImageData(0, 0, size, size);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.filter = "blur(5px)";
  paint();
  ctx.filter = "none";
  const soft = ctx.getImageData(0, 0, size, size);
  // Red carries the letter, green a blurred copy used as relief.
  for (let i = 0; i < crisp.data.length; i += 4) crisp.data[i + 1] = soft.data[i];
  return crisp;
}

export interface PreludeScene {
  render(seconds: number): void;
  dispose(): void;
}

export function createPreludeScene(canvas: HTMLCanvasElement, fontFamily: string): PreludeScene {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) throw new Error("WebGL2 is not available");
  const program = createProgram(gl, PRELUDE);
  const quad = createFullscreenTriangle(gl);

  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawMark(fontFamily));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const dpr = Math.min(window.devicePixelRatio || 1, paced([1.5, 1.2, 1, 0.75]));
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);

  return {
    render(seconds) {
      const t = seconds * PACE;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program.handle);
      gl.uniform2f(program.u.uRes, canvas.width, canvas.height);
      gl.uniform1f(program.u.uTime, t);
      gl.uniform1f(program.u.uRadius, radiusAt(t));
      gl.uniform1f(program.u.uInk, ramp(t, 0.85, 1.9));
      gl.uniform1f(program.u.uMark, ramp(t, 1.8, 2.75));
      gl.uniform1f(program.u.uFlood, ramp(t, 3.4, 3.85));
      gl.uniform1i(program.u.uText, 0);
      quad.draw();
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program.handle);
      quad.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
