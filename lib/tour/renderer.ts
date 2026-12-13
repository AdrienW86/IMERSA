/**
 * Rendu WebGL 2 des panoramas : un seul triangle plein écran, deux panoramas
 * (départ, arrivée) projetés sur le volume approximatif de leur pièce.
 *
 * Au repos, l'objectif est au point de prise de vue : l'image est la photo
 * exacte. Pendant un déplacement, chaque rayon est intersecté avec le volume de
 * la pièce (sol, plafond, murs cylindriques) puis relu depuis le point de prise
 * de vue : le sol défile sous la caméra et les murs se rapprochent, comme en
 * marchant, pendant le fondu vers la pièce suivante.
 */

import type { RoomProxy } from "@/types/tour";
import type { PanoTexture } from "./textures";

const VERTEX = /* glsl */ `#version 300 es
out vec2 vNdc;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vNdc = p * 2.0 - 1.0;
  gl_Position = vec4(vNdc, 0.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vNdc;
out vec4 outColor;

uniform sampler2D uA0;
uniform sampler2D uA1;
uniform sampler2D uB0;
uniform sampler2D uB1;
uniform float uAFull;
uniform float uBFull;
uniform mat3 uRotA;
uniform mat3 uRotB;
uniform vec3 uPosA;
uniform vec3 uPosB;
uniform vec3 uRoomA;
uniform vec3 uRoomB;
uniform float uBlend;
uniform float uTravel;
uniform vec2 uTan;
uniform float uFade;

const float PI = 3.141592653589793;

vec3 reproject(vec3 p, vec3 d, vec3 room) {
  // Murs : cylindre vertical de rayon room.x autour du point de prise de vue.
  float a = max(dot(d.xz, d.xz), 1e-6);
  float b = dot(p.xz, d.xz);
  float c = dot(p.xz, p.xz) - room.x * room.x;
  float t = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
  // Sol et plafond.
  if (d.y < -1e-4) t = min(t, (-room.y - p.y) / d.y);
  if (d.y > 1e-4) t = min(t, (room.z - p.y) / d.y);
  return normalize(p + d * t);
}

vec3 pano(sampler2D lo, sampler2D hi, float k, vec3 d) {
  vec2 uv = vec2(0.5 + atan(d.x, -d.z) / (2.0 * PI), 0.5 - asin(clamp(d.y, -1.0, 1.0)) / PI);
  // Raccord de l'image (u = 0 / 1) : dérivées corrigées pour éviter une couture.
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  dx.x -= round(dx.x);
  dy.x -= round(dy.x);
  vec3 c = textureGrad(lo, uv, dx, dy).rgb;
  if (k > 0.0) c = mix(c, textureGrad(hi, uv, dx, dy).rgb, k);
  return c;
}

void main() {
  vec3 ray = normalize(vec3(vNdc.x * uTan.x, vNdc.y * uTan.y, -1.0));
  vec3 dA = reproject(uPosA, uRotA * ray, uRoomA);
  vec3 col = pano(uA0, uA1, uAFull, dA);
  if (uBlend > 0.0) {
    vec3 dB = reproject(uPosB, uRotB * ray, uRoomB);
    col = mix(col, pano(uB0, uB1, uBFull, dB), uBlend);
  }
  // Légère respiration de l'exposition au passage d'une pièce à l'autre (adaptation de l'oeil).
  float pass = sin(uTravel * PI);
  col *= 1.0 - 0.06 * pass * pass;
  // Vignettage optique discret.
  float r = dot(vNdc * vec2(0.85, 1.0), vNdc * vec2(0.85, 1.0));
  col *= 1.0 - 0.18 * r * r;
  outColor = vec4(col * uFade, 1.0);
}`;

export interface SlotState {
  texture: PanoTexture;
  yaw: number;
  pitch: number;
  offset: readonly [number, number, number];
  room: RoomProxy;
}

export interface DrawParams {
  a: SlotState;
  b: SlotState | null;
  blend: number;
  travel: number;
  /** Champ de vision vertical (degrés). */
  fov: number;
  fade: number;
}

const DEG = Math.PI / 180;

/** Matrice de rotation (colonnes) : inclinaison puis cap. */
function rotation(yawDeg: number, pitchDeg: number): Float32Array {
  const y = yawDeg * DEG;
  const p = pitchDeg * DEG;
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cp = Math.cos(p);
  const sp = Math.sin(p);
  // R = Ry(-yaw) · Rx(pitch) ; cap positif = tourner à droite (vers +x quand on regarde -z).
  return new Float32Array([cy, 0, sy, -sy * sp, cp, cy * sp, -sy * cp, -sp, cy * cp]);
}

export class PanoramaRenderer {
  readonly gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private u: Record<string, WebGLUniformLocation | null> = {};
  readonly maxTextureSize: number;
  readonly maxAnisotropy: number;
  private aniso: EXT_texture_filter_anisotropic | null;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error("WebGL 2 indisponible");
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.maxAnisotropy = this.aniso ? (gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1;

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`Shader : ${gl.getShaderInfoLog(shader)}`);
      }
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Programme : ${gl.getProgramInfoLog(program)}`);
    }
    this.program = program;
    this.vao = gl.createVertexArray()!;
    for (const name of [
      "uA0", "uA1", "uB0", "uB1", "uAFull", "uBFull", "uRotA", "uRotB", "uPosA", "uPosB",
      "uRoomA", "uRoomB", "uBlend", "uTravel", "uTan", "uFade",
    ]) {
      this.u[name] = gl.getUniformLocation(program, name);
    }
    gl.useProgram(program);
    gl.uniform1i(this.u.uA0, 0);
    gl.uniform1i(this.u.uA1, 1);
    gl.uniform1i(this.u.uB0, 2);
    gl.uniform1i(this.u.uB1, 3);
  }

  /** Applique le filtrage commun (trilinéaire + anisotrope) à une texture liée. */
  configureBoundTexture() {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.aniso) {
      gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, this.maxAnisotropy));
    }
  }

  resize(width: number, height: number, dpr: number) {
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  draw(params: DrawParams) {
    const gl = this.gl;
    const { a, b } = params;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    const tanY = Math.tan((params.fov * DEG) / 2);
    const aspect = this.canvas.width / this.canvas.height;
    gl.uniform2f(this.u.uTan, tanY * aspect, tanY);
    gl.uniform1f(this.u.uFade, params.fade);
    gl.uniform1f(this.u.uTravel, params.travel);

    const bind = (unit: number, tex: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    };

    const preview = (t: PanoTexture) => t.preview ?? t.full!;
    bind(0, preview(a.texture));
    bind(1, a.texture.full ?? preview(a.texture));
    gl.uniform1f(this.u.uAFull, a.texture.full ? a.texture.fullMix : 0);
    gl.uniformMatrix3fv(this.u.uRotA, false, rotation(a.yaw, a.pitch));
    gl.uniform3fv(this.u.uPosA, [...a.offset]);
    gl.uniform3f(this.u.uRoomA, a.room.radius, a.room.eye, a.room.ceiling);

    const slotB = b ?? a;
    bind(2, preview(slotB.texture));
    bind(3, slotB.texture.full ?? preview(slotB.texture));
    gl.uniform1f(this.u.uBFull, slotB.texture.full ? slotB.texture.fullMix : 0);
    gl.uniformMatrix3fv(this.u.uRotB, false, rotation(slotB.yaw, slotB.pitch));
    gl.uniform3fv(this.u.uPosB, [...slotB.offset]);
    gl.uniform3f(this.u.uRoomB, slotB.room.radius, slotB.room.eye, slotB.room.ceiling);
    gl.uniform1f(this.u.uBlend, b ? params.blend : 0);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteProgram(this.program);
    gl.deleteVertexArray(this.vao);
  }
}
