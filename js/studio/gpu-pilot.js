// ============================================================================
//  gpu-pilot.js — Stage 4 WebGPU evaluation pilot ("GPU field lab")
//
//  A self-contained, offline electrostatic field lab that runs the same
//  visualisation on three backends, best first:
//    1. WebGPU  — WGSL compute shader advects up to 65 536 field particles in a
//                 storage buffer; a render pipeline draws a potential/|E|
//                 background and the particle quads (instanced).
//    2. WebGL2  — the same background in GLSL ES 3.0 with CPU-advected points.
//    3. Canvas2D — static field shading + CPU particles (last resort).
//
//  Nothing here touches the simulation catalogue or physics cores; this page
//  is a measured pilot for the Stage 4 GPU review. window.__gpuPilot exposes
//  adapter info, backend, live stats and a reproducible bench(ms) routine.
// ============================================================================

const PRESETS = {
  dipole: { label: 'Dipole (+ −)', charges: [[0.95, 0, 1.5], [-0.95, 0, -1.5], [0, 0, 0], [0, 0, 0]], halfH: 1.0 },
  quadrupole: { label: 'Quadrupole', charges: [[0.8, 0.62, 1.3], [-0.8, 0.62, -1.3], [-0.8, -0.62, 1.3], [0.8, -0.62, -1.3]], halfH: 1.05 },
  triangle: { label: 'Two +, one −', charges: [[0.0, 0.78, 1.4], [-0.95, -0.62, 1.0], [0.95, -0.62, -2.4], [0, 0, 0]], halfH: 1.05 },
};
const COUNTS = [8192, 32768, 65536];

const UNIFORM_BYTES = 112; // 28 x 32-bit words, see writeUniforms()

const state = {
  backend: 'none', canvas: null, gl: null, ctx2d: null, device: null, adapterInfo: null, context: null,
  pipelineBg: null, pipelineP: null, bind: null, bindCompute: null, bindRender: null, layoutCompute: null, layoutRender: null, ubo: null, pbuf: null, uniformData: null, gpuErrors: 0,
  particles: null, count: 32768, preset: 'dipole', speed: 1.0, paused: false, seed: 0,
  frames: 0, lastMs: 0, lastUi: 0, intervals: [], work: [], stats: { avgMs: 0, p95Ms: 0, workMs: 0, fps: 0 },
  raf: 0, running: false, benchResolve: null, benchEnd: 0, glPrograms: null, webgpuWhy: '',
};

// ---------------------------------------------------------------- DOM
const $ = (id) => document.getElementById(id);
const ui = {
  canvas: $('gpuCanvas'), backend: $('gpuBackend'), adapter: $('gpuAdapter'), status: $('gpuStatus'),
  fps: $('gpuFps'), frameMs: $('gpuFrame'), workMs: $('gpuWork'), nParticles: $('gpuCount'), preset: $('gpuPreset'),
  speed: $('gpuSpeed'), speedOut: $('gpuSpeedOut'), pause: $('gpuPause'), note: $('gpuNote'), nLabel: $('gpuCountLabel'),
};

// ---------------------------------------------------------------- uniforms
function writeUniforms(dtMs) {
  const u = state.uniformData;
  const c = PRESETS[state.preset];
  const halfH = c.halfH;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const aspect = Math.max(0.2, (state.canvas.width || 16) / (state.canvas.height || 9));
  const halfW = halfH * aspect;
  state.seed = (state.seed + Math.min(50, dtMs) * 0.06 * state.speed + 0.37) % 1000;
  u[0] = state.canvas.width; u[1] = state.canvas.height;
  u[2] = halfW; u[3] = halfH;
  u[4] = state.seed; u[5] = state.seed; u[6] = state.speed; u[7] = dpr;
  for (let i = 0; i < 4; i++) {
    u[8 + i * 4] = c.charges[i][0]; u[8 + i * 4 + 1] = c.charges[i][1];
    u[8 + i * 4 + 2] = c.charges[i][2]; u[8 + i * 4 + 3] = 0;
  }
  new Uint32Array(u.buffer)[24] = state.count;
  return { halfW, halfH };
}

// ---------------------------------------------------------------- particle seeding (shared by CPU + GPU)
function seedParticles(arr, count) {
  const c = PRESETS[state.preset];
  const pos = c.charges.filter((q) => q[2] > 0);
  if (!pos.length) return;
  let s = 1234567;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count; i++) {
    const q = pos[Math.floor(rnd() * pos.length) % pos.length];
    const a = rnd() * Math.PI * 2, r = 0.07 + 0.3 * rnd();
    arr[i * 2] = q[0] + Math.cos(a) * r; arr[i * 2 + 1] = q[1] + Math.sin(a) * r;
  }
}

function fieldAt(x, y, out) {
  const c = PRESETS[state.preset].charges;
  let ex = 0, ey = 0;
  for (let i = 0; i < 4; i++) {
    const q = c[i][2];
    if (!q) continue;
    const dx = x - c[i][0], dy = y - c[i][1];
    const r2 = dx * dx + dy * dy + 0.0025;
    const inv = q / (r2 * Math.sqrt(r2));
    ex += dx * inv; ey += dy * inv;
  }
  out[0] = ex; out[1] = ey;
}

function stepParticlesCPU(dtMs) {
  const arr = state.particles, n = state.count, c = PRESETS[state.preset];
  const halfH = c.halfH, aspect = state.canvas.width / state.canvas.height, halfW = halfH * aspect;
  const h = Math.max(0.25, Math.min(2.5, dtMs / 16.7)) * 0.09 * state.speed;
  const e1 = [0, 0], e2 = [0, 0];
  const posCharges = c.charges.filter((q) => q[2] > 0);
  let s = ((state.seed * 9973) | 0) + 17;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) {
    let x = arr[i * 2], y = arr[i * 2 + 1];
    fieldAt(x, y, e1);
    const m1d = Math.hypot(e1[0], e1[1]) || 1;
    const m1 = Math.min(m1d, 6);
    const vx = e1[0] / m1d * m1 * 0.5 * h, vy = e1[1] / m1d * m1 * 0.5 * h;
    fieldAt(x + vx, y + vy, e2);
    const m2d = Math.hypot(e2[0], e2[1]) || 1;
    const m2 = Math.min(m2d, 6);
    x += (e2[0] / m2d * m2 * 0.5 + vx) * h * 2; y += (e2[1] / m2d * m2 * 0.5 + vy) * h * 2;
    let bad = Math.abs(x) > halfW + 0.12 || Math.abs(y) > halfH + 0.12;
    if (!bad) {
      for (let k = 0; k < posCharges.length; k++) {
        if (Math.hypot(x - posCharges[k][0], y - posCharges[k][1]) < 0.055) { bad = true; break; }
      }
    }
    if (bad && posCharges.length) {
      const q = posCharges[Math.floor(rnd() * posCharges.length) % posCharges.length];
      const a = rnd() * Math.PI * 2, r = 0.07 + 0.26 * rnd();
      x = q[0] + Math.cos(a) * r; y = q[1] + Math.sin(a) * r;
    }
    arr[i * 2] = x; arr[i * 2 + 1] = y;
  }
}

// ================================================================ WebGPU
const BT = String.fromCharCode(96);
const WGSL_UNIFORMS = [
  'struct Uniforms {',
  '  res: vec2f,',
  '  half: vec2f,',
  '  time: f32,',
  '  seed: f32,',
  '  speed: f32,',
  '  dpr: f32,',
  '  charges: array<vec4f, 4>,',
  '  count: u32,',
  '  pad0: u32,',
  '  pad1: u32,',
  '  pad2: u32,',
  '};',
  '',
].join('\n');

const WGSL_COMPUTE = WGSL_UNIFORMS + [
  '@group(0) @binding(0) var<uniform> U: Uniforms;',
  '@group(0) @binding(1) var<storage, read_write> parts: array<vec2f>;',
  '',
  'fn field(p: vec2f) -> vec2f {',
  '  var e = vec2f(0.0);',
  '  for (var i = 0u; i < 4u; i = i + 1u) {',
  '    let q = U.charges[i].z;',
  '    if (q != 0.0) {',
  '      let d = p - U.charges[i].xy;',
  '      let r2 = dot(d, d) + 0.0025;',
  '      e += q * d / (r2 * sqrt(r2));',
  '    }',
  '  }',
  '  return e;',
  '}',
  'fn stream(p: vec2f) -> vec2f {',
  '  let e = field(p);',
  '  let m = min(length(e), 6.0);',
  '  return normalize(e + vec2f(1e-9)) * m * 0.09;',
  '}',
  'fn h1(x: f32) -> f32 {',
  '  return fract(sin(x * 12.9898 + 78.233) * 43758.5453);',
  '}',
  '@compute @workgroup_size(64)',
  'fn main(@builtin(global_invocation_id) gid: vec3u) {',
  '  let i = gid.x;',
  '  if (i >= U.count) { return; }',
  '  var p = parts[i];',
  '  let s = U.speed * 0.0625;',
  '  let v1 = stream(p);',
  '  let v2 = stream(p + v1 * s * 0.5);',
  '  p = p + (v1 + v2) * 0.5 * s;',
  '  var bad = abs(p.x) > U.half.x + 0.12 || abs(p.y) > U.half.y + 0.12;',
  '  if (!bad) {',
  '    for (var k = 0u; k < 4u; k = k + 1u) {',
  '      if (U.charges[k].z > 0.0 && distance(p, U.charges[k].xy) < 0.055) { bad = true; }',
  '    }',
  '  }',
  '  if (bad) {',
  '    let seed = U.seed + f32(i) * 0.0137;',
  '    let pick = h1(seed) * 4.0;',
  '    var chosen = vec2f(0.0);',
  '    for (var k = 0u; k < 4u; k = k + 1u) {',
  '      if (U.charges[k].z > 0.0 && pick >= f32(k) && pick < f32(k) + 1.0) { chosen = U.charges[k].xy; }',
  '    }',
  '    let a = h1(seed * 1.7 + 3.1) * 6.2831853;',
  '    let r = 0.07 + 0.26 * h1(seed *2.3 + 7.7);',
  '    p = chosen + vec2f(cos(a), sin(a)) * r;',
  '  }',
  '  parts[i] = p;',
  '}',
].join('\n');

const WGSL_BG_VS = [
  'struct VSOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };',
  '@vertex fn vs(@builtin(vertex_index) vi: u32) -> VSOut {',
  '  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));',
  '  var o: VSOut;',
  '  o.pos = vec4f(p[vi], 0.0, 1.0);',
  '  o.uv = vec2f(p[vi].x * 0.5 + 0.5, 0.5 - p[vi].y * 0.5);',
  '  return o;',
  '}',
].join('\n');

const WGSL_BG_FS = WGSL_UNIFORMS + [
  '@group(0) @binding(0) var<uniform> U: Uniforms;',
  '@fragment fn fs(in: VSOut) -> @location(0) vec4f {',
  '  let p = vec2f((in.uv.x * 2.0 - 1.0) * U.half.x, (1.0 - in.uv.y * 2.0) * U.half.y);',
  '  var pot = 0.0;',
  '  var e = vec2f(0.0);',
  '  var halo = 0.0;',
  '  for (var i = 0u; i < 4u; i = i + 1u) {',
  '    let q = U.charges[i].z;',
  '    if (q != 0.0) {',
  '      let d = p - U.charges[i].xy;',
  '      let r = sqrt(dot(d, d) + 0.0009);',
  '      pot += q / r;',
  '      e += q * d / (r * r * r + 1e-4);',
  '      halo += smoothstep(0.085, 0.0, r) * select(0.0, 1.0, q > 0.0);',
  '    }',
  '  }',
  '  let em = length(e);',
  '  var col = vec3f(0.020, 0.036, 0.070);',
  '  let v = clamp(pot * 0.42, -3.2, 3.2);',
  '  let band = smoothstep(0.86, 1.0, abs(sin(v * 3.14159265 * 1.6)));',
  '  col += vec3f(0.05, 0.11, 0.17) * band * (0.55 + 0.45 * smoothstep(0.0, 1.0, em * 0.5));',
  '  let warm = smoothstep(0.0, 1.0, clamp(pot * 0.35, 0.0, 1.0));',
  '  let cool = smoothstep(0.0, 1.0, clamp(-pot * 0.35, 0.0, 1.0));',
  '  col += vec3f(0.32, 0.08, 0.10) * warm * (0.35 + 0.65 * smoothstep(0.0, 1.5, em));',
  '  col += vec3f(0.05, 0.13, 0.34) * cool * (0.35 + 0.65 * smoothstep(0.0, 1.5, em));',
  '  let glow = smoothstep(0.35, 3.5, em);',
  '  col += vec3f(0.04, 0.22, 0.30) * glow * 0.45;',
  '  var core = vec3f(0.0);',
  '  for (var i = 0u; i < 4u; i = i + 1u) {',
  '    let q = U.charges[i].z;',
  '    if (q != 0.0) {',
  '      let r = distance(p, U.charges[i].xy);',
  '      let pos = select(0.0, 1.0, q > 0.0);',
  '      let cPos = vec3f(1.0, 0.32, 0.42);',
  '      let cNeg = vec3f(0.25, 0.62, 1.0);',
  '      core += mix(cNeg, cPos, pos) * smoothstep(0.075, 0.0, r) * 1.15;',
  '    }',
  '  }',
  '  col += core + vec3f(0.9, 0.25, 0.35) * halo * 0.25;',
  '  let vig = 1.0 - 0.35 * dot(in.uv - vec2f(0.5), in.uv - vec2f(0.5));',
  '  return vec4f(col * vig, 1.0);',
  '}',
].join('\n');

const WGSL_P_VS = WGSL_UNIFORMS + [
  '@group(0) @binding(0) var<uniform> U: Uniforms;',
  '@group(0) @binding(1) var<storage, read> parts: array<vec2f>;',
  'struct VSOut { @builtin(position) pos: vec4f, @location(0) col: vec4f };',
  '@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VSOut {',
  '  var corner = array<vec2f, 6>(',
  '    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0),',
  '    vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));',
  '  let p = parts[ii];',
  '  let clip = vec2f(p.x / U.half.x, p.y / U.half.y);',
  '  let rPx = 1.15 * U.dpr;',
  '  let off = corner[vi] * rPx * 2.0 / U.res;',
  '  var o: VSOut;',
  '  o.pos = vec4f(clip + vec2f(off.x, -off.y), 0.0, 1.0);',
  '  let speedTone = clamp(length(p) * 0.35, 0.0, 1.0);',
  '  o.col = vec4f(mix(vec3f(0.35, 0.78, 1.0), vec3f(0.93, 0.98, 1.0), speedTone), 0.62);',
  '  return o;',
  '}',
  '@fragment fn fs(in: VSOut) -> @location(0) vec4f { return in.col; }',
].join('\n');
const WGSL_BG_ALL = WGSL_BG_VS + '\n' + WGSL_BG_FS;

async function initWebGPU() {
  if (!navigator.gpu) { state.webgpuWhy = 'navigator.gpu missing'; return false; }
  let adapter = null;
  try { adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); } catch (e) { state.webgpuWhy = 'requestAdapter: ' + e; return false; }
  if (!adapter) { state.webgpuWhy = 'no adapter'; return false; }
  try {
    const info = adapter.info || (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : null);
    state.adapterInfo = info ? {
      vendor: info.vendor || '', architecture: info.architecture || '', device: info.device || '',
      description: info.description || '', isFallbackAdapter: !!(adapter.info && adapter.info.isFallbackAdapter),
    } : { vendor: '', architecture: '', device: '', description: '' };
  } catch { state.adapterInfo = {}; }
  let device = null;
  try { device = await adapter.requestDevice(); } catch (e) { state.webgpuWhy = 'requestDevice: ' + e; return false; }
  if (!device) { state.webgpuWhy = 'no device'; return false; }
  const ctx = state.canvas.getContext('webgpu');
  if (!ctx) { state.webgpuWhy = 'webgpu canvas context missing'; return false; }
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });
  const modC = device.createShaderModule({ code: WGSL_COMPUTE });
  const modBG = device.createShaderModule({ code: WGSL_BG_ALL });
  const modP = device.createShaderModule({ code: WGSL_P_VS });
  for (const [name, mod] of [['compute', modC], ['background', modBG], ['particles', modP]]) {
    const ci = await mod.getCompilationInfo();
    const errs = (ci.messages || []).filter((m) => m.type === 'error');
    if (errs.length) throw new Error(name + ' WGSL: ' + errs.map((m) => m.lineNum + ':' + m.message).join('; '));
  }
  // A read_write storage buffer is only valid in the compute stage, so the
  // compute pass and the render pass get their own bind-group layouts:
  //   compute — uniform (compute) + storage read_write (compute)
  //   render  — uniform (vertex|fragment) + storage read (vertex)
  device.addEventListener('uncapturederror', (ev) => {
    state.gpuErrors++;
    const msg = (ev.error && ev.error.message) || String(ev.error);
    if (!state.webgpuWhy) state.webgpuWhy = 'validation: ' + msg;
  });
  const visC = GPUShaderStage.COMPUTE, visV = GPUShaderStage.VERTEX, visF = GPUShaderStage.FRAGMENT;
  const layoutCompute = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: visC, buffer: { type: 'uniform' } },
    { binding: 1, visibility: visC, buffer: { type: 'storage' } },
  ] });
  const layoutRender = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: visV | visF, buffer: { type: 'uniform' } },
    { binding: 1, visibility: visV, buffer: { type: 'read-only-storage' } },
  ] });
  device.pushErrorScope('validation');
  const compute = device.createComputePipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [layoutCompute] }), compute: { module: modC, entryPoint: 'main' } });
  const renderLayout = device.createPipelineLayout({ bindGroupLayouts: [layoutRender] });
  const bgPipe = device.createRenderPipeline({
    layout: renderLayout,
    vertex: { module: modBG, entryPoint: 'vs' },
    fragment: { module: modBG, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
  });
  const pPipe = device.createRenderPipeline({
    layout: renderLayout,
    vertex: { module: modP, entryPoint: 'vs' },
    fragment: { module: modP, entryPoint: 'fs', targets: [{ format, blend: {
      color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
      alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    } }] },
    primitive: { topology: 'triangle-list' },
  });
  state.device = device; state.context = ctx; state.format = format;
  state.pipelineCompute = compute; state.pipelineBg = bgPipe; state.pipelineP = pPipe;
  state.layoutCompute = layoutCompute; state.layoutRender = layoutRender;
  state.uniformData = new Float32Array(UNIFORM_BYTES / 4);
  state.ubo = device.createBuffer({ size: UNIFORM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  allocateParticleBufferGPU();
  makeBindGroups();
  const scopeErr = await device.popErrorScope();
  if (scopeErr) { state.webgpuWhy = 'WebGPU validation: ' + scopeErr.message; return false; }
  device.lost.then((info) => { state.webgpuWhy = 'device lost: ' + info.message; });
  return true;
}

function makeBindGroups() {
  const device = state.device;
  state.bindCompute = device.createBindGroup({ layout: state.layoutCompute, entries: [
    { binding: 0, resource: { buffer: state.ubo } },
    { binding: 1, resource: { buffer: state.pbuf } },
  ] });
  state.bindRender = device.createBindGroup({ layout: state.layoutRender, entries: [
    { binding: 0, resource: { buffer: state.ubo } },
    { binding: 1, resource: { buffer: state.pbuf } },
  ] });
}

function allocateParticleBufferGPU() {
  const device = state.device;
  if (state.pbuf) { try { state.pbuf.destroy(); } catch { /* ignore */ } }
  const bytes = state.count * 8;
  state.pbuf = device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  // Seed once from the CPU so the first frames already show flow from the + charges.
  const cpuArr = state.particles && state.particles.length >= state.count * 2 ? state.particles.subarray(0, state.count * 2) : new Float32Array(state.count * 2);
  seedParticles(cpuArr, state.count);
  device.queue.writeBuffer(state.pbuf, 0, cpuArr.buffer, cpuArr.byteOffset, state.count * 8);
  state.particles = cpuArr;
}

function renderWebGPU(dtMs) {
  const { device, context } = state;
  writeUniforms(dtMs);
  device.queue.writeBuffer(state.ubo, 0, state.uniformData.buffer);
  const enc = device.createCommandEncoder();
  const groups = Math.ceil(state.count / 64);
  const cp = enc.beginComputePass();
  cp.setPipeline(state.pipelineCompute); cp.setBindGroup(0, state.bindCompute);
  cp.dispatchWorkgroups(groups);
  cp.end();
  const pass = enc.beginRenderPass({ colorAttachments: [{
    view: context.getCurrentTexture().createView(), clearValue: { r: 0.02, g: 0.036, b: 0.07, a: 1 }, loadOp: 'clear', storeOp: 'store',
  }] });
  pass.setBindGroup(0, state.bindRender);
  pass.setPipeline(state.pipelineBg); pass.draw(3);
  pass.setPipeline(state.pipelineP); pass.draw(6, state.count);
  pass.end();
  device.queue.submit([enc.finish()]);
}

// ================================================================ WebGL2 fallback
const GL_BG_VS = [
  '#version 300 es',
  'out vec2 vUv;',
  'void main() {',
  '  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));',
  '  vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);',
  '}',
].join('\n');
const GL_BG_FS = [
  '#version 300 es',
  'precision highp float;',
  'in vec2 vUv; out vec4 outColor;',
  'uniform vec2 uRes; uniform vec2 uHalf; uniform vec4 uQ[4];',
  'void main() {',
  '  vec2 p = vec2((vUv.x * 2.0 - 1.0) * uHalf.x, (1.0 - vUv.y * 2.0) * uHalf.y);',
  '  float pot = 0.0; vec2 e = vec2(0.0); vec3 core = vec3(0.0);',
  '  for (int i = 0; i < 4; i++) {',
  '    float q = uQ[i].z;',
  '    if (q != 0.0) {',
  '      vec2 d = p - uQ[i].xy;',
  '      float r = sqrt(dot(d, d) + 0.0009);',
  '      pot += q / r;',
  '      e += q * d / (r * r * r + 1e-4);',
  '      vec3 tint = q > 0.0 ? vec3(1.0, 0.32, 0.42) : vec3(0.25, 0.62, 1.0);',
  '      core += tint * smoothstep(0.075, 0.0, r) * 1.15;',
  '    }',
  '  }',
  '  float em = length(e);',
  '  vec3 col = vec3(0.020, 0.036, 0.070);',
  '  float v = clamp(pot * 0.42, -3.2, 3.2);',
  '  float band = smoothstep(0.86, 1.0, abs(sin(v * 3.14159265 * 1.6)));',
  '  col += vec3(0.05, 0.11, 0.17) * band * (0.55 + 0.45 * smoothstep(0.0, 1.0, em * 0.5));',
  '  col += vec3(0.32, 0.08, 0.10) * smoothstep(0.0, 1.0, clamp(pot * 0.35, 0.0, 1.0)) * (0.35 + 0.65 * smoothstep(0.0, 1.5, em));',
  '  col += vec3(0.05, 0.13, 0.34) * smoothstep(0.0, 1.0, clamp(-pot * 0.35, 0.0, 1.0)) * (0.35 + 0.65 * smoothstep(0.0, 1.5, em));',
  '  col += vec3(0.04, 0.22, 0.30) * smoothstep(0.35, 3.5, em) * 0.45;',
  '  col += core;',
  '  float vig = 1.0 - 0.35 * dot(vUv - vec2(0.5), vUv - vec2(0.5));',
  '  outColor = vec4(col * vig, 1.0);',
  '}',
].join('\n');
const GL_P_VS = [
  '#version 300 es',
  'in vec2 aPos; out vec4 vCol;',
  'uniform vec2 uHalf;',
  'void main() {',
  '  gl_Position = vec4(aPos.x / uHalf.x, aPos.y / uHalf.y, 0.0, 1.0);',
  '  float t = clamp(length(aPos) * 0.35, 0.0, 1.0);',
  '  vCol = vec4(mix(vec3(0.35, 0.78, 1.0), vec3(0.93, 0.98, 1.0), t), 0.62);',
  '}',
].join('\n');
const GL_P_FS = [
  '#version 300 es',
  'precision highp float;',
  'in vec4 vCol; out vec4 outColor;',
  'void main() { outColor = vCol; }',
].join('\n');

function compile(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function linkGL(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  return p;
}

function initWebGL2() {
  const gl = state.canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  const bg = linkGL(gl, GL_BG_VS, GL_BG_FS);
  const pts = linkGL(gl, GL_P_VS, GL_P_FS);
  const vao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, state.count * 8, gl.DYNAMIC_DRAW);
  const loc = gl.getAttribLocation(pts, 'aPos');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  state.gl = gl; state.glPrograms = { bg, pts, vao, vbo };
  state.uniformData = new Float32Array(UNIFORM_BYTES / 4);
  if (!state.particles || state.particles.length < state.count * 2) state.particles = new Float32Array(state.count * 2);
  return true;
}

function rebuildGLBuffer() {
  const gl = state.gl, pr = state.glPrograms;
  if (!gl || !pr) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, pr.vbo);
  gl.bufferData(gl.ARRAY_BUFFER, state.count * 8, gl.DYNAMIC_DRAW);
  if (state.particles.length < state.count * 2) state.particles = new Float32Array(state.count * 2);
  seedParticles(state.particles, state.count);
}

function renderWebGL2(dtMs) {
  const gl = state.gl, pr = state.glPrograms;
  writeUniforms(dtMs);
  stepParticlesCPU(dtMs);
  gl.viewport(0, 0, state.canvas.width, state.canvas.height);
  gl.disable(gl.BLEND);
  gl.useProgram(pr.bg);
  gl.uniform2f(gl.getUniformLocation(pr.bg, 'uRes'), state.canvas.width, state.canvas.height);
  gl.uniform2f(gl.getUniformLocation(pr.bg, 'uHalf'), state.uniformData[2], state.uniformData[3]);
  gl.uniform4fv(gl.getUniformLocation(pr.bg, 'uQ'), state.uniformData.subarray(8, 24));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);
  gl.useProgram(pr.pts);
  gl.uniform2f(gl.getUniformLocation(pr.pts, 'uHalf'), state.uniformData[2], state.uniformData[3]);
  gl.bindVertexArray(pr.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, pr.vbo);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.particles.subarray(0, state.count * 2));
  gl.drawArrays(gl.POINTS, 0, state.count);
  gl.bindVertexArray(null);
  gl.finish();
}

// ================================================================ Canvas 2D fallback
function initCanvas2d() {
  const ctx = state.canvas.getContext('2d');
  if (!ctx) return false;
  state.ctx2d = ctx; state.uniformData = new Float32Array(UNIFORM_BYTES / 4);
  if (!state.particles || state.particles.length < state.count * 2) state.particles = new Float32Array(state.count * 2);
  seedParticles(state.particles, state.count);
  return true;
}
function renderCanvas2d(dtMs) {
  const ctx = state.ctx2d, c = state.canvas, W = c.width, H = c.height;
  writeUniforms(dtMs);
  stepParticlesCPU(dtMs);
  const halfW = state.uniformData[2], halfH = state.uniformData[3];
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#06101f'); g.addColorStop(1, '#0a1a2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const charges = PRESETS[state.preset].charges;
  for (const q of charges) {
    if (!q[2]) continue;
    const x = (q[0] / halfW * 0.5 + 0.5) * W, y = (0.5 - q[1] / halfH * 0.5) * H;
    const rr = 34 * (W / 900);
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rr);
    rg.addColorStop(0, q[2] > 0 ? 'rgba(255,90,110,0.95)' : 'rgba(70,160,255,0.95)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(140,220,255,0.75)';
  const arr = state.particles, n = state.count, step = Math.max(1, Math.floor(n / 9000));
  for (let i = 0; i < n; i += step) {
    const x = (arr[i * 2] / halfW * 0.5 + 0.5) * W, y = (0.5 - arr[i * 2 + 1] / halfH * 0.5) * H;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
}

// ================================================================ loop + stats
function resizeCanvas() {
  const c = state.canvas;
  const box = c.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.max(240, Math.round(box.width - 2));
  const cssH = Math.round(cssW * 9 / 16);
  const bw = Math.round(cssW * dpr), bh = Math.round(cssH * dpr);
  if (c.width === bw && c.height === bh) return;
  c.width = bw; c.height = bh;
}

function frame(now) {
  if (!state.running) return;
  state.raf = requestAnimationFrame(frame);
  const dt = state.lastMs ? now - state.lastMs : 16.7;
  state.lastMs = now;
  if (dt > 0 && dt < 250) { state.intervals.push(dt); if (state.intervals.length > 600) state.intervals.shift(); }
  const t0 = performance.now();
  if (!state.paused) {
    if (state.backend === 'webgpu') renderWebGPU(dt);
    else if (state.backend === 'webgl2') renderWebGL2(dt);
    else if (state.backend === 'canvas2d') renderCanvas2d(dt);
  }
  const workMs = performance.now() - t0;
  state.work.push(workMs); if (state.work.length > 600) state.work.shift();
  state.frames++;
  if (state.benchResolve) collectBench(now);
  if (now - state.lastUi > 250) { state.lastUi = now; paintStats(); }
}

function median(arr) { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
function pct(arr, p) { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }

function paintStats() {
  const iv = state.intervals, wk = state.work;
  const avg = iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : 0;
  state.stats = { avgMs: avg, p95Ms: pct(iv, 0.95), workMs: wk.length ? wk.reduce((a, b) => a + b, 0) / wk.length : 0, fps: avg ? 1000 / avg : 0 };
  if (ui.fps) ui.fps.textContent = state.stats.fps.toFixed(1);
  if (ui.frameMs) ui.frameMs.textContent = state.stats.avgMs.toFixed(2);
  if (ui.workMs) ui.workMs.textContent = state.stats.workMs.toFixed(3);
  if (ui.nLabel) ui.nLabel.textContent = state.count.toLocaleString('en-US');
}

function bench(ms = 3000) {
  return new Promise((resolve) => {
    const start = performance.now();
    state.benchEnd = start + ms;
    state.benchBuf = []; state.benchWork = []; state.benchPrev = 0; state.benchGpu = []; state.benchResolveAt = 0;
    state.benchResolve = () => {
      const iv = state.benchBuf, wk = state.benchWork, gpu = state.benchGpu;
      const avg = iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : 0;
      const res = {
        backend: state.backend, frames: iv.length, seconds: +(ms / 1000).toFixed(2),
        avgMs: +avg.toFixed(3), p50Ms: +median(iv).toFixed(3), p95Ms: +pct(iv, 0.95).toFixed(3), maxMs: +Math.max(0, ...iv).toFixed(3),
        fps: +(avg ? 1000 / avg : 0).toFixed(2), workAvgMs: +(wk.length ? wk.reduce((a, b) => a + b, 0) / wk.length : 0).toFixed(3),
        gpuCompleteAvgMs: gpu.length ? +(gpu.reduce((a, b) => a + b, 0) / gpu.length).toFixed(3) : null,
        particles: state.count, width: state.canvas.width, height: state.canvas.height, preset: state.preset,
        adapter: state.adapterInfo || null, dpr: window.devicePixelRatio || 1,
      };
      state.benchResolve = null;
      resolve(res);
    };
  });
}

function collectBench(now) {
  if (state.benchPrev) {
    const dt = now - state.benchPrev;
    if (dt > 0 && dt < 500) state.benchBuf.push(dt);
  }
  state.benchPrev = now;
  const w = state.work[state.work.length - 1];
  if (typeof w === 'number') state.benchWork.push(w);
  if (state.backend === 'webgpu' && state.device) {
    if (state.benchBuf.length % 8 === 0) {
      const t0 = performance.now();
      state.device.queue.onSubmittedWorkDone().then(() => { state.benchGpu.push(performance.now() - t0); });
    }
  }
  if (now >= state.benchEnd && state.benchBuf.length >= 10 && state.benchResolve) state.benchResolve();
}

// ================================================================ controls
function reseed() {
  if (state.backend === 'webgpu' && state.device) {
    allocateParticleBufferGPU();
    makeBindGroups();
  } else {
    if (!state.particles || state.particles.length < state.count * 2) state.particles = new Float32Array(state.count * 2);
    seedParticles(state.particles, state.count);
    if (state.backend === 'webgl2') rebuildGLBuffer();
  }
}

function bindControls() {
  const presetWrap = $('gpuPresets');
  if (presetWrap) {
    for (const [key, p] of Object.entries(PRESETS)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'gp-chip'; b.dataset.preset = key; b.textContent = p.label;
      b.setAttribute('aria-pressed', String(key === state.preset));
      b.addEventListener('click', () => window.__gpuPilot.setPreset(key));
      presetWrap.appendChild(b);
    }
  }
  if (ui.speed) {
    ui.speed.value = String(state.speed);
    if (ui.speedOut) ui.speedOut.textContent = state.speed.toFixed(2) + '×';
    ui.speed.addEventListener('input', () => window.__gpuPilot.setSpeed(ui.speed.value));
  }
  if (ui.nParticles) {
    ui.nParticles.value = String(state.count);
    ui.nParticles.addEventListener('change', () => window.__gpuPilot.setCount(ui.nParticles.value));
  }
  if (ui.pause) {
    ui.pause.addEventListener('click', () => window.__gpuPilot.setPaused(!state.paused));
  }
}

// ================================================================ boot
async function boot() {
  state.canvas = ui.canvas;
  state.particles = new Float32Array(state.count * 2);
  seedParticles(state.particles, state.count);
  let backend = 'canvas2d';
  let why = '';
  // Optional ?backend=webgl2|canvas2d forces a fallback, so each code path can
  // be exercised (and benchmarked) in a browser that does have WebGPU.
  let forced = '';
  try { forced = (new URLSearchParams(location.search).get('backend') || '').toLowerCase(); } catch { /* ignore */ }
  const swapCanvas = () => {
    // A canvas that already handed out one context type cannot hand out a
    // different one, so try the next backend on a fresh canvas element.
    try {
      const fresh = state.canvas.cloneNode(false);
      state.canvas.replaceWith(fresh);
      state.canvas = fresh; ui.canvas = fresh;
    } catch { /* keep the old canvas */ }
  };
  if ((forced === '' || forced === 'webgpu') && await initWebGPU().catch((e) => { state.webgpuWhy = String(e); return false; })) backend = 'webgpu';
  else {
    why = (forced === 'webgl2' || forced === 'canvas2d') ? 'forced ' + forced : (state.webgpuWhy || 'unavailable');
    if (forced === '' || forced === 'webgpu' || forced === 'webgl2') swapCanvas();
    if (forced !== 'canvas2d' && initWebGL2()) backend = 'webgl2';
    else { if (forced === 'webgl2') swapCanvas(); if (initCanvas2d()) backend = 'canvas2d'; }
  }
  state.backend = backend;
  if (ui.backend) ui.backend.textContent = backend === 'webgpu' ? 'WebGPU (WGSL)' : backend === 'webgl2' ? 'WebGL2 (fallback)' : 'Canvas 2D (fallback)';
  if (ui.adapter) {
    if (backend === 'webgpu') {
      const a = state.adapterInfo || {};
      ui.adapter.textContent = [a.vendor, a.architecture, a.device, a.description].filter(Boolean).join(' · ') || 'adapter info unavailable';
    } else {
      let renderer = '';
      try {
        const gl = state.gl || state.canvas.getContext('webgl2');
        if (gl) { const ext = gl.getExtension('WEBGL_debug_renderer_info'); renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }
      } catch { /* ignore */ }
      ui.adapter.textContent = (backend === 'webgl2' ? 'WebGL2 · ' : 'Canvas 2D · ') + (renderer || 'no WebGPU adapter') + (why ? (why.startsWith('forced') ? ' · ' + why : ' · WebGPU: ' + why) : '');
    }
  }
  if (ui.note) {
    ui.note.textContent = backend === 'webgpu'
      ? 'WebGPU is active: the compute shader advects every particle in a storage buffer. Open this page in a session without WebGPU to see the WebGL2 fallback.'
      : 'WebGPU is not available in this browser session, so the lab is running its ' + (backend === 'webgl2' ? 'WebGL2' : 'Canvas 2D') + ' fallback. The visualisation and field definition are the same; particle count and frame pacing differ.';
  }
  bindControls();
  resizeCanvas();
  window.addEventListener('resize', () => { resizeCanvas(); });
  state.lastMs = 0; state.lastUi = 0; state.running = true;
  state.raf = requestAnimationFrame(frame);
  if (window.__gpuPilotResolve) window.__gpuPilotResolve();
}

window.__gpuPilot = {
  ready: new Promise((resolve) => { window.__gpuPilotResolve = resolve; }),
  get backend() { return state.backend; },
  get adapter() { return state.adapterInfo; },
  get webgpuUnavailableReason() { return state.webgpuWhy; },
  stats() { return { ...state.stats, backend: state.backend, frames: state.frames, particles: state.count, preset: state.preset, adapter: state.adapterInfo || null, webgpuWhy: state.webgpuWhy, gpuErrors: state.gpuErrors, canvas: [state.canvas.width, state.canvas.height] }; },
  bench,
  setPreset(k) {
    if (!PRESETS[k]) return;
    state.preset = k;
    document.querySelectorAll('#gpuPresets .gp-chip').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.preset === k)));
    reseed();
  },
  setCount(n) {
    const c = Number(n);
    if (!COUNTS.includes(c)) return;
    state.count = c;
    if (ui.nParticles) ui.nParticles.value = String(c);
    reseed();
  },
  setPaused(b) {
    state.paused = !!b;
    if (ui.pause) { ui.pause.setAttribute('aria-pressed', String(state.paused)); ui.pause.textContent = state.paused ? 'Resume' : 'Pause'; }
  },
  setSpeed(x) {
    state.speed = Math.max(0.25, Math.min(3, Number(x) || 1));
    if (ui.speed) ui.speed.value = String(state.speed);
    if (ui.speedOut) ui.speedOut.textContent = state.speed.toFixed(2) + '×';
  },
  counts: COUNTS,
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
