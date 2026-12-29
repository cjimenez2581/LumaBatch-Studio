import { buildToneCurveLUT } from './colorPipeline';
import { EditParameters, HslChannelKey } from '../types/editor';

const HSL_ORDER: HslChannelKey[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'cyan',
  'blue',
  'purple',
  'magenta',
];

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uImage;
uniform sampler2D uCurveLut;
uniform vec2 uResolution;

uniform vec3 uWb;
uniform float uExpGain;
uniform float uContrast;
uniform float uHighlights;
uniform float uShadows;
uniform float uWhites;
uniform float uBlacks;
uniform float uClarity;
uniform float uDehaze;
uniform float uVibrance;
uniform float uSaturation;

uniform float uBwEnabled;
uniform vec3 uBwMixer;

uniform float uHasHsl;
uniform vec3 uHsl[8];

uniform vec3 uSplitHighColor;
uniform vec3 uSplitShadColor;
uniform float uSplitHighAmt;
uniform float uSplitShadAmt;
uniform float uSplitBalance;

uniform float uVigAmt;
uniform float uVigMid;
uniform float uVigFeather;

uniform float uGrainAmt;
uniform float uGrainScale;
uniform float uGrainRough;

const float PI = 3.14159265359;

float getLuma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec3 rgbToHsl(vec3 c) {
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float l = (maxC + minC) * 0.5;
  float d = maxC - minC;
  if (d < 0.00001) return vec3(0.0, 0.0, l);
  float s = l > 0.5
    ? d / max(0.0001, 2.0 - maxC - minC)
    : d / max(0.0001, maxC + minC);
  float h = 0.0;
  if (maxC == c.r) {
    h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
  } else if (maxC == c.g) {
    h = (c.b - c.r) / d + 2.0;
  } else {
    h = (c.r - c.g) / d + 4.0;
  }
  return vec3(h * 60.0, s, l);
}

float hueToRgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 hslToRgb(vec3 hsl) {
  float h = hsl.x;
  float s = hsl.y;
  float l = hsl.z;
  if (s <= 0.00001) return vec3(l);
  float hn = mod(mod(h, 360.0) + 360.0, 360.0) / 360.0;
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
  float p = 2.0 * l - q;
  return vec3(
    hueToRgb(p, q, hn + 1.0 / 3.0),
    hueToRgb(p, q, hn),
    hueToRgb(p, q, hn - 1.0 / 3.0)
  );
}

float hueDistance(float h1, float h2) {
  float diff = mod(abs(h1 - h2), 360.0);
  return diff > 180.0 ? 360.0 - diff : diff;
}

float hashNoise(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z) * 2.0 - 1.0;
}

float sampleLocalBlurLuma(vec2 uv) {
  float radius = max(2.0, min(uResolution.x, uResolution.y) * 0.012);
  vec2 stepUv = (radius * 0.5) / uResolution;
  float sum = 0.0;
  for (int dy = -2; dy <= 2; dy++) {
    for (int dx = -2; dx <= 2; dx++) {
      vec2 offset = vec2(float(dx), float(dy)) * stepUv;
      vec3 s = texture2D(uImage, clamp(uv + offset, 0.0, 1.0)).rgb;
      sum += getLuma(s);
    }
  }
  return sum / 25.0;
}

void main() {
  vec4 tex = texture2D(uImage, vUv);
  vec3 c = tex.rgb * uWb * uExpGain;

  // 2. Dehaze
  if (abs(uDehaze) > 0.005) {
    if (uDehaze > 0.0) {
      float blackCut = uDehaze * 0.12;
      float scale = 1.0 / (1.0 - blackCut);
      c = (c - blackCut) * scale;
      float lD = getLuma(c);
      float satBoost = 1.0 + uDehaze * 0.18;
      c = mix(vec3(lD), c, satBoost);
    } else {
      float lift = -uDehaze * 0.09;
      c = c * (1.0 - lift) + lift * vec3(0.92, 0.90, 0.88);
    }
  }

  c = clamp(c, 0.0, 1.0);

  // 3. Tonal Zones: Highlights, Shadows, Whites, Blacks, Contrast
  float lum = getLuma(c);
  float toneDelta = 0.0;
  if (uHighlights != 0.0 && lum > 0.35) {
    float hMask = pow(max((lum - 0.35) / 0.65, 0.0001), 1.55);
    toneDelta += uHighlights * 0.34 * hMask;
  }
  if (uShadows != 0.0 && lum < 0.65) {
    float sMask = pow(max((0.65 - lum) / 0.65, 0.0001), 1.55);
    toneDelta += uShadows * 0.32 * sMask * (0.25 + lum * 0.75);
  }
  if (uWhites != 0.0) {
    toneDelta += uWhites * 0.22 * pow(max(lum, 0.0001), 2.2);
  }
  if (uBlacks != 0.0) {
    toneDelta += uBlacks * 0.18 * pow(max(1.0 - lum, 0.0001), 2.4);
  }

  c = clamp(c + toneDelta, 0.0, 1.0);

  if (uContrast != 1.0) {
    c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);
  }

  // 4. Clarity (GPU local micro-contrast / soft bloom)
  if (abs(uClarity) > 0.005) {
    float blurL = sampleLocalBlurLuma(vUv);
    float origLum = getLuma(c);
    float detail = origLum - blurL;
    float midWeight = 4.0 * origLum * (1.0 - origLum);
    float clarityDelta = detail * uClarity * 0.85 * (0.35 + 0.65 * midWeight);
    c = clamp(c + clarityDelta, 0.0, 1.0);
  }

  // 5. B&W Mixer OR 8-Band HSL + Vibrance/Saturation
  if (uBwEnabled > 0.5) {
    float gray = clamp(dot(c, uBwMixer), 0.0, 1.0);
    c = vec3(gray);
  } else {
    if (uHasHsl > 0.5) {
      vec3 hsl = rgbToHsl(c);
      if (hsl.y > 0.015) {
        float dh = 0.0;
        float ds = 0.0;
        float dl = 0.0;

        float centers[8];
        centers[0] = 0.0;
        centers[1] = 30.0;
        centers[2] = 60.0;
        centers[3] = 120.0;
        centers[4] = 185.0;
        centers[5] = 230.0;
        centers[6] = 275.0;
        centers[7] = 320.0;

        float widths[8];
        widths[0] = 32.0;
        widths[1] = 30.0;
        widths[2] = 34.0;
        widths[3] = 55.0;
        widths[4] = 42.0;
        widths[5] = 44.0;
        widths[6] = 40.0;
        widths[7] = 40.0;

        for (int i = 0; i < 8; i++) {
          vec3 adj = uHsl[i];
          float dist = hueDistance(hsl.x, centers[i]);
          if (dist < widths[i]) {
            float w = 0.5 * (1.0 + cos(PI * (dist / widths[i])));
            dh += adj.x * w;
            ds += adj.y * w;
            dl += adj.z * w;
          }
        }

        if (abs(dh) > 0.001 || abs(ds) > 0.001 || abs(dl) > 0.001) {
          hsl.x = mod(hsl.x + dh * 0.45 + 360.0, 360.0);
          float sScale = ds >= 0.0 ? 1.0 + (ds / 100.0) * 0.95 : 1.0 + ds / 100.0;
          hsl.y = clamp(hsl.y * sScale, 0.0, 1.0);
          float satWeight = min(1.0, hsl.y * 2.2);
          hsl.z = clamp(hsl.z + (dl / 100.0) * 0.24 * satWeight, 0.0, 1.0);
          c = hslToRgb(hsl);
        }
      }
    }

    // 6. Vibrance & Saturation
    if (abs(uVibrance) > 0.001 || abs(uSaturation) > 0.001) {
      float maxC = max(c.r, max(c.g, c.b));
      float minC = min(c.r, min(c.g, c.b));
      float avg = (c.r + c.g + c.b) / 3.0;
      float curSat = maxC - minC;
      float totalSatBoost = uSaturation;
      if (uVibrance != 0.0) {
        float skinProtect = (c.r > c.g && c.g > c.b) ? 0.65 : 1.0;
        totalSatBoost += uVibrance * (1.0 - curSat) * skinProtect * 0.85;
      }
      float mult = max(0.0, 1.0 + totalSatBoost);
      c = clamp(mix(vec3(avg), c, mult), 0.0, 1.0);
    }
  }

  // 7. Monotone Spline Tone Curve LUT
  c.r = texture2D(uCurveLut, vec2((c.r * 255.0 + 0.5) / 256.0, 0.5)).r;
  c.g = texture2D(uCurveLut, vec2((c.g * 255.0 + 0.5) / 256.0, 0.5)).r;
  c.b = texture2D(uCurveLut, vec2((c.b * 255.0 + 0.5) / 256.0, 0.5)).r;

  // 8. Split Toning
  if (uSplitHighAmt > 0.001 || uSplitShadAmt > 0.001) {
    float lSt = getLuma(c);
    float pivot = clamp(0.5 - uSplitBalance, 0.0, 1.0);
    if (uSplitHighAmt > 0.001) {
      float hw = clamp((lSt - pivot * 0.65) / max(0.01, 1.0 - pivot * 0.65), 0.0, 1.0) * uSplitHighAmt;
      c = clamp(c + (uSplitHighColor - 0.5) * hw, 0.0, 1.0);
    }
    if (uSplitShadAmt > 0.001) {
      float sw = clamp(1.0 - lSt / max(0.2, pivot * 1.35), 0.0, 1.0) * uSplitShadAmt;
      c = clamp(c + (uSplitShadColor - 0.5) * sw, 0.0, 1.0);
    }
  }

  // 9. Optical Radial Vignette
  if (abs(uVigAmt) > 0.005) {
    vec2 nPos = vec2(vUv.x * 2.0 - 1.0, (1.0 - vUv.y) * 2.0 - 1.0);
    float dist = length(nPos) / 1.41421356;
    if (dist > uVigMid) {
      float vT = clamp((dist - uVigMid) / uVigFeather, 0.0, 1.0);
      float smoothV = vT * vT * (3.0 - 2.0 * vT);
      c = clamp(c * (1.0 + uVigAmt * smoothV * 0.85), 0.0, 1.0);
    }
  }

  // 10. Procedural Analog Film Grain
  if (uGrainAmt > 0.001) {
    vec2 px = floor(vec2(vUv.x * uResolution.x, (1.0 - vUv.y) * uResolution.y));
    vec2 gPos = floor(px / uGrainScale);
    float coarse = hashNoise(gPos);
    float fine = hashNoise(px);
    float noise = mix(coarse, fine, uGrainRough * 0.45);
    float lGr = getLuma(c);
    float emulsionWeight = 0.35 + 0.65 * (4.0 * lGr * (1.0 - lGr));
    c = clamp(c + noise * uGrainAmt * emulsionWeight, 0.0, 1.0);
  }

  gl_FragColor = vec4(c, tex.a);
}
`;

function hslToRgbJS(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const conv = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 0.5) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [conv(hn + 1 / 3), conv(hn), conv(hn - 1 / 3)];
}

/**
 * Hardware-accelerated WebGL fragment shader renderer matching the 10-stage
 * color pipeline identically for sub-2ms (60–120 FPS) real-time slider feedback.
 */
export class WebGLPhotoRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private imageTex: WebGLTexture;
  private curveTex: WebGLTexture;
  private quadBuffer: WebGLBuffer;
  private width = 0;
  private height = 0;
  private curveRgba = new Uint8Array(256 * 4);
  private hslFlat = new Float32Array(24);
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  private constructor(
    gl: WebGLRenderingContext,
    program: WebGLProgram,
    imageTex: WebGLTexture,
    curveTex: WebGLTexture,
    quadBuffer: WebGLBuffer
  ) {
    this.gl = gl;
    this.program = program;
    this.imageTex = imageTex;
    this.curveTex = curveTex;
    this.quadBuffer = quadBuffer;

    const uniformNames = [
      'uImage',
      'uCurveLut',
      'uResolution',
      'uWb',
      'uExpGain',
      'uContrast',
      'uHighlights',
      'uShadows',
      'uWhites',
      'uBlacks',
      'uClarity',
      'uDehaze',
      'uVibrance',
      'uSaturation',
      'uBwEnabled',
      'uBwMixer',
      'uHasHsl',
      'uHsl[0]',
      'uSplitHighColor',
      'uSplitShadColor',
      'uSplitHighAmt',
      'uSplitShadAmt',
      'uSplitBalance',
      'uVigAmt',
      'uVigMid',
      'uVigFeather',
      'uGrainAmt',
      'uGrainScale',
      'uGrainRough',
    ];
    for (const name of uniformNames) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
  }

  public static create(canvas: HTMLCanvasElement): WebGLPhotoRenderer | null {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return null;

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('WebGL shader compile error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('WebGL program link error:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }

    const quadBuffer = gl.createBuffer();
    if (!quadBuffer) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const makeTex = () => {
      const tex = gl.createTexture();
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };

    const imageTex = makeTex();
    const curveTex = makeTex();
    if (!imageTex || !curveTex) return null;

    gl.useProgram(program);
    return new WebGLPhotoRenderer(gl, program, imageTex, curveTex, quadBuffer);
  }

  public setImage(pixels: Uint8ClampedArray, width: number, height: number): void {
    const gl = this.gl;
    this.width = width;
    this.height = height;

    if (gl.canvas.width !== width || gl.canvas.height !== height) {
      gl.canvas.width = width;
      gl.canvas.height = height;
    }
    gl.viewport(0, 0, width, height);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.imageTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)
    );
  }

  public render(params: EditParameters): void {
    if (this.width <= 0 || this.height <= 0) return;
    const gl = this.gl;
    const u = this.uniforms;

    gl.useProgram(this.program);

    // Upload 256-step Tone Curve LUT
    const lut = buildToneCurveLUT(params.toneCurve);
    for (let i = 0; i < 256; i++) {
      const v = lut[i];
      const o = i * 4;
      this.curveRgba[o] = v;
      this.curveRgba[o + 1] = v;
      this.curveRgba[o + 2] = v;
      this.curveRgba[o + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      256,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.curveRgba
    );

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.imageTex);

    gl.uniform1i(u['uImage'], 0);
    gl.uniform1i(u['uCurveLut'], 1);
    gl.uniform2f(u['uResolution'], this.width, this.height);

    const tempNorm = params.temperature / 100;
    const tintNorm = params.tint / 100;
    gl.uniform3f(
      u['uWb'],
      1 + tempNorm * 0.38 + tintNorm * 0.14,
      1 + tempNorm * 0.04 - tintNorm * 0.22,
      1 - tempNorm * 0.36 + tintNorm * 0.14
    );

    gl.uniform1f(u['uExpGain'], Math.pow(2, params.exposure));
    gl.uniform1f(u['uContrast'], 1 + params.contrast / 100);
    gl.uniform1f(u['uHighlights'], params.highlights / 100);
    gl.uniform1f(u['uShadows'], params.shadows / 100);
    gl.uniform1f(u['uWhites'], params.whites / 100);
    gl.uniform1f(u['uBlacks'], params.blacks / 100);
    gl.uniform1f(u['uClarity'], params.clarity / 100);
    gl.uniform1f(u['uDehaze'], params.dehaze / 100);
    gl.uniform1f(u['uVibrance'], params.vibrance / 100);
    gl.uniform1f(u['uSaturation'], params.saturation / 100);

    gl.uniform1f(u['uBwEnabled'], params.bwEnabled ? 1 : 0);
    const bwSum = Math.max(
      1,
      params.bwMixer.red + params.bwMixer.green + params.bwMixer.blue
    );
    gl.uniform3f(
      u['uBwMixer'],
      params.bwMixer.red / bwSum,
      params.bwMixer.green / bwSum,
      params.bwMixer.blue / bwSum
    );

    let hasHsl = false;
    for (let i = 0; i < 8; i++) {
      const ch = params.hsl[HSL_ORDER[i]];
      this.hslFlat[i * 3] = ch.h;
      this.hslFlat[i * 3 + 1] = ch.s;
      this.hslFlat[i * 3 + 2] = ch.l;
      if (Math.abs(ch.h) > 0.1 || Math.abs(ch.s) > 0.1 || Math.abs(ch.l) > 0.1) {
        hasHsl = true;
      }
    }
    gl.uniform1f(u['uHasHsl'], hasHsl ? 1 : 0);
    gl.uniform3fv(u['uHsl[0]'], this.hslFlat);

    const hasSplitHigh = params.splitToning.highlightSat > 0.2;
    const hasSplitShad = params.splitToning.shadowSat > 0.2;
    const [stHR, stHG, stHB] = hasSplitHigh
      ? hslToRgbJS(params.splitToning.highlightHue, 1, 0.5)
      : [0.5, 0.5, 0.5];
    const [stSR, stSG, stSB] = hasSplitShad
      ? hslToRgbJS(params.splitToning.shadowHue, 1, 0.5)
      : [0.5, 0.5, 0.5];
    gl.uniform3f(u['uSplitHighColor'], stHR, stHG, stHB);
    gl.uniform3f(u['uSplitShadColor'], stSR, stSG, stSB);
    gl.uniform1f(
      u['uSplitHighAmt'],
      hasSplitHigh ? (params.splitToning.highlightSat / 100) * 0.42 : 0
    );
    gl.uniform1f(
      u['uSplitShadAmt'],
      hasSplitShad ? (params.splitToning.shadowSat / 100) * 0.42 : 0
    );
    gl.uniform1f(u['uSplitBalance'], (params.splitToning.balance / 100) * 0.25);

    gl.uniform1f(u['uVigAmt'], params.vignette.amount / 100);
    gl.uniform1f(u['uVigMid'], 0.25 + (params.vignette.midpoint / 100) * 0.55);
    gl.uniform1f(
      u['uVigFeather'],
      Math.max(0.12, (params.vignette.feather / 100) * 0.85)
    );

    gl.uniform1f(u['uGrainAmt'], (params.grain.amount / 100) * 0.14);
    gl.uniform1f(
      u['uGrainScale'],
      Math.max(1, 0.75 + (params.grain.size / 100) * 2.4)
    );
    gl.uniform1f(u['uGrainRough'], 0.4 + (params.grain.roughness / 100) * 0.6);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public dispose(): void {
    const gl = this.gl;
    gl.deleteTexture(this.imageTex);
    gl.deleteTexture(this.curveTex);
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteProgram(this.program);
  }
}
