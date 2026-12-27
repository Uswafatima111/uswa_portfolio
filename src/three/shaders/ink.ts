import { NOISE } from "./noise";

/*
 * Every pass works in "heights": x spans 0..aspect, y spans 0..1.
 * Velocity is heights per second.
 */
const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
`;

/** Semi-Lagrangian advection. uShift keeps the ink attached to the page while it scrolls. */
export const ADVECT = `${HEAD}
uniform sampler2D uVelocity, uSource;
uniform vec2 uTexel;
uniform float uDt, uAspect, uDecay, uFade, uDiffuse, uShift;
void main() {
  vec2 vel = texture(uVelocity, vUv).xy;
  vec2 p = vUv - uDt * vel / vec2(uAspect, 1.0) + vec2(0.0, uShift);
  vec4 c = texture(uSource, p);
  if (uDiffuse > 0.0) {
    vec4 n = texture(uSource, p + vec2(uTexel.x, 0.0)) + texture(uSource, p - vec2(uTexel.x, 0.0))
           + texture(uSource, p + vec2(0.0, uTexel.y)) + texture(uSource, p - vec2(0.0, uTexel.y));
    c = mix(c, n * 0.25, uDiffuse);
  }
  vec2 inside = step(vec2(0.0), p) * step(p, vec2(1.0));
  c *= inside.x * inside.y;
  o = sign(c) * max(abs(c) * uDecay - uFade, 0.0);
}`;

/** Adds momentum along the segment the pointer travelled since the last frame. */
export const SPLAT_VELOCITY = `${HEAD}
uniform sampler2D uTarget;
uniform vec2 uFrom, uTo, uForce;
uniform float uAspect, uRadius;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
  return length(p - a - ab * h);
}
void main() {
  vec2 p = vUv * vec2(uAspect, 1.0);
  float d = seg(p, uFrom, uTo);
  float g = exp(-d * d / (uRadius * uRadius));
  vec2 v = texture(uTarget, vUv).xy;
  o = vec4(mix(v, uForce, g * 0.75), 0.0, 1.0);
}`;

/** Pours pigment along the same segment, with a ragged radius so it never reads as a circle. */
export const SPLAT_DYE = `${HEAD}
uniform sampler2D uTarget;
uniform vec2 uFrom, uTo;
uniform float uAspect, uRadius, uAmount, uTime;
${NOISE}
void main() {
  vec2 p = vUv * vec2(uAspect, 1.0);
  vec2 ab = uTo - uFrom;
  float h = clamp(dot(p - uFrom, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
  vec2 q = p - uFrom - ab * h;
  float ragged = 0.55 + 0.95 * fbm(p * 26.0 + uTime * 0.9);
  float r = uRadius * ragged;
  float g = exp(-dot(q, q) / (r * r));
  float d = texture(uTarget, vUv).x;
  o = vec4(min(d + g * uAmount, 1.25), 0.0, 0.0, 1.0);
}`;

export const CURL = `${HEAD}
uniform sampler2D uVelocity;
uniform vec2 uTexel;
void main() {
  float l = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).y;
  float r = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).y;
  float b = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}`;

/** Vorticity confinement, plus slow curl-noise currents that only act where there is ink. */
export const FORCES = `${HEAD}
uniform sampler2D uVelocity, uCurl, uDye;
uniform vec2 uTexel;
uniform float uDt, uAspect, uTime, uVorticity, uCurrent;
${NOISE}
float psi(vec2 p) {
  return vnoise(p * 5.0 + vec2(0.0, uTime * 0.35)) + 0.5 * vnoise(p * 13.0 - vec2(uTime * 0.5, 0.0));
}
void main() {
  float l = abs(texture(uCurl, vUv - vec2(uTexel.x, 0.0)).x);
  float r = abs(texture(uCurl, vUv + vec2(uTexel.x, 0.0)).x);
  float b = abs(texture(uCurl, vUv - vec2(0.0, uTexel.y)).x);
  float t = abs(texture(uCurl, vUv + vec2(0.0, uTexel.y)).x);
  float c = texture(uCurl, vUv).x;
  vec2 n = vec2(t - b, l - r);
  n /= length(n) + 1e-5;
  vec2 vel = texture(uVelocity, vUv).xy + n * c * uVorticity * uDt;

  float dye = min(texture(uDye, vUv).x, 1.0);
  vec2 p = vUv * vec2(uAspect, 1.0);
  const float e = 0.01;
  float s0 = psi(p);
  vec2 current = vec2(psi(p + vec2(0.0, e)) - s0, s0 - psi(p + vec2(e, 0.0))) / e;
  vel += current * uCurrent * dye * uDt;
  o = vec4(clamp(vel, -6.0, 6.0), 0.0, 1.0);
}`;

export const DIVERGENCE = `${HEAD}
uniform sampler2D uVelocity;
uniform vec2 uTexel;
void main() {
  float l = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
  float t = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).y;
  vec2 c = texture(uVelocity, vUv).xy;
  if (vUv.x < uTexel.x) l = -c.x;
  if (vUv.x > 1.0 - uTexel.x) r = -c.x;
  if (vUv.y < uTexel.y) b = -c.y;
  if (vUv.y > 1.0 - uTexel.y) t = -c.y;
  o = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;

export const PRESSURE = `${HEAD}
uniform sampler2D uPressure, uDivergence;
uniform vec2 uTexel;
void main() {
  float l = texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4((l + r + b + t - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`;

export const PROJECT = `${HEAD}
uniform sampler2D uPressure, uVelocity;
uniform vec2 uTexel;
void main() {
  float l = texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4(texture(uVelocity, vUv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0);
}`;

/** Damped wave equation. x = height now, y = height one step ago. */
export const RIPPLE = `${HEAD}
uniform sampler2D uRipple;
uniform vec2 uTexel, uTo;
uniform float uAspect, uImpulse, uShift;
void main() {
  vec2 uv = vUv + vec2(0.0, uShift);
  vec2 c = texture(uRipple, uv).xy;
  float n = texture(uRipple, uv + vec2(uTexel.x, 0.0)).x + texture(uRipple, uv - vec2(uTexel.x, 0.0)).x
          + texture(uRipple, uv + vec2(0.0, uTexel.y)).x + texture(uRipple, uv - vec2(0.0, uTexel.y)).x;
  float h = (2.0 * c.x - c.y + 0.24 * (n - 4.0 * c.x)) * 0.982;
  vec2 d = vUv * vec2(uAspect, 1.0) - uTo;
  h += uImpulse * exp(-dot(d, d) / 0.0006);
  o = vec4(h, c.x * 0.982, 0.0, 1.0);
}`;

/** A ragged front that floods the page with ink (uMode 0) or drains it away (uMode 1). */
export const FRONT = `${HEAD}
uniform sampler2D uTarget;
uniform vec2 uOrigin;
uniform float uAspect, uRadius, uMode, uSeed;
${NOISE}
void main() {
  vec2 p = vUv * vec2(uAspect, 1.0);
  vec2 q = p - uOrigin;
  float n = fbm(p * 2.6 + uSeed) - 0.47;
  float fine = fbm(p * 11.0 - uSeed) - 0.47;
  float grow = smoothstep(0.0, 0.5, uRadius);
  float d = length(q) + (n * 0.75 + fine * 0.14) * grow;
  float inside = smoothstep(-0.05, 0.05, uRadius - d);
  float dye = texture(uTarget, vUv).x;
  dye = uMode < 0.5 ? max(dye, inside) : min(dye, 1.0 - inside);
  o = vec4(dye, 0.0, 0.0, 1.0);
}`;

export const FILL = `${HEAD}
uniform float uValue;
void main() { o = vec4(uValue, 0.0, 0.0, 1.0); }`;

/**
 * Turns pigment into an inversion mask. The canvas is composited with
 * mix-blend-mode: difference, so black leaves the page untouched and ivory
 * turns ivory paper into ink and black type into ivory, along the exact edge
 * of the liquid.
 */
export const DISPLAY = `${HEAD}
uniform sampler2D uDye, uRipple;
uniform vec2 uDyeTexel, uRippleTexel;
uniform float uAspect, uTime;
${NOISE}
const vec3 PAPER = vec3(0.949, 0.933, 0.902);

float dye(vec2 uv) {
  vec2 t = uDyeTexel * 0.75;
  return 0.25 * (texture(uDye, uv + t).x + texture(uDye, uv - t).x
    + texture(uDye, uv + vec2(t.x, -t.y)).x + texture(uDye, uv + vec2(-t.x, t.y)).x);
}
void main() {
  vec2 p = vUv * vec2(uAspect, 1.0);
  float hl = texture(uRipple, vUv - vec2(uRippleTexel.x, 0.0)).x;
  float hr = texture(uRipple, vUv + vec2(uRippleTexel.x, 0.0)).x;
  float hb = texture(uRipple, vUv - vec2(0.0, uRippleTexel.y)).x;
  float ht = texture(uRipple, vUv + vec2(0.0, uRippleTexel.y)).x;
  vec2 wave = vec2(hr - hl, ht - hb);

  vec2 warp = vec2(vnoise(p * 42.0 + uTime * 0.12), vnoise(p * 42.0 + 17.0 - uTime * 0.12)) - 0.5;
  vec2 uv = vUv + (warp * 0.006 + wave * 0.05) / vec2(uAspect, 1.0);
  float d = dye(uv);

  float feather = (fbm(p * 34.0) - 0.47) * 0.20;
  float ink = smoothstep(0.17, 0.27, d + feather * smoothstep(0.03, 0.2, d) * (1.0 - smoothstep(0.4, 0.8, d)));
  float halo = smoothstep(0.02, 0.26, d) * 0.13;

  vec2 e = uDyeTexel * 2.5;
  vec2 g = vec2(dye(uv + vec2(e.x, 0.0)) - dye(uv - vec2(e.x, 0.0)),
                dye(uv + vec2(0.0, e.y)) - dye(uv - vec2(0.0, e.y)));
  vec3 n = normalize(vec3(-g * 1.6 - wave * 5.0, 0.55));
  float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.65, 0.55))), 0.0), 26.0);
  float sheen = ink * spec * 0.30 * smoothstep(0.02, 0.18, length(g) + length(wave) * 2.0);

  float ripple = clamp(-(wave.x * 0.6 - wave.y) * 0.9, 0.0, 0.16) * (1.0 - ink);
  float cover = max(ink * 0.965, max(halo, ripple));
  o = vec4(PAPER * max(cover - sheen, 0.0), 1.0);
}`;
