/** One step of motion for every dot. First the flight in, then a spring that always pulls it home. */
export const DOTS_STEP = /* glsl */ `#version 300 es
layout(location = 0) in vec4 aPos;  // position, velocity
layout(location = 1) in vec4 aDot;  // home, starting point
uniform float uJoin, uDt, uReach;
uniform vec3 uHand;                 // position, strength
out vec4 vState;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec2 home = aDot.xy;
  float seed = hash(home * 7.0);
  if (uJoin < 1.0) {
    float t = clamp(uJoin * 1.2 - seed * 0.2, 0.0, 1.0);
    float ease = t * t * t * (t * (6.0 * t - 15.0) + 10.0);
    vec2 way = home - aDot.zw;
    // Each dot takes its own curve.
    vec2 curve = vec2(-way.y, way.x) * sin(ease * 3.14159) * (hash(home * 3.0 + 9.0) - 0.5) * 0.7;
    vState = vec4(aDot.zw + way * ease + curve, 0.0, 0.0);
    return;
  }
  vec2 p = aPos.xy;
  vec2 v = aPos.zw;
  vec2 pull = (home - p) * (34.0 + 22.0 * seed) - v * 8.5;
  vec2 away = p - uHand.xy;
  float d = length(away);
  float near = max(1.0 - d / uReach, 0.0);
  vec2 dir = d > 0.01 ? away / d : vec2(cos(seed * 6.28), sin(seed * 6.28));
  // Pushed out, with a slight swirl so the crowd does not move as one.
  pull += (dir + vec2(-dir.y, dir.x) * (seed - 0.5) * 0.9) * near * uReach * 95.0 * (0.6 + 0.8 * seed) * uHand.z;
  v += pull * uDt;
  vState = vec4(p + v * uDt, v);
}`;

export const DOTS_VERT = /* glsl */ `#version 300 es
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aDot;
uniform vec2 uView;
uniform float uSize;
out float vSize;
void main() {
  // Fine specks in flight that swell and close up once home, so the settled name reads as solid black.
  float home = 1.0 - smoothstep(0.0, 14.0, distance(aPos.xy, aDot.xy));
  vSize = uSize * mix(1.12, 1.66, home) * (0.8 + 0.4 * fract(aDot.x * 12.9898 + aDot.y * 78.233));
  gl_PointSize = vSize + 1.0;
  gl_Position = vec4(aPos.xy / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

export const DOTS_FRAG = /* glsl */ `#version 300 es
precision mediump float;
in float vSize;
out vec4 o;
void main() {
  float r = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  float a = clamp(vSize * 0.5 + 0.5 - r, 0.0, 1.0);
  o = vec4(vec3(0.02, 0.018, 0.016) * a, a);
}`;

/** Stands in while only the step above runs. */
export const DOTS_BLANK = /* glsl */ `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(0.0); }`;
