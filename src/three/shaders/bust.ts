import { NOISE } from "./noise";

/** A flat ink silhouette that swells into a glossy body. uFill runs from 0, a stain on paper, to 1, a full volume. */
export const BUST_VERT = /* glsl */ `#version 300 es
in vec2 aPos;
uniform sampler2D uShape;
uniform float uFill, uSide, uTime, uAspect;
uniform vec2 uTurn;
out vec2 vUv;
out vec3 vPos;
out mat3 vSpin;
out vec2 vRipple;
${NOISE}
void main() {
  vec2 q = vec2(aPos.x, aPos.y * uAspect);
  vRipple = vec2(fbm(q * 7.0 + uTime * 0.22), fbm(q * 7.0 + 19.0 - uTime * 0.2)) - 0.47;
  vUv = aPos;
  float depth = texture(uShape, aPos).x;
  vec3 p = vec3((aPos.x - 0.5), (0.5 - aPos.y) * uAspect, depth * uSide * uFill);
  // Small currents run through the body the whole time.
  p.xy += 0.0045 * uFill * vec2(sin(p.y * 11.0 + uTime * 1.7), cos(p.x * 13.0 - uTime * 1.3));
  p.z *= 1.0 + 0.05 * sin(uTime * 1.1 + p.y * 5.0);
  float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y);
  mat3 spin = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
  p = spin * p;
  vPos = p;
  vSpin = spin;
  float w = 1.0 - p.z * 0.42;
  gl_Position = vec4(p.x * 2.0 / 1.16, p.y * 2.0 / (uAspect * 1.16), -p.z * w, w);
}`;

export const BUST_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vPos;
in mat3 vSpin;
in vec2 vRipple;
out vec4 o;
uniform sampler2D uImage, uShape;
uniform float uFlow, uFill, uSide, uTime, uAspect;
${NOISE}
void main() {
  vec2 q = vec2(vUv.x, vUv.y * uAspect);
  float wet = 1.0, lip = 0.0;
  vec2 bend = 0.0015 * uFill * vec2(sin(q.y * 17.0 + uTime * 1.6), cos(q.x * 19.0 - uTime * 1.4));
  // The pour is the expensive part and lasts a second and a half. After that it is skipped.
  if (uFlow < 1.0) {
    float fingers = fbm(q * vec2(5.0, 1.6) + vec2(0.0, -uTime * 0.5)) * 0.42;
    float front = uFlow * 1.62 - vUv.y - fingers + 0.12;
    wet = smoothstep(0.0, 0.012, front);
    if (wet <= 0.0) discard;
    float unrest = (1.0 - smoothstep(0.0, 0.75, front)) * (1.0 - smoothstep(0.8, 1.0, uFlow));
    if (unrest > 0.0) bend += (vec2(fbm(q * 4.0 + uTime * 0.9), fbm(q * 4.0 + 31.0 - uTime * 0.8)) - 0.47) * unrest * 0.24;
    lip = (1.0 - smoothstep(0.004, 0.03, front)) * (1.0 - smoothstep(0.85, 1.0, uFlow)) * 0.9;
  }
  float ink = texture(uImage, clamp(vUv + bend, 0.0, 1.0)).a;
  float alpha = max(ink, lip) * wet;
  if (alpha < 0.004) discard;

  vec3 shape = texture(uShape, vUv).xyz;
  vec3 n = normalize(vec3(shape.yz * uFill + vRipple * 0.55 * uFill, 0.34) * vec3(1.0, 1.0, uSide));
  n = normalize(vSpin * n);
  vec3 eye = vec3(0.0, 0.0, 1.0);
  // A tall window to the upper left, a cool strip behind, and light grazing the rim.
  float key = pow(max(dot(n, normalize(vec3(-0.55, 0.62, 0.75))), 0.0), 26.0);
  float broad = pow(max(dot(n, normalize(vec3(-0.6, 0.35, 0.6))), 0.0), 5.0);
  float back = pow(max(dot(n, normalize(vec3(0.85, 0.05, 0.4))), 0.0), 12.0);
  float rim = pow(1.0 - abs(dot(n, eye)), 3.0);
  vec3 col = vec3(0.043, 0.039, 0.035);
  col += vec3(0.95, 0.93, 0.9) * (key * 0.85 + broad * 0.2 + back * 0.34 + rim * 0.12) * uFill;
  o = vec4(min(col, 1.0) * alpha, alpha);
}`;
