import { NOISE } from "./noise";

/**
 * The opening object. An orthographic sphere whose radius is displaced by
 * travelling waves, first shaded as water, then as black liquid. Working from a
 * displaced sphere instead of marching a distance field keeps it to a handful
 * of noise lookups per pixel.
 */
export const PRELUDE = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec2 uRes;
uniform float uTime, uRadius, uInk, uMark, uFlood;
uniform sampler2D uText;
${NOISE}

const vec3 IVORY = vec3(0.949, 0.933, 0.902);

float wobble(vec3 d) {
  float t = uTime;
  float w = sin(d.x * 3.1 + t * 2.1) * sin(d.y * 2.7 - t * 1.6) * 0.5
          + sin(d.y * 4.6 + d.z * 3.0 + t * 1.9) * 0.28
          + sin(d.x * 6.3 - d.z * 4.0 - t * 2.4) * 0.13;
  return w * mix(0.035, 0.075, uInk);
}

/* A dark studio: one tall softbox, one overhead strip, a low rim light. */
float studio(vec3 r) {
  float tall = smoothstep(0.17, 0.05, abs(r.x + 0.62)) * smoothstep(0.75, 0.35, abs(r.y - 0.12));
  float top = smoothstep(0.62, 0.86, r.y) * smoothstep(0.95, 0.3, abs(r.x - 0.15));
  float rim = smoothstep(0.24, 0.04, abs(r.x - 0.8)) * smoothstep(0.7, 0.1, abs(r.y + 0.25)) * 0.55;
  float floorGlow = smoothstep(-0.1, -0.95, r.y) * 0.10;
  return tall + top * 0.85 + rim + floorGlow + 0.02;
}

float backdrop(vec2 p) {
  float v = 0.115 * exp(-dot(p - vec2(0.0, 0.06), p - vec2(0.0, 0.06)) * 2.2);
  return v + 0.018;
}

void main() {
  vec2 p = (vUv - 0.5) * uRes / min(uRes.x, uRes.y);
  float bg = backdrop(p) * (1.0 - uFlood);

  /* soft contact with the darkness below */
  float r = uRadius;
  vec2 s = (p - vec2(0.0, -r * 1.35)) / vec2(r * 1.1, r * 0.16);
  bg *= 1.0 - 0.55 * exp(-dot(s, s)) * step(0.001, r);

  float plen = length(p);
  vec3 dir = normalize(vec3(p, 1e-4));
  float rr = r * (1.0 + wobble(dir));
  for (int i = 0; i < 3; i++) {
    float z = sqrt(max(rr * rr - plen * plen, 0.0));
    dir = normalize(vec3(p, z + 1e-4));
    rr = r * (1.0 + wobble(dir));
  }
  float px = 1.5 / min(uRes.x, uRes.y);
  float mask = smoothstep(px, -px, plen - rr);

  float col = bg;
  if (mask > 0.0) {
    const float e = 0.03;
    float w0 = wobble(dir);
    vec3 g = vec3(wobble(normalize(dir + vec3(e, 0, 0))) - w0,
                  wobble(normalize(dir + vec3(0, e, 0))) - w0,
                  wobble(normalize(dir + vec3(0, 0, e))) - w0) / e;
    vec3 n = normalize(dir - (g - dot(g, dir) * dir));

    /* UF rises through the surface */
    vec2 tuv = p / (r * 1.55) * vec2(1.0, 1.0) + 0.5 + n.xy * 0.015;
    float letter = texture(uText, tuv).r;
    float lx = texture(uText, tuv + vec2(0.006, 0.0)).g - texture(uText, tuv - vec2(0.006, 0.0)).g;
    float ly = texture(uText, tuv + vec2(0.0, 0.006)).g - texture(uText, tuv - vec2(0.0, 0.006)).g;
    float rise = smoothstep(0.0, 0.35, uMark * 1.45 - fbm(p / r * 2.4 + 3.0) - 0.1);
    n = normalize(n - vec3(lx, ly, 0.0) * 1.3 * rise);

    vec3 v = vec3(0.0, 0.0, 1.0);
    float ndv = max(n.z, 0.0);
    float fres = pow(1.0 - ndv, 4.0);
    vec3 refl = reflect(-v, n);
    float mirror = studio(refl);

    /* water: the room, bent and upside down, with a bright caustic */
    vec3 bent = refract(-v, n, 0.75);
    float through = backdrop(-p * 1.6 + bent.xy * 0.5) * 1.5 + 0.35 * studio(vec3(-bent.xy * 2.3, 0.3));
    float caustic = exp(-dot(p / r - vec2(0.32, -0.46), p / r - vec2(0.32, -0.46)) * 9.0) * 0.55;
    float water = through + caustic + mirror * (0.10 + 0.9 * fres) + fres * 0.12;

    /* ink: black, only the reflections speak */
    float ink = mirror * (0.22 + 0.78 * fres) + 0.006;
    float metal = 0.60 + 0.34 * mirror + 0.10 * n.y;
    ink = mix(ink, metal, letter * rise);

    /* pigment bleeds through the water from the inside out */
    float bleed = fbm(p / r * 2.2 + vec2(0.0, -uTime * 0.6)) + 0.28 * (1.0 - plen / max(r, 1e-3));
    float k = smoothstep(0.0, 0.22, uInk * 1.25 - 1.0 + bleed);
    col = mix(col, mix(water, ink, k), mask);
  }

  col *= 1.0 - uFlood;
  col += (hash21(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.022 * (1.0 - uFlood);
  /* match the pure black the ink layer produces over paper */
  o = vec4(IVORY * max(col, 0.0) * 1.05, 1.0);
}`;
