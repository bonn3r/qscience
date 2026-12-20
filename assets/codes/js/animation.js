/*
  Criado em: 11/09/2026
  Atualizado em: 19/12/2026
  Autor: Jimi
  Arquivo: animation.js – Simulação do Oscilador Harmônico Quântico em Canvas
  Versão: 2.0
*/

(function () {
  'use strict';

  const waveCv = document.getElementById('waveCanvas');
  const densCv = document.getElementById('densCanvas');
  if (!waveCv || !densCv) return;

  const isEnglish = window.location.pathname.includes('/en/');
  const LABELS = {
    pause: isEnglish ? 'Pause' : 'Pausar',
    play: isEnglish ? 'Play' : 'Reproduzir'
  };

  const wctx = waveCv.getContext('2d');
  const dctx = densCv.getContext('2d');
  const timeLabel = document.getElementById('timeLabel');

  const NG = 420;
  const CSS_HEIGHTS = { waveCanvas: 260, densCanvas: 220 };

  // Buffers reutilizáveis (evita alocação de memória a cada frame)
  const reBuf = new Float64Array(NG);
  const imBuf = new Float64Array(NG);
  const rhoBuf = new Float64Array(NG);

  // Estado da simulação
  let mode = 'a';
  let nA = 0, n1 = 0, n2 = 1, nbar = 9, delta = 0, phi = 0;
  let t = 0, playing = true, speed = 1;

  // ============================================================
  // 1. UTILITÁRIOS (MathJax e Matemática)
  // ============================================================
  function typesetEl(el) {
    if (!el || !window.MathJax || !MathJax.typesetPromise) return;
    MathJax.typesetPromise([el]).catch(err => console.warn('MathJax:', err));
  }

  function setMath(span, latex) {
    if (!span) return;
    span.innerHTML = '\\(\\displaystyle ' + latex + '\\)';
    typesetEl(span);
  }

  function eigenstatesOnGrid(x, nMax) {
    const N = x.length;
    const psi = new Array(nMax + 1);
    for (let n = 0; n <= nMax; n++) psi[n] = new Float64Array(N);

    const c0 = Math.pow(Math.PI, -0.25);
    for (let i = 0; i < N; i++) psi[0][i] = c0 * Math.exp(-0.5 * x[i] * x[i]);

    if (nMax >= 1) {
      for (let i = 0; i < N; i++) psi[1][i] = Math.SQRT2 * x[i] * psi[0][i];
    }

    for (let n = 2; n <= nMax; n++) {
      const a = Math.sqrt(2 / n);
      const b = Math.sqrt((n - 1) / n);
      for (let i = 0; i < N; i++) {
        psi[n][i] = a * x[i] * psi[n - 1][i] - b * psi[n - 2][i];
      }
    }
    return psi;
  }

  function lnFactorialTable(nMax) {
    const table = new Float64Array(nMax + 1);
    for (let n = 1; n <= nMax; n++) table[n] = table[n - 1] + Math.log(n);
    return table;
  }

  function xmaxFor(nEff) {
    return Math.min(40, Math.max(5, Math.sqrt(2 * nEff + 1) + 4));
  }

  // ============================================================
  // 2. CONSTRUÇÃO DO ESTADO QUÂNTICO
  // ============================================================
  function buildState() {
    let nMax, xmax;
    if (mode === 'a') {
      nMax = nA;
      xmax = xmaxFor(nA);
    } else if (mode === 'b') {
      nMax = Math.max(n1, n2);
      xmax = xmaxFor(nMax);
    } else {
      nMax = Math.min(220, Math.ceil(nbar + 8 * Math.sqrt(nbar + 1) + 10));
      xmax = xmaxFor(nMax);
    }

    const x = new Float64Array(NG);
    for (let i = 0; i < NG; i++) x[i] = -xmax + (2 * xmax * i) / (NG - 1);

    const psi = eigenstatesOnGrid(x, nMax);
    const c0 = Array.from({ length: nMax + 1 }, () => ({ re: 0, im: 0 }));

    if (mode === 'a') {
      c0[nA] = { re: 1, im: 0 };
    } else if (mode === 'b') {
      const a = 1 / Math.SQRT2;
      c0[n1].re += a;
      c0[n2].re += a * Math.cos(delta);
      c0[n2].im += a * Math.sin(delta);
    } else {
      const lambda = Math.sqrt(nbar);
      const lnF = lnFactorialTable(nMax);
      for (let n = 0; n <= nMax; n++) {
        const lnAmp = lambda === 0
          ? (n === 0 ? 0 : -Infinity)
          : n * Math.log(lambda) - 0.5 * lnF[n] - 0.5 * lambda * lambda;
        const ampVal = Math.exp(lnAmp);
        const ang = n * phi;
        c0[n] = { re: ampVal * Math.cos(ang), im: ampVal * Math.sin(ang) };
      }
    }

    // Normalização
    let norm2 = 0;
    for (let n = 0; n <= nMax; n++) {
      norm2 += c0[n].re * c0[n].re + c0[n].im * c0[n].im;
    }
    if (norm2 > 1e-12) {
      const inv = 1 / Math.sqrt(norm2);
      for (let n = 0; n <= nMax; n++) {
        c0[n].re *= inv;
        c0[n].im *= inv;
      }
    }

    // Envoltória máxima (calculada uma única vez para amp e rmax)
    const modC = new Float64Array(nMax + 1);
    for (let n = 0; n <= nMax; n++) {
      modC[n] = Math.hypot(c0[n].re, c0[n].im);
    }

    let maxAmp = 0;
    for (let i = 0; i < NG; i++) {
      let env = 0;
      for (let n = 0; n <= nMax; n++) {
        if (modC[n] > 1e-12) env += modC[n] * Math.abs(psi[n][i]);
      }
      if (env > maxAmp) maxAmp = env;
    }

    const amp = Math.max(maxAmp, 1e-6) * 1.15;
    const rmax = Math.max(maxAmp * maxAmp, 1e-6) * 1.15;

    return { x, psi, c0, nMax, xmax, amp, rmax };
  }

  let state = buildState();
  function rebuild() {
    state = buildState();
    t = 0;
  }

  function computeWave() {
    const { psi, c0, nMax } = state;
    reBuf.fill(0);
    imBuf.fill(0);

    for (let n = 0; n <= nMax; n++) {
      const a = c0[n].re;
      const b = c0[n].im;
      if (a === 0 && b === 0) continue;

      const ang = -(n + 0.5) * t;
      const cosE = Math.cos(ang);
      const sinE = Math.sin(ang);
      const cr = a * cosE - b * sinE;
      const ci = a * sinE + b * cosE;
      const pn = psi[n];

      for (let i = 0; i < NG; i++) {
        reBuf[i] += cr * pn[i];
        imBuf[i] += ci * pn[i];
      }
    }

    for (let i = 0; i < NG; i++) {
      rhoBuf[i] = reBuf[i] * reBuf[i] + imBuf[i] * imBuf[i];
    }
  }

  // ============================================================
  // 3. RENDERIZAÇÃO NO CANVAS
  // ============================================================
  function resizeCanvases() {
    const dpr = window.devicePixelRatio || 1;
    [waveCv, densCv].forEach(cv => {
      const cssH = CSS_HEIGHTS[cv.id];
      const cssW = Math.max(100, cv.parentElement.clientWidth - 2);
      cv.style.width = cssW + 'px';
      cv.style.height = cssH + 'px';
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
    });
  }

  function drawAxes(ctx, w, h, ymax, ymin) {
    ctx.strokeStyle =
      getComputedStyle(document.body).getPropertyValue('--border-color').trim() || '#d2d7d9';
    ctx.lineWidth = 1;

    const y0 = h * (ymax / (ymax - ymin));
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(w, y0);
    ctx.stroke();

    const x0 = w / 2;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0, h);
    ctx.stroke();
  }

  function plotLine(ctx, arr, x, w, h, xmax, ymax, ymin, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
    ctx.beginPath();
    for (let i = 0; i < arr.length; i++) {
      const px = ((x[i] + xmax) / (2 * xmax)) * w;
      const py = h - ((arr[i] - ymin) / (ymax - ymin)) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  function plotFill(ctx, arr, x, w, h, xmax, ymax, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < arr.length; i++) {
      const px = ((x[i] + xmax) / (2 * xmax)) * w;
      const py = h - (arr[i] / ymax) * h;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function render() {
    const { x, xmax, amp, rmax } = state;
    computeWave();

    const W = waveCv.width, H = waveCv.height;
    wctx.clearRect(0, 0, W, H);
    drawAxes(wctx, W, H, amp, -amp);
    plotLine(wctx, reBuf, x, W, H, xmax, amp, -amp, '#5ec8f8');
    plotLine(wctx, imBuf, x, W, H, xmax, amp, -amp, '#f7b955');

    const W2 = densCv.width, H2 = densCv.height;
    dctx.clearRect(0, 0, W2, H2);
    drawAxes(dctx, W2, H2, rmax, 0);
    plotFill(dctx, rhoBuf, x, W2, H2, xmax, rmax, 'rgba(127,224,176,0.35)');
    plotLine(dctx, rhoBuf, x, W2, H2, xmax, rmax, 0, '#7fe0b0');

    if (timeLabel) {
      timeLabel.textContent = `t = ${t.toFixed(2)} [1/ω]`;
    }
  }

  let lastTs = null;
  function loop(ts) {
    if (lastTs === null) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    if (playing) t += dt * speed;
    render();
    requestAnimationFrame(loop);
  }

  // ============================================================
  // 4. CONTROLES DA INTERFACE
  // ============================================================
  function showBlock() {
    const blockA = document.getElementById('blockA');
    const blockB = document.getElementById('blockB');
    const blockC = document.getElementById('blockC');
    if (blockA) blockA.classList.toggle('active', mode === 'a');
    if (blockB) blockB.classList.toggle('active', mode === 'b');
    if (blockC) blockC.classList.toggle('active', mode === 'c');
  }

  function bindEvent(id, event, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
  }

  bindEvent('mode', 'change', e => {
    mode = e.target.value;
    showBlock();
    rebuild();
  });

  bindEvent('nA', 'input', e => {
    nA = +e.target.value;
    setMath(document.getElementById('nAval'), String(nA));
    rebuild();
  });

  bindEvent('n1', 'input', e => {
    n1 = +e.target.value;
    setMath(document.getElementById('n1val'), String(n1));
    rebuild();
  });

  bindEvent('n2', 'input', e => {
    n2 = +e.target.value;
    setMath(document.getElementById('n2val'), String(n2));
    rebuild();
  });

  bindEvent('delta', 'input', e => {
    delta = +e.target.value;
    setMath(document.getElementById('dval'), delta.toFixed(2));
    rebuild();
  });

  bindEvent('nbar', 'input', e => {
    nbar = Math.max(0, +e.target.value || 0);
    rebuild();
  });

  bindEvent('phi', 'input', e => {
    phi = +e.target.value;
    setMath(document.getElementById('phival'), phi.toFixed(2));
    rebuild();
  });

  bindEvent('speed', 'input', e => {
    speed = +e.target.value;
  });

  bindEvent('playBtn', 'click', e => {
    playing = !playing;
    e.target.textContent = playing ? LABELS.pause : LABELS.play;
  });

  bindEvent('resetBtn', 'click', () => {
    t = 0;
  });

  window.addEventListener('resize', resizeCanvases);

  // ============================================================
  // 5. INICIALIZAÇÃO
  // ============================================================
  showBlock();
  resizeCanvases();

  if (window.MathJax && MathJax.startup && MathJax.startup.promise) {
    MathJax.startup.promise.then(() => requestAnimationFrame(loop));
  } else {
    window.addEventListener('load', () => requestAnimationFrame(loop));
  }
})();


const systemLines = [
    "Q-CORE CPU at 1997MHz (Theoretical Physics & Data Science)",
    "Memory Test : 32768K OK",
    "Loading stylesheets      ... theme.css, base.css, layout.css [OK]",
    "Detecting Primary Master ... Physics_Notes_UFPE.mod          [OK]",
    "Detecting Primary Slave  ... Data_Science_2027.img           [OK]",
    "Checking Browser Locale  ... " + (navigator.language || "pt-BR")
];

const systemInfoEl = document.getElementById("system-info");
const bootLogoEl = document.getElementById("boot-logo");
const redirectMsgEl = document.getElementById("redirect-msg");
const countdownEl = document.getElementById("countdown");

const userLang = (navigator.language || "pt").toLowerCase();
const targetUrl = userLang.startsWith("pt") ? "./br/" : "./en/";

function startBoot() {
    bootLogoEl.classList.add("loading");

    systemLines.forEach((text, index) => {
        setTimeout(() => {
            const p = document.createElement("p");
            p.className = "sys-line";
            p.textContent = text;
            systemInfoEl.appendChild(p);
        }, 500 * (index + 1));
    });

    bootLogoEl.addEventListener("animationend", startCountdown);
}

function startCountdown() {
    let seconds = 4;
    redirectMsgEl.classList.remove("hidden");
    countdownEl.textContent = seconds;

    const timer = setInterval(() => {
        seconds--;
        if (seconds > 0) {
            countdownEl.textContent = seconds;
        } else {
            clearInterval(timer);
            // Descomente quando quiser ativar o redirecionamento real:
            // window.location.href = targetUrl;
        }
    }, 1000);
}

window.addEventListener("DOMContentLoaded", startBoot);