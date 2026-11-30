// WebGL point sprites for large scatters (the console renders with Plotly's
// scattergl for the same reason). Positions arrive in device pixels; each
// point is an anti-aliased disc with its own color, alpha and size.

const VERT = `
attribute vec2 a_pos;
attribute vec4 a_color;
attribute float a_size;
uniform vec2 u_res;
varying vec4 v_color;
varying float v_size;
void main() {
  vec2 clip = a_pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = a_size + 1.0;
  v_color = a_color;
  v_size = a_size;
}`;

const FRAG = `
precision mediump float;
varying vec4 v_color;
varying float v_size;
void main() {
  float d = length(gl_PointCoord - 0.5) * (v_size + 1.0);
  float edge = 1.0 - smoothstep(v_size * 0.5 - 0.5, v_size * 0.5 + 0.5, d);
  float a = v_color.a * edge;
  if (a <= 0.0) discard;
  gl_FragColor = vec4(v_color.rgb * a, a);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

export class GLPoints {
  private gl: WebGLRenderingContext;
  private res: WebGLUniformLocation;
  private bufPos: WebGLBuffer;
  private bufColor: WebGLBuffer;
  private bufSize: WebGLBuffer;
  readonly pos: Float32Array;
  readonly color: Float32Array;
  readonly size: Float32Array;

  static create(canvas: HTMLCanvasElement, n: number): GLPoints | null {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    try {
      return new GLPoints(gl, n);
    } catch {
      return null;
    }
  }

  private constructor(gl: WebGLRenderingContext, n: number) {
    this.gl = gl;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    gl.useProgram(prog);
    this.res = gl.getUniformLocation(prog, "u_res")!;

    const attrib = (name: string, size: number) => {
      const buf = gl.createBuffer()!;
      const loc = gl.getAttribLocation(prog, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    };
    this.bufPos = attrib("a_pos", 2);
    this.bufColor = attrib("a_color", 4);
    this.bufSize = attrib("a_size", 1);
    this.pos = new Float32Array(n * 2);
    this.color = new Float32Array(n * 4);
    this.size = new Float32Array(n);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Draws the first `count` points from pos/color/size (device px; color rgba 0–1, straight alpha). */
  draw(count: number, width: number, height: number) {
    const gl = this.gl;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (count === 0) return;
    gl.uniform2f(this.res, width, height);
    const upload = (buf: WebGLBuffer, data: Float32Array) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    };
    upload(this.bufPos, this.pos);
    upload(this.bufColor, this.color);
    upload(this.bufSize, this.size);
    gl.drawArrays(gl.POINTS, 0, count);
  }
}
