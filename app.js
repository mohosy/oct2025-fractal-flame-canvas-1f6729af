const canvas = document.getElementById("flame");
const ctx = canvas.getContext("2d");

const pointsEl = document.getElementById("points");
const warmupEl = document.getElementById("warmup");
const gammaEl = document.getElementById("gamma");
const resetBtn = document.getElementById("reset");
const pauseBtn = document.getElementById("pause");
const statusEl = document.getElementById("status");

const w = canvas.width;
const h = canvas.height;
const buffer = new Float32Array(w * h * 3);

let running = true;
let x = 0;
let y = 0;
let iter = 0;

const transforms = [
  { p: 0.34, a: 0.712, b: -0.42, c: 0.36, d: 0.62, tx: 0.4, ty: 0.12, hue: 26 },
  { p: 0.34, a: 0.45, b: 0.52, c: -0.52, d: 0.45, tx: -0.21, ty: 0.3, hue: 210 },
  { p: 0.20, a: 0.55, b: 0.0, c: 0.0, d: 0.55, tx: 0.0, ty: -0.46, hue: 140 },
  { p: 0.12, a: -0.2, b: 0.66, c: -0.66, d: -0.2, tx: 0.0, ty: 0.0, hue: 300 }
];

function pickTransform() {
  const r = Math.random();
  let sum = 0;
  for (const t of transforms) {
    sum += t.p;
    if (r <= sum) return t;
  }
  return transforms[0];
}

function hsvToRgb(hh, ss, vv) {
  const h = ((hh % 360) + 360) % 360;
  const c = vv * ss;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vv - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}

function flameStep() {
  const t = pickTransform();
  const nx = t.a * x + t.b * y + t.tx;
  const ny = t.c * x + t.d * y + t.ty;

  // Add a non-linear variation (swirl-ish)
  const r2 = nx * nx + ny * ny + 1e-6;
  x = (nx * Math.sin(r2) - ny * Math.cos(r2));
  y = (nx * Math.cos(r2) + ny * Math.sin(r2));

  iter += 1;

  if (iter < Number(warmupEl.value)) return;

  const sx = Math.floor((x * 0.35 + 0.5) * w);
  const sy = Math.floor((y * 0.35 + 0.5) * h);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

  const idx = (sy * w + sx) * 3;
  const [rr, gg, bb] = hsvToRgb(t.hue + iter * 0.02, 0.86, 1.0);
  buffer[idx] += rr;
  buffer[idx + 1] += gg;
  buffer[idx + 2] += bb;
}

function render() {
  const img = ctx.createImageData(w, h);
  const gamma = Number(gammaEl.value);

  let maxVal = 0;
  for (let i = 0; i < buffer.length; i += 1) {
    if (buffer[i] > maxVal) maxVal = buffer[i];
  }
  maxVal = Math.max(maxVal, 1);

  for (let i = 0; i < w * h; i += 1) {
    const j = i * 3;
    const r = Math.pow(buffer[j] / maxVal, 1 / gamma);
    const g = Math.pow(buffer[j + 1] / maxVal, 1 / gamma);
    const b = Math.pow(buffer[j + 2] / maxVal, 1 / gamma);

    const k = i * 4;
    img.data[k] = Math.min(255, Math.floor(r * 255));
    img.data[k + 1] = Math.min(255, Math.floor(g * 255));
    img.data[k + 2] = Math.min(255, Math.floor(b * 255));
    img.data[k + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
}

function loop() {
  if (running) {
    const steps = Number(pointsEl.value);
    for (let i = 0; i < steps; i += 1) flameStep();
    render();
    statusEl.textContent = `Iterations: ${iter.toLocaleString()}`;
  }
  requestAnimationFrame(loop);
}

function reset() {
  buffer.fill(0);
  x = 0;
  y = 0;
  iter = 0;
  ctx.clearRect(0, 0, w, h);
}

pauseBtn.addEventListener("click", () => {
  running = !running;
  pauseBtn.textContent = running ? "pause" : "resume";
});

resetBtn.addEventListener("click", reset);

loop();
