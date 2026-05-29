/**
 * 失敗演出 — 夢子「被刺耳膜」逼真卡通畫面
 * 用 Canvas 繪製：瞳孔放大、血管爆裂、瘋狂笑容
 */

let _loseCinematicCallback = null;
let _eyeGlowEls = [];
let _animFrame = null;
let _phase = 0;       // 動畫階段
let _phaseT = 0;      // 階段內時間 (0~1)
let _startTime = 0;

// ── 主入口 ──────────────────────────────────────────
function showLoseCinematic(onDone) {
  _loseCinematicCallback = onDone;

  const el = document.getElementById('lose-cinematic');
  el.classList.add('active');
  el.classList.remove('shaking');

  // 重置文字
  ['lc-laugh','lc-msg','lc-sub'].forEach(id => {
    document.getElementById(id).classList.remove('show');
  });
  document.getElementById('lc-skip').style.opacity = '0';
  document.getElementById('lc-skip').style.animation = 'skipFadeIn 0.5s ease 2.5s forwards';

  // 清除舊眼睛光暈
  _eyeGlowEls.forEach(e => e.remove());
  _eyeGlowEls = [];

  // 初始化 Canvas
  const canvas = document.getElementById('yumeko-canvas');
  const size = Math.min(window.innerWidth * 0.9, 480);
  canvas.width = size;
  canvas.height = size;

  // 開始動畫序列
  _phase = 0;
  _startTime = performance.now();
  cancelAnimationFrame(_animFrame);
  _runAnimation(canvas);

  // 震動
  setTimeout(() => {
    el.classList.add('shaking');
    setTimeout(() => el.classList.remove('shaking'), 600);
  }, 300);

  // 血色閃光
  _bloodFlash();
  setTimeout(_bloodFlash, 500);
  setTimeout(_bloodFlash, 900);

  // 文字序列
  setTimeout(() => document.getElementById('lc-laugh').classList.add('show'), 600);
  setTimeout(() => document.getElementById('lc-msg').classList.add('show'), 1100);
  setTimeout(() => document.getElementById('lc-sub').classList.add('show'), 1700);

  // 眼睛光暈（在 canvas 上疊加）
  setTimeout(() => _addEyeGlows(canvas), 800);
}

function skipLoseCinematic() {
  cancelAnimationFrame(_animFrame);
  const el = document.getElementById('lose-cinematic');
  el.classList.remove('active');
  _eyeGlowEls.forEach(e => e.remove());
  _eyeGlowEls = [];
  if (_loseCinematicCallback) {
    _loseCinematicCallback();
    _loseCinematicCallback = null;
  }
}

// ── 動畫主循環 ──────────────────────────────────────
function _runAnimation(canvas) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width;

  // 動畫階段時長 (ms)
  const PHASES = [
    { dur: 400,  draw: _drawNormal },       // 0: 正常臉
    { dur: 600,  draw: _drawSurprise },     // 1: 驚訝
    { dur: 99999,draw: _drawCrazy },        // 2: 瘋狂（持續）
  ];

  function loop(now) {
    const elapsed = now - _startTime;
    let acc = 0;
    let phaseIdx = 0;
    for (let i = 0; i < PHASES.length; i++) {
      if (elapsed < acc + PHASES[i].dur) {
        phaseIdx = i;
        _phaseT = Math.min((elapsed - acc) / PHASES[i].dur, 1);
        break;
      }
      acc += PHASES[i].dur;
      phaseIdx = i;
      _phaseT = 1;
    }

    ctx.clearRect(0, 0, S, S);
    PHASES[phaseIdx].draw(ctx, S, _phaseT, elapsed);
    _animFrame = requestAnimationFrame(loop);
  }

  _animFrame = requestAnimationFrame(loop);
}

// ── 繪圖函式 ────────────────────────────────────────

// 共用：繪製臉部輪廓
function _drawFaceBase(ctx, S, skinTone) {
  const cx = S * 0.5, cy = S * 0.48;
  const rx = S * 0.32, ry = S * 0.38;

  // 頭髮（深棕紅）
  ctx.save();
  ctx.fillStyle = '#3a1a0a';
  ctx.beginPath();
  ctx.ellipse(cx, cy - ry * 0.6, rx * 1.05, ry * 0.7, 0, Math.PI, 0);
  ctx.fill();
  // 瀏海
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + i * rx * 0.35, cy - ry * 0.85, rx * 0.18, ry * 0.35, i * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 臉
  ctx.save();
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // 臉部陰影
  const faceGrad = ctx.createRadialGradient(cx, cy - ry * 0.2, 0, cx, cy, rx * 1.1);
  faceGrad.addColorStop(0, 'rgba(255,220,200,0.0)');
  faceGrad.addColorStop(0.7, 'rgba(200,120,80,0.08)');
  faceGrad.addColorStop(1, 'rgba(150,60,30,0.25)');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 耳朵
  ctx.save();
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.97, cy + ry * 0.05, rx * 0.12, ry * 0.18, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.97, cy + ry * 0.05, rx * 0.12, ry * 0.18, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 共用：繪製眉毛
function _drawEyebrows(ctx, S, raise, angry) {
  const cx = S * 0.5, cy = S * 0.48;
  const ry = S * 0.38;
  const eyeY = cy - ry * 0.18;
  const eyeSpacing = S * 0.13;

  ctx.save();
  ctx.strokeStyle = '#2a1000';
  ctx.lineWidth = S * 0.018;
  ctx.lineCap = 'round';

  // 左眉
  ctx.beginPath();
  ctx.moveTo(cx - eyeSpacing - S * 0.1, eyeY - S * 0.12 - raise);
  ctx.quadraticCurveTo(
    cx - eyeSpacing, eyeY - S * 0.14 - raise,
    cx - eyeSpacing + S * 0.1, eyeY - S * 0.1 - raise + (angry ? S * 0.03 : 0)
  );
  ctx.stroke();

  // 右眉
  ctx.beginPath();
  ctx.moveTo(cx + eyeSpacing - S * 0.1, eyeY - S * 0.1 - raise + (angry ? S * 0.03 : 0));
  ctx.quadraticCurveTo(
    cx + eyeSpacing, eyeY - S * 0.14 - raise,
    cx + eyeSpacing + S * 0.1, eyeY - S * 0.12 - raise
  );
  ctx.stroke();
  ctx.restore();
}

// 共用：繪製嘴巴
function _drawMouth(ctx, S, openRatio, smileRatio) {
  const cx = S * 0.5, cy = S * 0.48;
  const ry = S * 0.38;
  const mouthY = cy + ry * 0.38;
  const mouthW = S * 0.22 * (1 + openRatio * 0.3);
  const mouthH = S * 0.06 + openRatio * S * 0.12;

  ctx.save();

  if (openRatio > 0.3) {
    // 開口笑
    ctx.fillStyle = '#1a0000';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + mouthH * 0.3, mouthW * 0.8, mouthH, 0, 0, Math.PI * 2);
    ctx.fill();

    // 牙齒
    ctx.fillStyle = '#f8f8f8';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY, mouthW * 0.75, mouthH * 0.55, 0, 0, Math.PI);
    ctx.fill();

    // 牙縫
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * mouthW * 0.18, mouthY - mouthH * 0.1);
      ctx.lineTo(cx + i * mouthW * 0.18, mouthY + mouthH * 0.4);
      ctx.stroke();
    }

    // 舌頭
    if (openRatio > 0.7) {
      ctx.fillStyle = '#e05060';
      ctx.beginPath();
      ctx.ellipse(cx, mouthY + mouthH * 0.3, mouthW * 0.45, mouthH * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 微笑
    ctx.strokeStyle = '#8b3a3a';
    ctx.lineWidth = S * 0.015;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - mouthW * 0.5, mouthY);
    ctx.quadraticCurveTo(cx, mouthY + smileRatio * S * 0.06, cx + mouthW * 0.5, mouthY);
    ctx.stroke();
  }

  ctx.restore();
}

// 共用：繪製眼睛（核心）
function _drawEye(ctx, S, cx, cy, pupilScale, bloodVeins, glowColor) {
  const eyeR = S * 0.075;

  // 眼白
  ctx.save();
  ctx.fillStyle = bloodVeins > 0.3 ? `rgb(${255},${Math.floor(240 - bloodVeins * 80)},${Math.floor(240 - bloodVeins * 120)})` : '#f8f0e8';
  ctx.beginPath();
  ctx.ellipse(cx, cy, eyeR, eyeR * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();

  // 血管
  if (bloodVeins > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(200,0,0,${bloodVeins * 0.8})`;
    ctx.lineWidth = 1.2;
    const veins = [
      [[-0.8, -0.3], [-0.3, 0.1], [0.1, -0.2]],
      [[0.7, -0.4], [0.2, 0.0], [0.5, 0.3]],
      [[-0.5, 0.5], [-0.1, 0.2], [0.3, 0.6]],
      [[0.6, 0.4], [0.2, 0.1], [-0.1, 0.5]],
      [[-0.9, 0.1], [-0.4, -0.1], [-0.6, 0.4]],
    ];
    veins.forEach(pts => {
      ctx.beginPath();
      ctx.moveTo(cx + pts[0][0] * eyeR, cy + pts[0][1] * eyeR * 0.75);
      ctx.quadraticCurveTo(
        cx + pts[1][0] * eyeR, cy + pts[1][1] * eyeR * 0.75,
        cx + pts[2][0] * eyeR, cy + pts[2][1] * eyeR * 0.75
      );
      ctx.stroke();
    });
    ctx.restore();
  }

  // 虹膜
  const irisR = eyeR * 0.58 * pupilScale;
  const irisGrad = ctx.createRadialGradient(cx, cy - irisR * 0.15, 0, cx, cy, irisR);
  irisGrad.addColorStop(0, '#8b1a1a');
  irisGrad.addColorStop(0.3, '#c0392b');
  irisGrad.addColorStop(0.7, '#7b0000');
  irisGrad.addColorStop(1, '#3a0000');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // 瞳孔
  const pupilR = irisR * 0.55 * (0.8 + bloodVeins * 0.5);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
  ctx.fill();

  // 瞳孔光點
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(cx - irisR * 0.25, cy - irisR * 0.25, irisR * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(cx + irisR * 0.2, cy + irisR * 0.15, irisR * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // 發光效果
  if (glowColor) {
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, eyeR * 1.5);
    glow.addColorStop(0, glowColor.replace('1)', '0.4)'));
    glow.addColorStop(1, glowColor.replace('1)', '0)'));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, eyeR * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 眼框
  ctx.strokeStyle = '#2a0a0a';
  ctx.lineWidth = S * 0.012;
  ctx.beginPath();
  ctx.ellipse(cx, cy, eyeR, eyeR * 0.75, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 睫毛
  ctx.strokeStyle = '#1a0000';
  ctx.lineWidth = S * 0.008;
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI + (i / 6) * Math.PI;
    const lx = cx + Math.cos(angle) * eyeR;
    const ly = cy + Math.sin(angle) * eyeR * 0.75;
    const len = S * 0.025 * (i === 3 ? 1.4 : 1);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.cos(angle) * len, ly + Math.sin(angle) * len * 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

// 共用：繪製臉紅
function _drawBlush(ctx, S, intensity) {
  if (intensity <= 0) return;
  const cx = S * 0.5, cy = S * 0.48;
  const ry = S * 0.38;
  const eyeSpacing = S * 0.13;
  const blushY = cy + ry * 0.05;

  ctx.save();
  const blushL = ctx.createRadialGradient(cx - eyeSpacing * 1.5, blushY, 0, cx - eyeSpacing * 1.5, blushY, S * 0.1);
  blushL.addColorStop(0, `rgba(255,100,80,${intensity * 0.45})`);
  blushL.addColorStop(1, 'rgba(255,100,80,0)');
  ctx.fillStyle = blushL;
  ctx.beginPath();
  ctx.ellipse(cx - eyeSpacing * 1.5, blushY, S * 0.1, S * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  const blushR = ctx.createRadialGradient(cx + eyeSpacing * 1.5, blushY, 0, cx + eyeSpacing * 1.5, blushY, S * 0.1);
  blushR.addColorStop(0, `rgba(255,100,80,${intensity * 0.45})`);
  blushR.addColorStop(1, 'rgba(255,100,80,0)');
  ctx.fillStyle = blushR;
  ctx.beginPath();
  ctx.ellipse(cx + eyeSpacing * 1.5, blushY, S * 0.1, S * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── 階段 0：正常臉 ──────────────────────────────────
function _drawNormal(ctx, S, t) {
  _drawFaceBase(ctx, S, '#f5c8a0');
  _drawEyebrows(ctx, S, 0, false);
  const cx = S * 0.5, cy = S * 0.48, ry = S * 0.38;
  const eyeY = cy - ry * 0.18;
  const eyeSpacing = S * 0.13;
  _drawEye(ctx, S, cx - eyeSpacing, eyeY, 1.0, 0, null);
  _drawEye(ctx, S, cx + eyeSpacing, eyeY, 1.0, 0, null);
  _drawBlush(ctx, S, 0.3);
  _drawMouth(ctx, S, 0, 0.5);
}

// ── 階段 1：驚訝 ────────────────────────────────────
function _drawSurprise(ctx, S, t) {
  const pupil = 1.0 + t * 0.5;
  const veins = t * 0.4;
  _drawFaceBase(ctx, S, `rgb(${Math.floor(245 - t * 20)},${Math.floor(200 - t * 30)},${Math.floor(160 - t * 40)})`);
  _drawEyebrows(ctx, S, t * S * 0.03, false);
  const cx = S * 0.5, cy = S * 0.48, ry = S * 0.38;
  const eyeY = cy - ry * 0.18;
  const eyeSpacing = S * 0.13;
  _drawEye(ctx, S, cx - eyeSpacing, eyeY, pupil, veins, null);
  _drawEye(ctx, S, cx + eyeSpacing, eyeY, pupil, veins, null);
  _drawBlush(ctx, S, 0.3 + t * 0.4);
  _drawMouth(ctx, S, t * 0.5, 0.8);
}

// ── 階段 2：瘋狂（持續動畫）────────────────────────
function _drawCrazy(ctx, S, t, elapsed) {
  const time = elapsed / 1000;
  const pulse = 0.5 + 0.5 * Math.sin(time * 8);
  const pulse2 = 0.5 + 0.5 * Math.sin(time * 5 + 1);

  // 臉色：泛紅
  const r = Math.floor(240 + pulse * 15);
  const g = Math.floor(160 - pulse * 30);
  const b = Math.floor(120 - pulse * 40);
  _drawFaceBase(ctx, S, `rgb(${r},${g},${b})`);

  // 眉毛：皺眉但上揚（興奮）
  _drawEyebrows(ctx, S, S * 0.02 + pulse * S * 0.01, true);

  const cx = S * 0.5, cy = S * 0.48, ry = S * 0.38;
  const eyeY = cy - ry * 0.18;
  const eyeSpacing = S * 0.13;

  // 瞳孔：大幅擴張並脈動
  const pupilL = 1.5 + pulse * 0.4;
  const pupilR = 1.5 + pulse2 * 0.4;
  const veins = 0.7 + pulse * 0.3;

  _drawEye(ctx, S, cx - eyeSpacing, eyeY, pupilL, veins, `rgba(255,0,0,1)`);
  _drawEye(ctx, S, cx + eyeSpacing, eyeY, pupilR, veins, `rgba(255,0,0,1)`);

  // 臉紅
  _drawBlush(ctx, S, 0.7 + pulse * 0.3);

  // 嘴巴：大開笑
  _drawMouth(ctx, S, 0.85 + pulse * 0.15, 1.0);

  // 額頭血管
  _drawForeheadVeins(ctx, S, time, 0.6 + pulse * 0.4);

  // 汗珠
  _drawSweat(ctx, S, time);
}

// 額頭血管
function _drawForeheadVeins(ctx, S, time, intensity) {
  const cx = S * 0.5, cy = S * 0.48, ry = S * 0.38;
  ctx.save();
  ctx.strokeStyle = `rgba(180,0,0,${intensity * 0.7})`;
  ctx.lineWidth = 1.5;

  const veins = [
    { x: cx - S * 0.15, y: cy - ry * 0.7, dx: S * 0.08, dy: -S * 0.06 },
    { x: cx + S * 0.1,  y: cy - ry * 0.75, dx: -S * 0.06, dy: -S * 0.05 },
    { x: cx - S * 0.05, y: cy - ry * 0.8,  dx: S * 0.04, dy: -S * 0.08 },
  ];

  veins.forEach((v, i) => {
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + i * 2);
    ctx.globalAlpha = pulse * intensity;
    ctx.beginPath();
    ctx.moveTo(v.x, v.y);
    ctx.quadraticCurveTo(v.x + v.dx * 0.5, v.y + v.dy * 0.3, v.x + v.dx, v.y + v.dy);
    ctx.stroke();
    // 分叉
    ctx.beginPath();
    ctx.moveTo(v.x + v.dx * 0.6, v.y + v.dy * 0.5);
    ctx.lineTo(v.x + v.dx * 0.9, v.y + v.dy * 0.2);
    ctx.stroke();
  });

  ctx.globalAlpha = 1;
  ctx.restore();
}

// 汗珠
function _drawSweat(ctx, S, time) {
  const cx = S * 0.5, cy = S * 0.48, ry = S * 0.38;
  const drops = [
    { x: cx - S * 0.25, baseY: cy - ry * 0.5, speed: 0.8, phase: 0 },
    { x: cx + S * 0.22, baseY: cy - ry * 0.4, speed: 1.1, phase: 1.5 },
    { x: cx - S * 0.1,  baseY: cy - ry * 0.6, speed: 0.6, phase: 3 },
  ];

  ctx.save();
  drops.forEach(d => {
    const y = d.baseY + ((time * d.speed + d.phase) % 1.5) * S * 0.25;
    const alpha = 1 - ((time * d.speed + d.phase) % 1.5) / 1.5;
    ctx.fillStyle = `rgba(150,200,255,${alpha * 0.8})`;
    ctx.strokeStyle = `rgba(100,150,220,${alpha * 0.5})`;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(d.x, y, S * 0.012, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 水滴形狀
    ctx.beginPath();
    ctx.moveTo(d.x, y - S * 0.025);
    ctx.quadraticCurveTo(d.x + S * 0.015, y, d.x, y + S * 0.012);
    ctx.quadraticCurveTo(d.x - S * 0.015, y, d.x, y - S * 0.025);
    ctx.fillStyle = `rgba(150,200,255,${alpha * 0.5})`;
    ctx.fill();
  });
  ctx.restore();
}

// ── 血色閃光 ────────────────────────────────────────
function _bloodFlash() {
  const el = document.getElementById('lose-cinematic');
  const flash = document.createElement('div');
  flash.className = 'lc-blood-flash';
  el.appendChild(flash);
  setTimeout(() => flash.remove(), 300);
}

// ── 眼睛光暈（DOM 疊加） ────────────────────────────
function _addEyeGlows(canvas) {
  const rect = canvas.getBoundingClientRect();
  const S = canvas.width;
  const scaleX = rect.width / S;
  const scaleY = rect.height / S;

  const cx = S * 0.5, cy = S * 0.48, ry = S * 0.38;
  const eyeY = cy - ry * 0.18;
  const eyeSpacing = S * 0.13;
  const eyeR = S * 0.075;

  [[cx - eyeSpacing, eyeY], [cx + eyeSpacing, eyeY]].forEach(([ex, ey]) => {
    const glow = document.createElement('div');
    glow.className = 'lc-eye-glow';
    const size = eyeR * 2.5 * scaleX;
    glow.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${rect.left + ex * scaleX - size / 2}px;
      top: ${rect.top + ey * scaleY - size / 2}px;
    `;
    document.body.appendChild(glow);
    _eyeGlowEls.push(glow);
  });
}
