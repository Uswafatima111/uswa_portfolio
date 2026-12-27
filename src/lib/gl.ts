/** Small WebGL2 helpers shared by the ink simulation and the prelude. */

export const FULLSCREEN_VERT = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export interface Program {
  handle: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

export function createProgram(
  gl: WebGL2RenderingContext,
  frag: string,
  vert = FULLSCREEN_VERT,
  feedback?: string[],
): Program {
  const handle = gl.createProgram()!;
  const shaders = [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const;
  const compiled = shaders.map(([type, src]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(handle, shader);
    return shader;
  });
  gl.bindAttribLocation(handle, 0, "aPos");
  if (feedback) gl.transformFeedbackVaryings(handle, feedback, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    const log = compiled.map((s) => gl.getShaderInfoLog(s)).join("\n");
    throw new Error(`Shader failed to build: ${gl.getProgramInfoLog(handle)}\n${log}`);
  }
  compiled.forEach((s) => gl.deleteShader(s));

  const u: Program["u"] = {};
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(handle, i)!;
    u[info.name] = gl.getUniformLocation(handle, info.name);
  }
  return { handle, u };
}

export function createFullscreenTriangle(gl: WebGL2RenderingContext) {
  const vao = gl.createVertexArray()!;
  const buffer = gl.createBuffer()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return {
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
    dispose: () => {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
    },
  };
}
