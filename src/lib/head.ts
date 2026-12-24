import { rig, type Box } from "@/data/rig";

/**
 * Turns the drawn head for real. The drawing is laid over a relief measured on the original photo, then rotated in
 * three dimensions: the nose leads, the far cheek slips behind it, the ears travel the other way, and the evening light
 * stays where it is while the face moves through it. Plain WebGL 2: one small mesh, two textures, no library.
 */
export type HeadPose = { yaw: number; pitch: number; gazeX: number; gazeY: number; blink: number; warm: number; cool: number };
export type HeadSources = { head: HTMLImageElement; iris: HTMLImageElement[]; lashes: HTMLImageElement; shut: HTMLImageElement; jaw: HTMLImageElement };

/** Room around the head box for the turn, as shares of its width and height. */
const PAD = { x: 0.2, y: 0.07 };
export const headCanvasBox: Box = (() => { const [l, t, w, h] = rig.head.box; return [l - w * PAD.x, t - h * PAD.y, w * (1 + 2 * PAD.x), h * (1 + 2 * PAD.y)]; })();

const VERT = `#version 300 es
in vec2 uv; in float height; in vec3 normal;
uniform vec2 turn, axis; uniform float aspect; uniform vec2 pad;
out vec2 vUv; out vec3 vN; out float vRest;
mat3 rot(float y, float p) {
  float a = cos(y), b = sin(y), c = cos(p), d = sin(p);
  return mat3(c0(a, 0., -b), c0(0., 1., 0.), c0(b, 0., a)) * mat3(c0(1., 0., 0.), c0(0., c, d), c0(0., -d, c));
}
void main() {
  vec3 p = vec3(uv.x - axis.x, (uv.y - axis.y) * aspect, height);
  mat3 r = rot(turn.x, turn.y);
  vec3 q = r * p;
  float lens = (5.2 - p.z) / (5.2 - q.z); // exactly the drawing when the head is straight
  vec2 at = vec2(q.x * lens + axis.x, q.y * lens / aspect + axis.y);
  vec2 frame = (at + pad) / (1. + 2. * pad);
  gl_Position = vec4(frame.x * 2. - 1., 1. - frame.y * 2., -q.z * .5, 1.);
  vUv = uv; vN = r * normal; vRest = dot(normal, normalize(vec3(.5, -.32, .8)));
}`.replaceAll("c0(", "vec3(");

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vN; in float vRest;
uniform sampler2D head, parts, jaw; uniform vec4 face; uniform vec2 band; uniform vec2 gaze, turn; uniform vec3 mood;
out vec4 colour;
vec4 part(vec2 f, float row) {
  if (f.x < 0. || f.x > 1. || f.y < 0. || f.y > 1.) return vec4(0.);
  return texture(parts, vec2(f.x, (row + clamp(f.y, .01, .99)) * .25));
}
vec4 over(vec4 a, vec4 b) { return a + b * (1. - a.a); }
void main() {
  vec4 c = texture(head, vUv);
  // The drawing has a painted light along the jaw. Seen from the side it would stretch into a patch, so a plain jaw
  // fades in as that side comes round, and the live light below takes over.
  vec2 j = vec2(vUv.x, (vUv.y - band.x) / band.y);
  if (j.y > 0. && j.y < 1.) {
    vec4 plain = texture(jaw, j) * smoothstep(.02, .16, vUv.x < .5 ? turn.x : -turn.x);
    c.rgb = c.rgb * (1. - plain.a) + plain.rgb * c.a;
  }
  vec2 f = (vUv - face.xy) / face.zw;
  c = over(part(f - gaze, 0.) * part(f, 1.).a, c);
  c = over(part(f, 2.), c);
  c = over(part(f, 3.) * mood.x, c);
  if (c.a < .02) discard;
  vec3 n = normalize(vN);
  float light = 1. + (dot(n, normalize(vec3(.5, -.32, .8))) - vRest) * .55;
  c.rgb *= clamp(light, .72, 1.28);
  float right = smoothstep(.42, .98, n.x), left = smoothstep(.42, .98, -n.x);
  c.rgb = mix(c.rgb, vec3(1., .69, .4) * c.a, right * mood.y);
  c.rgb = mix(c.rgb, vec3(.22, .86, .84) * c.a, left * mood.z);
  colour = c;
}`;

/** Irises, eye openings, lashes and closed lids, stacked in one texture. */
function sheet({ iris, lashes, shut }: HeadSources) {
  const S = 2, w = lashes.naturalWidth * S, h = lashes.naturalHeight * S;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h * 4;
  const c = canvas.getContext("2d")!, [fl, ft, fw, fh] = rig.face;
  rig.eyes.forEach((e, i) => {
    const [l, t, bw, bh] = e.box, x = ((l - fl) / fw) * w, y = ((t - ft) / fh) * h, ew = (bw / fw) * w, eh = (bh / fh) * h;
    c.drawImage(iris[i]!, x + (e.iris[0] / 100) * ew, y + (e.iris[1] / 100) * eh, (e.iris[2] / 100) * ew, (e.iris[3] / 100) * eh);
    c.beginPath();
    for (const m of e.clip.matchAll(/([\d.]+)% ([\d.]+)%/g)) c.lineTo(x + (Number(m[1]) / 100) * ew, y + h + (Number(m[2]) / 100) * eh);
    c.fill();
  });
  c.drawImage(lashes, 0, h * 2, w, h);
  c.drawImage(shut, 0, h * 3, w, h);
  return canvas;
}

/** Returns null when WebGL 2 is missing: the flat layers stay in place. */
export function createHead(canvas: HTMLCanvasElement, sources: HeadSources, onLost: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("Head shader", gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);

  // Relief → vertices with normals.
  const { nx, ny, min, max, axis, data } = rig.relief;
  const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
  const aspect = sources.head.naturalHeight / sources.head.naturalWidth;
  const height = (x: number, y: number) => min + (bytes[Math.min(ny - 1, Math.max(0, y)) * nx + Math.min(nx - 1, Math.max(0, x))]! / 255) * (max - min);
  const verts: number[] = [], index: number[] = [];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const dx = ((height(x + 1, y) - height(x - 1, y)) * (nx - 1)) / 2, dy = ((height(x, y + 1) - height(x, y - 1)) * (ny - 1)) / 2 / aspect;
    const len = Math.hypot(dx, dy, 1);
    verts.push(x / (nx - 1), y / (ny - 1), height(x, y), -dx / len, -dy / len, 1 / len);
    if (x < nx - 1 && y < ny - 1) { const i = y * nx + x; index.push(i, i + 1, i + nx, i + 1, i + nx + 1, i + nx); }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  for (const [name, size, offset] of [["uv", 2, 0], ["height", 1, 8], ["normal", 3, 12]] as const) {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 24, offset);
  }

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [sources.head, sheet(sources), sources.jaw].forEach((src, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  });
  const u = (name: string) => gl.getUniformLocation(program, name);
  const [hl, ht, hw, hh] = rig.head.box, [fl, ft, fw, fh] = rig.face;
  gl.uniform1i(u("head"), 0); gl.uniform1i(u("parts"), 1); gl.uniform1i(u("jaw"), 2);
  gl.uniform2f(u("band"), rig.jaw.top, rig.jaw.height);
  gl.uniform1f(u("aspect"), aspect); gl.uniform2f(u("axis"), axis[0], axis[1]); gl.uniform2f(u("pad"), PAD.x, PAD.y);
  gl.uniform4f(u("face"), (fl - hl) / hw, (ft - ht) / hh, fw / hw, fh / hh);
  const turn = u("turn"), gaze = u("gaze"), mood = u("mood");
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    /** cssWidth: width of the canvas on screen. Called on resize only. */
    resize(cssWidth: number, ratio: number) {
      const w = Math.min(1000, Math.round(cssWidth * ratio)), h = Math.round((w * aspect * (1 + 2 * PAD.y)) / (1 + 2 * PAD.x));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    },
    draw(p: HeadPose) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(turn, p.yaw, p.pitch); gl.uniform2f(gaze, p.gazeX, p.gazeY); gl.uniform3f(mood, p.blink, p.warm, p.cool);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    },
    destroy() { canvas.removeEventListener("webglcontextlost", onLost); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
