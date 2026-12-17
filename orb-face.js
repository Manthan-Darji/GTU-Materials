/* AI Orb Face for manthan-darji.github.io
   Vanilla JS port of Smooth UI's AI Orb Face + Orb (Eduardo Calvo, MIT,
   https://github.com/educlopez/smoothui). Shader kept verbatim; React/motion
   replaced with plain JS. Themed to this site: neon green + purple on black.
   Extra emotions added on top of the original nine. */
(function () {
  "use strict";
  if (window.__orbFaceLoaded) return;
  window.__orbFaceLoaded = true;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- theme ---------- */
  var COLORS = ["hsl(142 100% 55%)", "hsl(268 100% 68%)", "#f6f2ff"];
  var FEATURE = "#06120b"; /* eyes: near-black green, reads on the bright orb */

  /* ---------- expressions: two capsule eyes ----------
     h = height multiplier (0 shut), w = width multiplier,
     rotate = degrees, positive tilts inner corner down (scowl),
     dy = vertical offset, negative sits higher. */
  function EYE(h, w, rotate, dy) {
    return { h: h, w: w == null ? 1 : w, rotate: rotate || 0, dy: dy || 0 };
  }
  function sym(h, w, rotate, dy) {
    return { left: EYE(h, w, rotate, dy), right: EYE(h, w, -rotate, dy) };
  }
  var EXPRESSIONS = {
    /* original nine */
    alert: sym(1.2, 1.05, 0, -1),
    content: sym(0.16, 1.25, 0, 2),
    cross: sym(0.85, 1, -18, 0),
    deadpan: sym(0.14, 1.35, 0, 0),
    doubtful: { left: EYE(1, 1), right: EYE(0.45, 1.1, -14) },
    focused: sym(0.55, 1.05, 0, 0),
    neutral: sym(1),
    surprised: sym(0.5, 0.55, 0, -3),
    wink: { left: EYE(1, 1), right: EYE(0.12, 1.2, 0, 2) },
    /* added for Manthan */
    happy: sym(0.28, 1.2, -10, 1),
    excited: sym(1.3, 1.12, 0, -2),
    love: sym(1.08, 1.32, 0, -1),
    sad: sym(0.68, 1, 18, 2.5),
    angry: sym(0.8, 1, -26, -0.5),
    sleepy: sym(0.18, 1.22, 0, 3),
    confused: { left: EYE(1.12, 1.02, 0, -2), right: EYE(0.5, 1.1, -12, 1) },
    smirk: { left: EYE(0.92, 1), right: EYE(0.32, 1.18, -8, 1.2) },
    bored: sym(0.42, 1.28, 0, 1),
    curious: { left: EYE(1.18, 1.06, 0, -2.2), right: EYE(0.88, 1) },
    proud: sym(0.38, 1.25, 0, -2),
    shy: sym(0.78, 0.9, 8, 2.2)
  };
  var IDLE_EMOTIONS = [
    "content", "happy", "curious", "wink", "smirk", "proud", "excited",
    "love", "bored", "confused", "doubtful", "deadpan", "alert",
    "surprised", "shy", "focused"
  ];
  var CLICK_EMOTIONS = ["happy", "excited", "love", "wink", "proud", "content"];

  /* ---------- DOM ---------- */
  var style = document.createElement("style");
  style.textContent = [
    ".orb-face{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));",
    "width:clamp(68px,16vw,96px);aspect-ratio:1;z-index:9999;border:0;padding:0;margin:0;background:none;",
    "cursor:pointer;-webkit-tap-highlight-color:transparent;opacity:0;transform:translateY(24px) scale(.6);",
    "transition:opacity .6s ease,transform .7s cubic-bezier(.23,1.4,.32,1)}",
    ".orb-face.orb-in{opacity:1;transform:none}",
    ".orb-face:hover{transform:scale(1.07)}",
    ".orb-face:focus-visible{outline:2px solid hsl(142 100% 55%);outline-offset:4px;border-radius:50%}",
    ".orb-breathe{position:absolute;inset:0;animation:orb-breathe 4.5s ease-in-out infinite}",
    "@keyframes orb-breathe{0%,100%{transform:scale(1) translateY(0)}50%{transform:scale(1.03) translateY(-2px)}}",
    ".orb-hop{position:absolute;inset:0}",
    ".orb-hop.hopping{animation:orb-hop .85s cubic-bezier(.23,1,.32,1)}",
    "@keyframes orb-hop{0%{transform:scale(1,1) translateY(0)}12%{transform:scale(1.08,.9) translateY(3px)}",
    "40%{transform:scale(.94,1.08) translateY(-9px)}62%{transform:scale(1.04,.95) translateY(0)}",
    "82%{transform:scale(.99,1.02) translateY(-3px)}100%{transform:scale(1,1) translateY(0)}}",
    ".orb-hop.wobbling{animation:orb-wobble 1.05s cubic-bezier(.45,0,.55,1)}",
    "@keyframes orb-wobble{0%,100%{transform:rotate(0) translateX(0)}15%{transform:rotate(-11deg) translateX(-5px)}",
    "35%{transform:rotate(9deg) translateX(4px)}55%{transform:rotate(-7deg) translateX(-3px)}",
    "75%{transform:rotate(5deg) translateX(2px)}90%{transform:rotate(-3deg) translateX(-1px)}}",
    ".orb-canvas{position:absolute;inset:-6%;width:112%;height:112%;display:block;",
    "filter:drop-shadow(0 6px 18px rgba(26,255,140,.35)) drop-shadow(0 0 26px rgba(166,77,255,.30))}",
    ".orb-fallback{position:absolute;inset:2%;border-radius:50%;display:none;",
    "background:radial-gradient(circle at 32% 28%,#f6f2ff,hsl(268 100% 68%) 45%,hsl(142 100% 55%) 85%);",
    "filter:drop-shadow(0 6px 18px rgba(26,255,140,.35)) drop-shadow(0 0 26px rgba(166,77,255,.30))}",
    ".orb-eyes{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}",
    ".orb-bubble{position:absolute;bottom:calc(100% + 14px);right:2px;width:max-content;max-width:230px;",
    "background:#121212;color:#f2f2f2;border:1.5px solid hsl(142 100% 55%);border-radius:14px 14px 4px 14px;",
    "padding:10px 14px;font-size:14px;line-height:1.35;font-weight:600;text-align:left;pointer-events:none;",
    "opacity:0;transform:translateY(8px) scale(.8);transform-origin:85% 100%;",
    "transition:opacity .25s ease,transform .35s cubic-bezier(.23,1.6,.32,1);",
    "box-shadow:0 8px 24px rgba(0,0,0,.55),0 0 18px rgba(26,255,140,.18)}",
    ".orb-bubble.show{opacity:1;transform:none}",
    ".orb-bubble::after{content:'';position:absolute;bottom:-7px;right:26px;width:12px;height:12px;",
    "background:#121212;border-right:1.5px solid hsl(142 100% 55%);border-bottom:1.5px solid hsl(142 100% 55%);",
    "transform:rotate(45deg);border-bottom-right-radius:3px}",
    ".orb-face{touch-action:none}",
    ".orb-face.dragging{transition:none;cursor:grabbing}",
    ".orb-lean{position:absolute;inset:0;transition:transform .35s ease-out}",
    ".orb-hop.spinning{animation:orb-spin .75s cubic-bezier(.23,1,.32,1)}",
    "@keyframes orb-spin{0%{transform:rotate(0) scale(1)}40%{transform:rotate(200deg) scale(1.12)}100%{transform:rotate(360deg) scale(1)}}",
    ".orb-hop.boinging{animation:orb-boing .9s cubic-bezier(.23,1,.32,1)}",
    "@keyframes orb-boing{0%{transform:scale(1.15,.82) translateY(5px)}35%{transform:scale(.9,1.14) translateY(-42px)}",
    "60%{transform:scale(1.08,.9) translateY(0)}80%{transform:scale(.97,1.05) translateY(-10px)}100%{transform:scale(1,1) translateY(0)}}",
    ".orb-hop.charging{animation:orb-charge .28s ease-in-out infinite alternate}",
    "@keyframes orb-charge{from{transform:scale(1.1) rotate(-2deg)}to{transform:scale(1.16) rotate(2deg)}}",
    ".orb-blush{position:absolute;top:55%;width:19%;height:12%;border-radius:50%;pointer-events:none;opacity:0;",
    "background:radial-gradient(ellipse at center,rgba(255,110,160,.85),rgba(255,110,160,0) 70%);transition:opacity .45s ease}",
    ".orb-blush-l{left:10%}.orb-blush-r{right:10%}",
    ".orb-face.blushing .orb-blush{opacity:.8}",
    ".orb-spark{position:absolute;left:50%;top:50%;width:8px;height:8px;border-radius:50%;pointer-events:none;",
    "animation:orb-spark .85s cubic-bezier(.17,.84,.44,1) forwards}",
    "@keyframes orb-spark{0%{transform:translate(-50%,-50%) scale(1.15);opacity:1}",
    "65%{opacity:1}",
    "100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.2);opacity:0}}",
    "@media (prefers-reduced-motion:reduce){.orb-breathe{animation:none}.orb-face{transition:none}.orb-bubble{transition:none}",
    ".orb-hop.spinning,.orb-hop.boinging,.orb-hop.charging{animation:none}.orb-spark{display:none}.orb-lean{transition:none}}"
  ].join("");
  document.head.appendChild(style);

  var btn = document.createElement("button");
  btn.className = "orb-face";
  btn.type = "button";
  btn.setAttribute("aria-label", "Orb companion. Click to boop.");
  btn.innerHTML =
    '<span class="orb-lean"><span class="orb-breathe"><span class="orb-hop">' +
    '<canvas class="orb-canvas" aria-hidden="true"></canvas>' +
    '<span class="orb-fallback" aria-hidden="true"></span>' +
    '<svg class="orb-eyes" viewBox="0 0 100 100" aria-hidden="true">' +
    '<rect class="orb-eye-l" fill="' + FEATURE + '"></rect>' +
    '<rect class="orb-eye-r" fill="' + FEATURE + '"></rect>' +
    '<path class="orb-dizzy-l" fill="none" stroke="' + FEATURE + '" stroke-width="3" stroke-linecap="round" style="display:none"></path>' +
    '<path class="orb-dizzy-r" fill="none" stroke="' + FEATURE + '" stroke-width="3" stroke-linecap="round" style="display:none"></path>' +
    "</svg>" +
    '<span class="orb-blush orb-blush-l" aria-hidden="true"></span>' +
    '<span class="orb-blush orb-blush-r" aria-hidden="true"></span>' +
    "</span></span></span>" +
    '<span class="orb-bubble" aria-hidden="true"></span>';
  document.body.appendChild(btn);

  var hopEl = btn.querySelector(".orb-hop");
  var leanEl = btn.querySelector(".orb-lean");
  var canvas = btn.querySelector(".orb-canvas");
  var fallback = btn.querySelector(".orb-fallback");
  var eyeL = btn.querySelector(".orb-eye-l");
  var eyeR = btn.querySelector(".orb-eye-r");
  var dizzyL = btn.querySelector(".orb-dizzy-l");
  var bubble = btn.querySelector(".orb-bubble");
  var dizzyR = btn.querySelector(".orb-dizzy-r");

  var SPIRAL = "M0 0C-0.6 -4 5 -5 6 -0.6C7 4.5 1 8 -4 6C-9 4.5 -9.5 -2 -6 -6";
  dizzyL.setAttribute("d", SPIRAL);
  dizzyR.setAttribute("d", SPIRAL);

  /* ---------- WebGL orb (shader verbatim from Smooth UI Orb, MIT) ---------- */
  var VERTEX = "#version 300 es\nvoid main() {\n  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}";

  var FRAGMENT = [
    "#version 300 es",
    "precision highp float;",
    "precision highp int;",
    "uniform vec2  uRes;",
    "uniform float uPhase;",
    "uniform vec3  uLab[4];",
    "uniform float uCount;",
    "uniform float uScaleN;",
    "uniform float uFlow;",
    "uniform float uTurb;",
    "uniform float uShift;",
    "uniform float uBalance;",
    "uniform float uChroma;",
    "uniform float uContrast;",
    "uniform float uRim;",
    "uniform float uSpec;",
    "uniform float uInner;",
    "uniform float uShading;",
    "uniform float uRefract;",
    "uniform float uIrid;",
    "uniform float uAberr;",
    "uniform float uGrain;",
    "uniform float uSoft;",
    "uniform float uWobble;",
    "uniform float uGlow;",
    "uniform vec3  uLight;",
    "out vec4 fragColor;",
    "const float TAU = 6.28318530718;",
    "const float RAD = 0.86;",
    "const float RMAX = 1.0 / RAD;",
    "uint hashU(uint x) {",
    "  x ^= x >> 16; x *= 0x85EBCA6Bu;",
    "  x ^= x >> 13; x *= 0xC2B2AE35u;",
    "  x ^= x >> 16;",
    "  return x;",
    "}",
    "uint hashU2(uvec2 p) { return hashU(p.x * 0x9E3779B9u ^ hashU(p.y)); }",
    "uint hashU3(uvec3 p) { return hashU(p.x * 0x9E3779B9u ^ hashU(p.y) ^ hashU(p.z) * 0x27D4EB2Fu); }",
    "float rand2(ivec2 p) { return float(hashU2(uvec2(p + 4096)) >> 8) / 16777216.0; }",
    "float rand3(ivec3 p) { return float(hashU3(uvec3(p + 4096)) >> 8) / 16777216.0; }",
    "float vnoise(vec2 p) {",
    "  ivec2 i = ivec2(floor(p));",
    "  vec2 f = fract(p);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(rand2(i),               rand2(i + ivec2(1, 0)), u.x),",
    "             mix(rand2(i + ivec2(0, 1)), rand2(i + ivec2(1, 1)), u.x), u.y);",
    "}",
    "float fbm(vec2 p) {",
    "  float s = 0.0, a = 0.5;",
    "  for (int k = 0; k < 3; k++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }",
    "  return s / 0.875;",
    "}",
    "vec2 flowField(vec2 p) {",
    "  float ang = TAU * vnoise(p + 11.3) + uPhase;",
    "  float mag = 0.35 + 0.65 * vnoise(p + 27.9);",
    "  return vec2(cos(ang), sin(ang)) * mag;",
    "}",
    "vec3 iridesce(vec3 lab, float f) {",
    "  float a = uIrid * f * -2.2;",
    "  float c = cos(a), s = sin(a);",
    "  return vec3(lab.x, c * lab.y - s * lab.z, s * lab.y + c * lab.z);",
    "}",
    "vec3 labRamp(float x) {",
    "  float xx = clamp(x, 0.0, 1.0) * (uCount - 1.0);",
    "  vec3 c = mix(uLab[0], uLab[1], clamp(xx, 0.0, 1.0));",
    "  c = mix(c, uLab[2], clamp(xx - 1.0, 0.0, 1.0));",
    "  c = mix(c, uLab[3], clamp(xx - 2.0, 0.0, 1.0));",
    "  return c;",
    "}",
    "vec3 paletteLab(float t) {",
    "  float x = pow(clamp(0.5 + 0.5 * cos(TAU * t), 0.0, 1.0), uBalance);",
    "  vec3 lab = labRamp(x);",
    "  float ang = TAU * (t * 2.0 + 0.123);",
    "  lab.yz += 0.17 * uChroma * length(lab.yz) * vec2(sin(ang), cos(ang * 1.37 + 1.1));",
    "  float ch = length(lab.yz);",
    "  if (ch > 0.33) { lab.yz *= 0.33 / ch; }",
    "  lab.x = clamp(0.5 + (lab.x - 0.5) * uContrast, 0.0, 1.0);",
    "  return lab;",
    "}",
    "vec3 oklabToLinear(vec3 c) {",
    "  float l_ = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;",
    "  float m_ = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;",
    "  float s_ = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;",
    "  vec3 lms = vec3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);",
    "  return mat3( 4.0767416621, -1.2684380046, -0.0041960863,",
    "              -3.3077115913,  2.6097574011, -0.7034186147,",
    "               0.2309699292, -0.3413193965,  1.7076147010) * lms;",
    "}",
    "vec3 linearToSrgb(vec3 c) {",
    "  c = clamp(c, 0.0, 1.0);",
    "  vec3 lo = c * 12.92;",
    "  vec3 hi = 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055;",
    "  return mix(lo, hi, step(0.0031308, c));",
    "}",
    "void main() {",
    "  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);",
    "  uv /= RAD;",
    "  if (uWobble > 0.0) {",
    "    float r0 = length(uv);",
    "    float th = atan(uv.y, uv.x + 1e-6);",
    "    float wob = 0.60 * sin(3.0 * th + uPhase)",
    "              + 0.40 * sin(5.0 * th - 2.0 * uPhase)",
    "              + 0.25 * sin(7.0 * th + 3.0 * uPhase);",
    "    uv *= 1.0 - uWobble * 0.055 * wob * smoothstep(0.0, 0.5, r0);",
    "  }",
    "  float r = length(uv);",
    "  vec2 pd = uv / max(r, 1.0);",
    "  float z = sqrt(max(1.0 - dot(pd, pd), 0.0));",
    "  vec3 n = vec3(pd, z);",
    "  vec2 p0 = (pd - n.xy * uRefract) * uScaleN;",
    "  vec2 p1 = p0 + uFlow * flowField(p0);",
    "  vec2 p2 = p1 + uTurb * flowField(p1 * 1.7 + 5.2);",
    "  float t = mix(0.5, fbm(p2 + 3.7), 1.35) + uShift;",
    "  float fres3 = pow(1.0 - n.z, 3.0);",
    "  vec3 lab = iridesce(paletteLab(t), fres3);",
    "  vec3 base;",
    "  if (uAberr > 0.001) {",
    "    float d = uAberr * 0.05 * r * r;",
    "    base = vec3(oklabToLinear(iridesce(paletteLab(t - d), fres3)).r,",
    "                oklabToLinear(lab).g,",
    "                oklabToLinear(iridesce(paletteLab(t + d), fres3)).b);",
    "  } else {",
    "    base = oklabToLinear(lab);",
    "  }",
    "  base = max(base, 0.0);",
    "  vec3 L = normalize(uLight);",
    "  vec3 col = mix(base, vec3(clamp(dot(n, L), 0.0, 1.0)), uShading);",
    "  vec2 op = pd + L.xy * 0.45;",
    "  col += uInner * exp(-dot(op, op) * 2.2) * base;",
    "  col += pow(1.0 - n.z, 8.0) * uRim",
    "       + pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 24.3) * uSpec;",
    "  vec3 lit = linearToSrgb(col);",
    "  vec3 flat_ = linearToSrgb(base);",
    "  float w = max(uSoft, 1.5 * fwidth(r));",
    "  float body = 1.0 - smoothstep(1.0 - w, 1.0, r);",
    "  float glowF = uGlow * exp(-max(r - 1.0, 0.0) * 20.0);",
    "  glowF *= 1.0 - smoothstep(0.45, 1.0, (r - 1.0) / (RMAX - 1.0));",
    "  float alpha = clamp(body + glowF * (1.0 - body), 0.0, 1.0);",
    "  vec3 outCol = mix(flat_, lit, body);",
    "  int frame = int(uPhase / TAU * 24.0);",
    "  outCol += (rand3(ivec3(ivec2(gl_FragCoord.xy), frame)) - 0.5)",
    "          * (uGrain * 0.1 + 1.0 / 255.0);",
    "  outCol = clamp(outCol, 0.0, 1.0);",
    "  fragColor = vec4(outCol * alpha, alpha);",
    "}"
  ].join("\n");

  function cssToOklab(input) {
    var probe = document.createElement("span");
    probe.style.color = input;
    document.body.appendChild(probe);
    var resolved = getComputedStyle(probe).color;
    probe.remove();
    var surface = document.createElement("canvas");
    surface.width = 1; surface.height = 1;
    var ctx = surface.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [1, 0, 0];
    ctx.fillStyle = resolved;
    ctx.fillRect(0, 0, 1, 1);
    var px = ctx.getImageData(0, 0, 1, 1).data;
    var lin = [px[0], px[1], px[2]].map(function (ch) {
      var u = ch / 255;
      return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
    });
    var l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
    var m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
    var s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  }

  var gl = null, uniforms = null, glOK = false;
  function initGL() {
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true, antialias: false, depth: false,
        powerPreference: "low-power", premultipliedAlpha: true, stencil: false
      });
    } catch (e) { gl = null; }
    if (!gl) return false;
    function compile(type, src) {
      var sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
      return sh;
    }
    var vs = compile(gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    var prog = gl.createProgram();
    if (!vs || !fs || !prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    var at = function (n) { return gl.getUniformLocation(prog, n); };
    uniforms = {
      res: at("uRes"), phase: at("uPhase"), lab: at("uLab"), count: at("uCount"),
      scaleN: at("uScaleN"), flow: at("uFlow"), turb: at("uTurb"), shift: at("uShift"),
      balance: at("uBalance"), chroma: at("uChroma"), contrast: at("uContrast"),
      rim: at("uRim"), spec: at("uSpec"), inner: at("uInner"), shading: at("uShading"),
      refract: at("uRefract"), irid: at("uIrid"), aberr: at("uAberr"),
      grain: at("uGrain"), soft: at("uSoft"), wobble: at("uWobble"),
      glow: at("uGlow"), light: at("uLight")
    };
    var stops = COLORS.slice(0, 4);
    var lab = new Float32Array(12);
    for (var i = 0; i < 4; i++) {
      var c = cssToOklab(stops[Math.min(i, stops.length - 1)]);
      lab[i * 3] = c[0]; lab[i * 3 + 1] = c[1]; lab[i * 3 + 2] = c[2];
    }
    gl.uniform3fv(uniforms.lab, lab);
    gl.uniform1f(uniforms.count, stops.length);
    gl.uniform1f(uniforms.scaleN, 1.45 / 3);
    gl.uniform1f(uniforms.shift, 0.23);
    gl.uniform1f(uniforms.balance, 1);
    gl.uniform1f(uniforms.chroma, 1);
    gl.uniform1f(uniforms.contrast, 1);
    gl.uniform1f(uniforms.rim, 1.3);
    gl.uniform1f(uniforms.spec, 0.2);
    gl.uniform1f(uniforms.inner, 0.38);
    gl.uniform1f(uniforms.shading, 0.05);
    gl.uniform1f(uniforms.refract, 0.25);
    gl.uniform1f(uniforms.irid, 0.3);
    gl.uniform1f(uniforms.aberr, 0.8);
    gl.uniform1f(uniforms.grain, 0.6);
    gl.uniform1f(uniforms.soft, 0.005);
    gl.uniform1f(uniforms.wobble, 0.05);
    gl.uniform1f(uniforms.glow, 0);
    gl.uniform3f(uniforms.light, -0.6, -1, 0.65);
    return true;
  }
  glOK = initGL();
  if (!glOK) { canvas.style.display = "none"; fallback.style.display = "block"; }

  function resizeCanvas() {
    if (!glOK) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uniforms.res, w, h);
    }
  }
  if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe(canvas);
  window.addEventListener("resize", resizeCanvas);

  /* ---------- face state ---------- */
  var CENTER = 50, EYE_OFFSET = 16, EYE_Y = 44, EYE_W = 11, EYE_H = 26, EYE_R = 5.5;
  var GAZE_RANGE = 5.5, GAZE_FALLOFF = 220;

  var current = JSON.parse(JSON.stringify(EXPRESSIONS.neutral));
  var target = EXPRESSIONS.neutral;
  var currentName = "neutral";
  var gaze = { x: 0, y: 0 }, gazeTarget = { x: 0, y: 0 };
  var blinkFactor = 1, dizzy = false, dizzyAngle = 0;
  var energy = 0.25, energyTarget = 0.25;
  var holdUntil = 0, lastPointer = Date.now(), hovering = false;

  function setExpression(name, holdMs) {
    if (name === "dizzy") {
      dizzy = true;
      eyeL.style.display = "none"; eyeR.style.display = "none";
      dizzyL.style.display = ""; dizzyR.style.display = "";
    } else if (EXPRESSIONS[name]) {
      dizzy = false;
      eyeL.style.display = ""; eyeR.style.display = "";
      dizzyL.style.display = "none"; dizzyR.style.display = "none";
      target = EXPRESSIONS[name];
      currentName = name;
    }
    if (holdMs) holdUntil = Date.now() + holdMs;
  }

  function drawEye(el, side, shape) {
    var h = Math.max(shape.h * blinkFactor, 0.02);
    var width = EYE_W * shape.w;
    var height = Math.max(EYE_H * h, 0.5);
    var x = CENTER + side * EYE_OFFSET - width / 2;
    var y = EYE_Y + (EYE_H - height) / 2 + shape.dy;
    var cx = x + width / 2, cy = y + height / 2;
    el.setAttribute("x", x.toFixed(2));
    el.setAttribute("y", y.toFixed(2));
    el.setAttribute("width", width.toFixed(2));
    el.setAttribute("height", height.toFixed(2));
    el.setAttribute("rx", Math.min(EYE_R * shape.w, height / 2).toFixed(2));
    el.setAttribute("transform",
      "translate(" + gaze.x.toFixed(2) + " " + gaze.y.toFixed(2) + ") " +
      "rotate(" + shape.rotate.toFixed(2) + " " + cx.toFixed(2) + " " + cy.toFixed(2) + ")");
  }
  function drawDizzy(el, side) {
    var cx = CENTER + side * EYE_OFFSET, cy = EYE_Y + EYE_H / 2;
    el.setAttribute("transform",
      "translate(" + cx + " " + cy + ") rotate(" + (dizzyAngle * side).toFixed(1) + ") scale(1.5)");
  }

  /* ---------- blink ---------- */
  var blinkStart = 0, blinkDouble = false, nextBlink = Date.now() + 1800;
  function updateBlink(now) {
    if (reduceMotion || dizzy) { blinkFactor = 1; return; }
    if (!blinkStart && now >= nextBlink) {
      blinkStart = now;
      blinkDouble = Math.random() < 0.25;
    }
    if (blinkStart) {
      var t = (now - blinkStart) / 1000;
      var cycle = blinkDouble ? 0.46 : 0.23;
      if (t >= cycle) {
        blinkStart = 0; blinkFactor = 1;
        var sleepy = currentName === "sleepy";
        nextBlink = now + (sleepy ? 5200 : 3200) + Math.random() * 2600;
      } else {
        var p = (t % 0.23) / 0.23;
        blinkFactor = p < 0.3 ? 1 - (p / 0.3) * 0.92 : 0.08 + ((p - 0.3) / 0.7) * 0.92;
      }
    }
  }

  /* ---------- main loop ---------- */
  var phase = 0, lastT = 0, pending = 0, raf = 0, running = false;
  var FRAME_MS = 1000 / 60;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = lastT ? Math.min(now - lastT, 100) : FRAME_MS;
    lastT = now;
    pending += dt;
    if (pending < FRAME_MS - dt * 0.5) return;
    var stepMs = pending;
    pending = 0;
    phase = (phase + stepMs / 1000 / 7) % 1;

    /* ease eyes + gaze toward targets */
    var k = reduceMotion ? 1 : 0.16;
    ["left", "right"].forEach(function (side) {
      ["h", "w", "rotate", "dy"].forEach(function (key) {
        current[side][key] += (target[side][key] - current[side][key]) * k;
      });
    });
    gaze.x += (gazeTarget.x - gaze.x) * 0.12;
    gaze.y += (gazeTarget.y - gaze.y) * 0.12;
    energy += (energyTarget - energy) * 0.06;
    if (dizzy) dizzyAngle = (dizzyAngle + stepMs * 0.15) % 360;
    updateBlink(now);

    drawEye(eyeL, -1, current.left);
    drawEye(eyeR, 1, current.right);
    if (dizzy) { drawDizzy(dizzyL, -1); drawDizzy(dizzyR, 1); }

    if (glOK) {
      resizeCanvas();
      gl.uniform1f(uniforms.phase, phase * Math.PI * 2);
      gl.uniform1f(uniforms.flow, 0.55 + energy * 0.45);
      gl.uniform1f(uniforms.turb, 0.35 + energy * 0.4);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  function startLoop() {
    if (running) return;
    running = true; lastT = 0; pending = 0;
    raf = requestAnimationFrame(tick);
  }
  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopLoop();
    else { startLoop(); if (!reduceMotion) setExpression("surprised", 900); }
  });

  /* ---------- behaviour ---------- */
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  var lastIdleBubble = 0;

  /* idle emotion cycle */
  function idleCycle() {
    if (!reduceMotion && !hovering && Date.now() > holdUntil) {
      var idleFor = Date.now() - lastPointer;
      if (idleFor > 75000 && Date.now() - lastIdleBubble > 75000) {
        lastIdleBubble = Date.now();
        showBubble();
      }
      if (idleFor > 45000) {
        setExpression("sleepy");
        gazeTarget = { x: 0, y: 3 };
      } else if (Math.random() < 0.75) {
        setExpression(pick(IDLE_EMOTIONS), 1700 + Math.random() * 1100);
        energyTarget = 0.45;
        setTimeout(function () {
          if (!hovering && Date.now() > holdUntil) setExpression("neutral");
          energyTarget = 0.25;
        }, 1900 + Math.random() * 1100);
      }
    }
    setTimeout(idleCycle, 5200 + Math.random() * 3800);
  }

  /* thinking saccades while doubtful/confused/focused */
  var SACCADE = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: -0.6, y: -0.4 }, { x: 0.8, y: -0.9 }];
  var saccadeIdx = 0;
  function saccadeLoop() {
    if (!reduceMotion && ["doubtful", "confused", "focused"].indexOf(currentName) >= 0 && !hovering) {
      var t = SACCADE[saccadeIdx++ % SACCADE.length];
      gazeTarget = { x: t.x * GAZE_RANGE, y: t.y * GAZE_RANGE };
    }
    setTimeout(saccadeLoop, 700 + Math.random() * 700);
  }

  /* gaze follows pointer */
  var circleAcc = 0, circleLastAng = null, circleLastT = 0, circleCooldown = 0;
  window.addEventListener("pointermove", function (e) {
    var wasSleepy = currentName === "sleepy";
    lastPointer = Date.now();
    if (reduceMotion) return;
    if (wasSleepy) setExpression("surprised", 800);
    var rect = btn.getBoundingClientRect();
    var dx = e.clientX - (rect.left + rect.width / 2);
    var dy = e.clientY - (rect.top + rect.height / 2);
    var dist = Math.sqrt(dx * dx + dy * dy);
    var ang = Math.atan2(dy, dx);
    /* body leans toward the cursor */
    if (!dragging) {
      var lean = Math.max(-7, Math.min(7, dx / 55));
      leanEl.style.transform = "rotate(" + lean.toFixed(2) + "deg)";
    }
    /* circling the cursor around the orb makes it dizzy-confused */
    var nowMs = Date.now();
    if (dist < 300 && dist > 40) {
      if (circleLastAng !== null && nowMs - circleLastT < 1600) {
        var da = ang - circleLastAng;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        circleAcc += Math.abs(da);
        if (circleAcc > Math.PI * 3 && nowMs > circleCooldown) {
          circleAcc = 0;
          circleCooldown = nowMs + 6000;
          setExpression("confused", 1600);
          hopEl.classList.remove("wobbling");
          void hopEl.offsetWidth;
          hopEl.classList.add("wobbling");
          setTimeout(function () { hopEl.classList.remove("wobbling"); }, 1100);
        }
      } else {
        circleAcc = 0;
      }
      circleLastAng = ang;
      circleLastT = nowMs;
    } else {
      circleLastAng = null;
      circleAcc = 0;
    }
    if (["doubtful", "confused", "focused"].indexOf(currentName) >= 0 && !hovering) return;
    var reach = Math.min(1, dist / GAZE_FALLOFF) * GAZE_RANGE;
    gazeTarget = { x: Math.cos(ang) * reach, y: Math.sin(ang) * reach };
  }, { passive: true });

  /* scroll: focused glance */
  var scrollTimer = 0, lastScrollY = window.scrollY, scrollBurst = 0, scrollBurstT = 0, scrollCooldown = 0;
  window.addEventListener("scroll", function () {
    lastPointer = Date.now();
    if (reduceMotion || hovering) return;
    var nowMs = Date.now();
    var dy = Math.abs(window.scrollY - lastScrollY);
    lastScrollY = window.scrollY;
    if (nowMs - scrollBurstT > 350) { scrollBurst = 0; scrollBurstT = nowMs; }
    scrollBurst += dy;
    if (scrollBurst > 900 && nowMs > scrollCooldown) {
      scrollCooldown = nowMs + 4500;
      scrollBurst = 0;
      setExpression("confused", 1300);
      hopEl.classList.remove("wobbling");
      void hopEl.offsetWidth;
      hopEl.classList.add("wobbling");
      setTimeout(function () { hopEl.classList.remove("wobbling"); }, 1100);
      return;
    }
    if (Date.now() < holdUntil) return;
    setExpression("focused", 1100);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      if (!hovering && Date.now() > holdUntil) setExpression("neutral");
    }, 1200);
  }, { passive: true });

  /* hover / click */
  var shyTimer = 0;
  btn.addEventListener("pointerenter", function () {
    hovering = true;
    lastPointer = Date.now();
    setExpression("alert", 600);
    energyTarget = 0.7;
    setTimeout(function () { if (hovering) setExpression("excited"); }, 450);
    clearTimeout(shyTimer);
    shyTimer = setTimeout(function () {
      if (hovering && !dragging) {
        setExpression("shy", 2600);
        btn.classList.add("blushing");
        setTimeout(function () { btn.classList.remove("blushing"); }, 2600);
      }
    }, 2100);
  });
  btn.addEventListener("pointerleave", function () {
    hovering = false;
    clearTimeout(shyTimer);
    btn.classList.remove("blushing");
    energyTarget = 0.25;
    setExpression("content", 900);
    setTimeout(function () { if (!hovering) setExpression("neutral"); }, 950);
  });

  var MESSAGES = [
    "Kyu nahi ho rahi padhai?",
    "Padhai likhai me dhyaan lagao, IAS YAS bano",
    "Kal se pakka padhunga, wo kal kab aayega?",
    "Notes sirf download kiye hain ya khole bhi hain?",
    "Mummy ko bolu kya, padhai nahi ho rahi?",
    "Exam hall me orb bachane nahi aayega",
    "Phone chalane me PhD, padhai me back",
    "Syllabus dekhte hi neend aa jati hai kya?"
  ];
  try {
    var istHour = parseInt(new Intl.DateTimeFormat("en-IN", {
      hour: "numeric", hour12: false, timeZone: "Asia/Kolkata"
    }).format(new Date()), 10);
    if (istHour >= 23 || istHour < 5) {
      MESSAGES.unshift("Itni raat ko bhi padhai nahi ho rahi?");
    }
  } catch (e) { /* timezone lookup is best-effort */ }
  var msgIdx = 0, bubbleTimer = 0, clickStreak = 0, streakTimer = 0;
  function showBubble(text) {
    if (text) {
      bubble.textContent = text;
    } else {
      bubble.textContent = MESSAGES[msgIdx % MESSAGES.length];
      msgIdx++;
    }
    bubble.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.classList.remove("show"); }, 4000);
  }
  function hideBubble() {
    clearTimeout(bubbleTimer);
    bubble.classList.remove("show");
  }

  var SPARK_COLORS = ["hsl(142 100% 55%)", "hsl(268 100% 72%)", "#f6f2ff", "hsl(142 100% 75%)"];
  function sparkleBurst() {
    if (reduceMotion) return;
    for (var i = 0; i < 9; i++) {
      var s = document.createElement("span");
      s.className = "orb-spark";
      var a = (Math.PI * 2 * i) / 9 + Math.random() * 0.5;
      var d = 44 + Math.random() * 34;
      s.style.setProperty("--dx", (Math.cos(a) * d).toFixed(1) + "px");
      s.style.setProperty("--dy", (Math.sin(a) * d).toFixed(1) + "px");
      s.style.background = SPARK_COLORS[i % SPARK_COLORS.length];
      btn.appendChild(s);
      (function (el) {
        setTimeout(function () { el.remove(); }, 900);
      })(s);
    }
  }
  var suppressClick = false, totalClicks = 0;

  var clickTimes = [];
  btn.addEventListener("click", function () {
    lastPointer = Date.now();
    if (suppressClick) { suppressClick = false; return; }
    var now = Date.now();
    totalClicks++;
    sparkleBurst();
    if (totalClicks === 10) showBubble("10 baar boop kar liya, ab padhai?");
    else if (totalClicks === 25) showBubble("25 boop! Orb thak gaya, tum nahi?");
    clickStreak++;
    clearTimeout(streakTimer);
    streakTimer = setTimeout(function () { clickStreak = 0; }, 4000);
    if (clickStreak >= 3) { clickStreak = 0; if (totalClicks !== 10 && totalClicks !== 25) showBubble(); }
    clickTimes = clickTimes.filter(function (t) { return now - t < 2200; });
    clickTimes.push(now);
    energyTarget = 1;
    setTimeout(function () { energyTarget = hovering ? 0.7 : 0.25; }, 900);
    if (clickTimes.length >= 5) {
      /* booped too much: dizzy spiral + wobble */
      clickTimes = [];
      hideBubble();
      setExpression("dizzy", 2600);
      hopEl.classList.remove("hopping");
      hopEl.classList.add("wobbling");
      setTimeout(function () {
        hopEl.classList.remove("wobbling");
        setExpression("deadpan", 1200);
        setTimeout(function () { setExpression("neutral"); }, 1250);
      }, 2650);
      return;
    }
    setExpression(pick(CLICK_EMOTIONS), 1600);
    hopEl.classList.remove("wobbling", "hopping");
    void hopEl.offsetWidth; /* restart animation */
    hopEl.classList.add("hopping");
    setTimeout(function () {
      hopEl.classList.remove("hopping");
      if (!hovering) setExpression("neutral");
    }, 1650);
  });

  /* ---------- extra actions: drag, long-press, double-click spin ---------- */
  var dragging = false, dragMoved = false, dragStartX = 0, dragStartY = 0;
  var pressTimer = 0, charging = false;
  btn.addEventListener("pointerdown", function (e) {
    lastPointer = Date.now();
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    try { btn.setPointerCapture(e.pointerId); } catch (err) { /* capture is best-effort */ }
    clearTimeout(pressTimer);
    pressTimer = setTimeout(function () {
      if (!dragMoved && !reduceMotion) {
        charging = true;
        hopEl.classList.add("charging");
        setExpression("excited");
        energyTarget = 1;
      }
    }, 620);
  });
  btn.addEventListener("pointermove", function (e) {
    if (!e.buttons) return;
    var dx = e.clientX - dragStartX;
    var dy = e.clientY - dragStartY;
    if (!dragMoved && Math.sqrt(dx * dx + dy * dy) > 9) {
      dragMoved = true;
      dragging = true;
      clearTimeout(pressTimer);
      if (charging) { charging = false; hopEl.classList.remove("charging"); }
      btn.classList.add("dragging");
      btn.classList.remove("blushing");
      setExpression("surprised");
      energyTarget = 0.9;
    }
    if (dragging) {
      btn.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.05)";
    }
  });
  function endPress() {
    clearTimeout(pressTimer);
    if (charging) {
      charging = false;
      suppressClick = true;
      hopEl.classList.remove("charging");
      hopEl.classList.remove("boinging", "hopping");
      void hopEl.offsetWidth;
      hopEl.classList.add("boinging");
      setExpression("excited", 1500);
      sparkleBurst();
      showBubble();
      setTimeout(function () { hopEl.classList.remove("boinging"); }, 950);
      return;
    }
    if (dragging) {
      dragging = false;
      suppressClick = true;
      btn.classList.remove("dragging");
      btn.style.transition = "transform .85s cubic-bezier(.23,1.55,.32,1)";
      btn.style.transform = "";
      setExpression("happy", 1300);
      setTimeout(function () { btn.style.transition = ""; }, 900);
    }
  }
  btn.addEventListener("pointerup", endPress);
  btn.addEventListener("pointercancel", endPress);

  btn.addEventListener("dblclick", function () {
    if (reduceMotion) return;
    clickStreak = 0;
    hopEl.classList.remove("spinning", "hopping", "wobbling");
    void hopEl.offsetWidth;
    hopEl.classList.add("spinning");
    setExpression("love", 1600);
    sparkleBurst();
    setTimeout(function () { hopEl.classList.remove("spinning"); }, 800);
  });

  /* Don't Click hover warning (GTU-Materials pages) */
  var dontClickLink = document.querySelector(".dontclick a");
  var dontClickCooldown = 0;
  if (dontClickLink) {
    dontClickLink.addEventListener("pointerenter", function () {
      var nowMs = Date.now();
      if (nowMs < dontClickCooldown) return;
      dontClickCooldown = nowMs + 25000;
      setExpression("alert", 1500);
      showBubble("Mat karna, bola tha na!");
    });
  }

  /* type "padhai" anywhere: easter egg */
  var typeBuf = "";
  window.addEventListener("keydown", function (e) {
    if (!e.key || e.key.length !== 1) return;
    typeBuf = (typeBuf + e.key.toLowerCase()).slice(-6);
    if (typeBuf === "padhai") {
      typeBuf = "";
      setExpression("love", 2200);
      sparkleBurst();
      showBubble("Padhai! Yahi sunna tha");
    }
  });

  /* window resize startle */
  var resizeStartleT = 0, resizeCooldown = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeStartleT);
    resizeStartleT = setTimeout(function () {
      var nowMs = Date.now();
      if (reduceMotion || nowMs < resizeCooldown) return;
      resizeCooldown = nowMs + 8000;
      setExpression("surprised", 1000);
      hopEl.classList.remove("hopping");
      void hopEl.offsetWidth;
      hopEl.classList.add("hopping");
      setTimeout(function () { hopEl.classList.remove("hopping"); }, 900);
    }, 350);
  });

  /* entrance */
  resizeCanvas();
  startLoop();
  setTimeout(function () {
    btn.classList.add("orb-in");
    if (!reduceMotion) {
      setExpression("happy", 1500);
      energyTarget = 0.8;
      setTimeout(function () { setExpression("neutral"); energyTarget = 0.25; }, 1550);
    }
  }, 500);
  setTimeout(idleCycle, 4200);
  saccadeLoop();

  /* small public API */
  window.OrbFace = {
    setExpression: function (name) { setExpression(name, 2500); },
    expressions: Object.keys(EXPRESSIONS).concat(["dizzy"])
  };
})();
