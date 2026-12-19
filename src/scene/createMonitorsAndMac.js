import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createContactShadow } from './realismHelpers.js';

function drawIpsVignette(ctx, w, h) {
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.36, w * 0.5, h * 0.5, w * 0.62);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

// Left Monitor: High-DPI 1600x900 VS Code IDE with real syntax-highlighted TypeScript, minimap & terminal
function createCodeMonitorController() {
  const W = 1600;
  const H = 900;

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = W;
  baseCanvas.height = H;
  const bCtx = baseCanvas.getContext('2d');

  // 1. Editor background & panels
  const bg = bCtx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b0e16');
  bg.addColorStop(1, '#0e131f');
  bCtx.fillStyle = bg;
  bCtx.fillRect(0, 0, W, H);

  // Activity bar & Explorer sidebar
  bCtx.fillStyle = '#07090f';
  bCtx.fillRect(0, 38, 56, H - 70);
  bCtx.fillStyle = '#090c14';
  bCtx.fillRect(56, 38, 254, H - 70);
  bCtx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  bCtx.lineWidth = 1;
  bCtx.strokeRect(56.5, 38.5, 254, H - 70);

  // Activity bar icons
  [72, 122, 172, 222].forEach((iy, idx) => {
    bCtx.strokeStyle = idx === 0 ? '#e2e8f0' : 'rgba(148, 163, 184, 0.42)';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(18, iy, 20, 18);
    if (idx === 0) {
      bCtx.fillStyle = '#38bdf8';
      bCtx.fillRect(0, iy - 6, 3, 30);
    }
  });

  // Title bar & tabs
  bCtx.fillStyle = '#07090f';
  bCtx.fillRect(0, 0, W, 38);
  ['#ef4444', '#f59e0b', '#10b981'].forEach((c, i) => {
    bCtx.fillStyle = c;
    bCtx.beginPath();
    bCtx.arc(22 + i * 20, 19, 5.5, 0, Math.PI * 2);
    bCtx.fill();
  });

  const tabs = [
    { name: 'assayOrchestrator.ts', active: true },
    { name: 'proteinGraph.tsx', active: false },
    { name: 'agentMemory.ts', active: false },
  ];
  let tabX = 310;
  tabs.forEach((t) => {
    const tw = 216;
    bCtx.fillStyle = t.active ? '#0d111c' : '#080b12';
    bCtx.fillRect(tabX, 0, tw, 38);
    if (t.active) {
      bCtx.fillStyle = '#38bdf8';
      bCtx.fillRect(tabX, 0, tw, 2.5);
    }
    bCtx.fillStyle = '#38bdf8';
    bCtx.font = 'bold 12px monospace';
    bCtx.fillText('TS', tabX + 16, 24);
    bCtx.fillStyle = t.active ? '#f1f5f9' : '#64748b';
    bCtx.font = '13.5px Consolas, monospace';
    bCtx.fillText(t.name, tabX + 40, 24);
    tabX += tw + 2;
  });

  // Explorer file tree
  bCtx.fillStyle = '#64748b';
  bCtx.font = 'bold 11.5px sans-serif';
  bCtx.fillText('EXPLORER · BIO-PLATFORM', 76, 66);

  const tree = [
    { indent: 0, dir: true, label: '▾ src' },
    { indent: 1, dir: true, label: '▾ agents' },
    { indent: 2, active: true, ext: 'TS', col: '#38bdf8', label: 'assayOrchestrator.ts' },
    { indent: 2, ext: 'TS', col: '#38bdf8', label: 'agentMemory.ts' },
    { indent: 2, ext: 'TS', col: '#38bdf8', label: 'toolRunner.ts' },
    { indent: 1, dir: true, label: '▾ pipelines' },
    { indent: 2, ext: 'PY', col: '#fbbf24', label: 'foldInference.py' },
    { indent: 2, ext: 'TS', col: '#38bdf8', label: 'sequenceStream.ts' },
    { indent: 1, dir: true, label: '▾ components' },
    { indent: 2, ext: 'TSX', col: '#60a5fa', label: 'proteinGraph.tsx' },
    { indent: 2, ext: 'TSX', col: '#60a5fa', label: 'PlateHeatmap.tsx' },
    { indent: 0, ext: 'JSON', col: '#34d399', label: 'tsconfig.json' },
  ];

  tree.forEach((item, i) => {
    const fy = 96 + i * 29;
    if (item.active) {
      bCtx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      bCtx.fillRect(56, fy - 17, 254, 26);
    }
    const fx = 76 + item.indent * 18;
    if (item.dir) {
      bCtx.fillStyle = '#94a3b8';
      bCtx.font = '600 13px Consolas, monospace';
      bCtx.fillText(item.label, fx, fy);
    } else {
      bCtx.fillStyle = item.col;
      bCtx.font = 'bold 10.5px Consolas, monospace';
      bCtx.fillText(item.ext, fx, fy);
      bCtx.fillStyle = item.active ? '#f8fafc' : '#94a3b8';
      bCtx.font = '13px Consolas, monospace';
      bCtx.fillText(item.label, fx + 32, fy);
    }
  });

  // 2. Real Syntax-Highlighted Code Lines
  const kw = '#c084fc';
  const fn = '#60a5fa';
  const tp = '#38bdf8';
  const st = '#34d399';
  const vr = '#e2e8f0';
  const op = '#94a3b8';
  const cm = '#526077';
  const nm = '#fbbf24';

  const codeLines = [
    [[kw, 'import '], [op, '{ '], [tp, 'SequenceBatch'], [op, ', '], [tp, 'AssaySignal'], [op, ' } '], [kw, 'from '], [st, "'@bio/domain'"], [op, ';']],
    [[kw, 'import '], [op, '{ '], [fn, 'runAgentStep'], [op, ', '], [fn, 'embedMotifs'], [op, ' } '], [kw, 'from '], [st, "'./toolRunner'"], [op, ';']],
    [],
    [[cm, '// Stream high-throughput assay reads through hybrid motif + LLM evaluator']],
    [[kw, 'export async function '], [fn, 'evaluateAssayBatch'], [op, '(']],
    [[vr, '  batch'], [op, ': '], [tp, 'SequenceBatch'], [op, ',']],
    [[vr, '  signal'], [op, ': '], [tp, 'AbortSignal']],
    [[op, '): '], [tp, 'Promise'], [op, '<'], [tp, 'AssaySignal'], [op, '[]> {']],
    [[kw, '  const '], [vr, 'vectors '], [op, '= '], [kw, 'await '], [fn, 'embedMotifs'], [op, '('], [vr, 'batch.reads'], [op, ', { '], [vr, 'window'], [op, ': '], [nm, '256'], [op, ' });']],
    [[kw, '  const '], [vr, 'ranked '], [op, '= '], [vr, 'vectors'], [op, '.'], [fn, 'filter'], [op, '(('], [vr, 'v'], [op, ') => '], [vr, 'v.confidence '], [op, '>= '], [nm, '0.94'], [op, ');']],
    [],
    [[kw, '  const '], [vr, 'synthesis '], [op, '= '], [kw, 'await '], [fn, 'runAgentStep'], [op, '({']],
    [[vr, '    model'], [op, ': '], [st, "'bio-agent-v4'"], [op, ',']],
    [[vr, '    candidates'], [op, ': '], [vr, 'ranked'], [op, ',']],
    [[vr, '    temperature'], [op, ': '], [nm, '0.15'], [op, ',']],
    [[vr, '    signal'], [op, ',']],
    [[op, '  });']],
    [],
    [[kw, '  return '], [vr, 'synthesis.predictions'], [op, '.'], [fn, 'map'], [op, '(('], [vr, 'entry'], [op, ') => ({']],
    [[vr, '    locusId'], [op, ': '], [vr, 'entry.id'], [op, ',']],
    [[vr, '    deltaStability'], [op, ': '], [vr, 'entry.ddG'], [op, ',']],
    [[vr, '    verified'], [op, ': '], [vr, 'entry.pLDDT '], [op, '> '], [nm, '88.5'], [op, ',']],
    [[op, '  }));']],
    [[op, '}']],
  ];

  // Active line highlight (line 19)
  const activeLineIdx = 18;
  bCtx.fillStyle = 'rgba(56, 189, 248, 0.065)';
  bCtx.fillRect(311, 68 + activeLineIdx * 24 - 16, W - 430, 24);

  let cursorX = 385;
  const cursorY = 68 + activeLineIdx * 24 - 15;

  codeLines.forEach((tokens, idx) => {
    const y = 68 + idx * 24;
    bCtx.fillStyle = idx === activeLineIdx ? '#cbd5e1' : 'rgba(100, 116, 139, 0.45)';
    bCtx.font = '13.5px Consolas, monospace';
    bCtx.fillText(String(idx + 1).padStart(2, ' '), 328, y);

    let x = 374;
    bCtx.font = '14.5px Consolas, "Courier New", monospace';
    tokens.forEach(([col, text]) => {
      bCtx.fillStyle = col;
      bCtx.fillText(text, x, y);
      const w = bCtx.measureText(text).width;
      // Also paint crisp right-hand minimap ticks!
      bCtx.fillStyle = col;
      bCtx.globalAlpha = 0.42;
      bCtx.fillRect(W - 108 + (x - 374) * 0.12, 54 + idx * 7, Math.max(4, w * 0.11), 3);
      bCtx.globalAlpha = 1.0;
      x += w;
    });
    if (idx === activeLineIdx) cursorX = x + 2;
  });

  // Minimap viewport box
  bCtx.fillStyle = 'rgba(148, 163, 184, 0.07)';
  bCtx.fillRect(W - 116, 46, 108, 185);

  // 3. Integrated Bottom Terminal Pane
  const termY = 674;
  bCtx.fillStyle = '#080b12';
  bCtx.fillRect(311, termY, W - 311, H - termY - 32);
  bCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  bCtx.beginPath();
  bCtx.moveTo(311, termY);
  bCtx.lineTo(W, termY);
  bCtx.stroke();

  bCtx.font = 'bold 11.5px sans-serif';
  bCtx.fillStyle = '#e2e8f0';
  bCtx.fillText('TERMINAL', 334, termY + 24);
  bCtx.fillStyle = '#64748b';
  bCtx.fillText('PROBLEMS  0      OUTPUT      DEBUG CONSOLE', 422, termY + 24);

  const termLines = [
    ['#34d399', '➜  bio-platform ', '#38bdf8', 'git:(main) ', '#e2e8f0', 'pnpm test assayOrchestrator'],
    ['#94a3b8', ' ✓ src/agents/assayOrchestrator.test.ts (14 tests) 92ms'],
    ['#94a3b8', ' ✓ src/pipelines/sequenceStream.test.ts (28 tests) 114ms'],
    ['#34d399', ' Test Files  2 passed (2)   ·   Tests  42 passed (42)   ·   Duration  206ms'],
  ];
  bCtx.font = '13.5px Consolas, monospace';
  termLines.forEach((parts, ti) => {
    let tx = 334;
    const ty = termY + 58 + ti * 25;
    for (let p = 0; p < parts.length; p += 2) {
      bCtx.fillStyle = parts[p];
      bCtx.fillText(parts[p + 1], tx, ty);
      tx += bCtx.measureText(parts[p + 1]).width;
    }
  });

  // 4. Bottom Status Bar
  bCtx.fillStyle = '#0f172a';
  bCtx.fillRect(0, H - 32, W, 32);
  bCtx.fillStyle = '#0284c7';
  bCtx.fillRect(0, H - 32, 118, 32);
  bCtx.fillStyle = '#f8fafc';
  bCtx.font = 'bold 12.5px Consolas, monospace';
  bCtx.fillText('⎇ main*', 24, H - 11);
  bCtx.fillStyle = '#94a3b8';
  bCtx.font = '12.5px Consolas, monospace';
  bCtx.fillText('0 errors · 0 warnings     Ln 19, Col 58     UTF-8     TypeScript 5.8', 144, H - 11);

  drawIpsVignette(bCtx, W, H);

  // Live output canvas (only blits cached baseCanvas when cursor blink toggles!)
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let lastBlink = null;
  const draw = (elapsed = 0) => {
    const blink = Math.sin(elapsed * 5.2) > 0;
    if (blink === lastBlink) return;
    lastBlink = blink;

    ctx.drawImage(baseCanvas, 0, 0);
    if (blink) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cursorX, cursorY, 2.5, 19);
    }
    texture.needsUpdate = true;
  };

  draw(0);
  return { texture, draw };
}

// Helper: Rich Synthwave / Midnight Lofi Illustrated Album Cover
function drawAlbumCover(ctx, x, y, size, r = 10) {
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, size, size, r);
  else ctx.rect(x, y, size, size);
  ctx.clip();

  const sky = ctx.createLinearGradient(x, y, x, y + size);
  sky.addColorStop(0, '#090d1f');
  sky.addColorStop(0.48, '#2d1646');
  sky.addColorStop(0.75, '#9d2b5b');
  sky.addColorStop(1, '#0c1021');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, size, size);

  // Glowing segmented synthwave sunset disc
  const cx = x + size * 0.5;
  const cy = y + size * 0.52;
  const sunR = size * 0.27;
  const sunG = ctx.createLinearGradient(cx, cy - sunR, cx, cy + sunR);
  sunG.addColorStop(0, '#fde047');
  sunG.addColorStop(0.5, '#fb7185');
  sunG.addColorStop(1, '#c026d3');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal retro sunset scan cutouts
  ctx.fillStyle = '#311548';
  for (let s = 0; s < 5; s++) {
    const sy = cy + sunR * 0.08 + s * (sunR * 0.19);
    ctx.fillRect(cx - sunR - 2, sy, sunR * 2 + 4, 1.5 + s * 0.8);
  }

  // Dark mountain silhouette ridge
  ctx.fillStyle = '#090b16';
  ctx.beginPath();
  ctx.moveTo(x, y + size);
  ctx.lineTo(x, y + size * 0.68);
  ctx.lineTo(x + size * 0.22, y + size * 0.54);
  ctx.lineTo(x + size * 0.44, y + size * 0.66);
  ctx.lineTo(x + size * 0.71, y + size * 0.5);
  ctx.lineTo(x + size, y + size * 0.65);
  ctx.lineTo(x + size, y + size);
  ctx.closePath();
  ctx.fill();

  // Subtle cyan perspective grid floor
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1;
  const hz = y + size * 0.72;
  for (let g = -4; g <= 4; g++) {
    ctx.beginPath();
    ctx.moveTo(cx + g * (size * 0.05), hz);
    ctx.lineTo(cx + g * (size * 0.26), y + size);
    ctx.stroke();
  }
  for (let hLine = 1; hLine <= 4; hLine++) {
    const ly = hz + Math.pow(hLine / 4, 1.6) * (size * 0.28);
    ctx.beginPath();
    ctx.moveTo(x, ly);
    ctx.lineTo(x + size, ly);
    ctx.stroke();
  }
  ctx.restore();
}

// Right Monitor: High-DPI 1600x900 Dark Spotify Desktop App UI with real typography & artwork
function createSpotifyMonitorController() {
  const W = 1600;
  const H = 900;

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = W;
  baseCanvas.height = H;
  const bCtx = baseCanvas.getContext('2d');

  const rRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  };

  bCtx.fillStyle = '#000000';
  bCtx.fillRect(0, 0, W, H);

  // 1. Left Library Sidebar
  bCtx.fillStyle = '#121212';
  rRect(bCtx, 14, 14, 356, 766, 12);
  bCtx.fill();

  bCtx.fillStyle = '#b3b3b3';
  bCtx.font = 'bold 18px "Segoe UI", sans-serif';
  bCtx.fillText('Your Library', 38, 56);

  const playlists = [
    { name: 'Late Night Focus', sub: 'Playlist · 48 songs', c1: '#3b82f6', c2: '#ec4899', active: true },
    { name: 'Nolan Soundtracks', sub: 'Playlist · Hans Zimmer, Ludwig...', c1: '#0f172a', c2: '#d97706' },
    { name: 'Hawkins 1984 Synth', sub: 'Album · Kyle Dixon & Michael Stein', c1: '#450a0a', c2: '#ef4444' },
    { name: 'Grizzly Hills & Azeroth', sub: 'Playlist · Ambient Orchestral', c1: '#064e3b', c2: '#10b981' },
    { name: 'Night City Radio', sub: 'Playlist · Cyberpunk 2077 OST', c1: '#ca8a04', c2: '#0ea5e9' },
    { name: 'Rainy Lofi Coding', sub: 'Playlist · Instrumental Beats', c1: '#312e81', c2: '#8b5cf6' },
    { name: 'Deep Work Minimal', sub: 'Playlist · Nils Frahm, Ólafur...', c1: '#1f2937', c2: '#64748b' },
  ];

  playlists.forEach((pl, i) => {
    const py = 92 + i * 86;
    if (pl.active) {
      bCtx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      rRect(bCtx, 24, py - 10, 336, 76, 8);
      bCtx.fill();
      drawAlbumCover(bCtx, 36, py, 56, 6);
    } else {
      const g = bCtx.createLinearGradient(36, py, 92, py + 56);
      g.addColorStop(0, pl.c1);
      g.addColorStop(1, pl.c2);
      bCtx.fillStyle = g;
      rRect(bCtx, 36, py, 56, 56, 6);
      bCtx.fill();
    }

    bCtx.fillStyle = pl.active ? '#1ed760' : '#f4f4f5';
    bCtx.font = '600 15.5px "Segoe UI", sans-serif';
    bCtx.fillText(pl.name, 108, py + 23);

    bCtx.fillStyle = '#a1a1aa';
    bCtx.font = '13px "Segoe UI", sans-serif';
    bCtx.fillText(pl.sub, 108, py + 45);
  });

  // 2. Main Playlist View Pane
  const mainGrad = bCtx.createLinearGradient(384, 14, 384, 480);
  mainGrad.addColorStop(0, '#271c4a');
  mainGrad.addColorStop(0.58, '#151621');
  mainGrad.addColorStop(1, '#121212');
  bCtx.fillStyle = mainGrad;
  rRect(bCtx, 384, 14, 1202, 766, 12);
  bCtx.fill();

  drawAlbumCover(bCtx, 424, 54, 196, 10);

  bCtx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  bCtx.font = '600 13px "Segoe UI", sans-serif';
  bCtx.fillText('PUBLIC PLAYLIST', 648, 108);

  bCtx.fillStyle = '#ffffff';
  bCtx.font = 'bold 54px "Segoe UI", sans-serif';
  bCtx.fillText('Late Night Focus', 645, 172);

  bCtx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  bCtx.font = '15px "Segoe UI", sans-serif';
  bCtx.fillText('Analog synthwave, film scores & midnight lofi for deep architecture sessions.', 648, 208);
  bCtx.fillStyle = '#e4e4e7';
  bCtx.font = '600 14px "Segoe UI", sans-serif';
  bCtx.fillText('João  ·  48 songs, 2 hr 54 min', 648, 236);

  // Green Play Circle Button
  bCtx.fillStyle = '#1ed760';
  bCtx.beginPath();
  bCtx.arc(458, 304, 30, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.fillStyle = '#000000';
  bCtx.beginPath();
  bCtx.moveTo(451, 291);
  bCtx.lineTo(471, 304);
  bCtx.lineTo(451, 317);
  bCtx.closePath();
  bCtx.fill();

  // Column Header
  bCtx.fillStyle = '#a1a1aa';
  bCtx.font = '600 12.5px "Segoe UI", sans-serif';
  bCtx.fillText('#', 442, 366);
  bCtx.fillText('TITLE', 490, 366);
  bCtx.fillText('ALBUM', 1020, 366);
  bCtx.fillText('TIME', 1485, 366);
  bCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  bCtx.beginPath();
  bCtx.moveTo(424, 380);
  bCtx.lineTo(1546, 380);
  bCtx.stroke();

  const tracks = [
    { title: 'Cornfield Chase', artist: 'Hans Zimmer', album: 'Interstellar (Original Motion Picture Soundtrack)', dur: '2:06' },
    { title: 'Kids', artist: 'Kyle Dixon & Michael Stein', album: 'Stranger Things, Vol. 1', dur: '2:38', active: true },
    { title: 'Grizzly Hills', artist: 'Russell Brower', album: 'World of Warcraft: Wrath of the Lich King', dur: '4:30' },
    { title: 'Never Fade Away (Instrumental)', artist: 'P.T. Adamczyk', album: 'Cyberpunk 2077 Original Score', dur: '3:10' },
    { title: 'Time', artist: 'Hans Zimmer', album: 'Inception (Music from the Motion Picture)', dur: '4:35' },
    { title: 'Snowfall Study', artist: 'Øneheart, Kupla', album: 'Midnight Lofi Tapes', dur: '2:54' },
  ];

  tracks.forEach((tr, idx) => {
    const ty = 420 + idx * 58;
    if (tr.active) {
      bCtx.fillStyle = 'rgba(255, 255, 255, 0.075)';
      rRect(bCtx, 420, ty - 26, 1130, 50, 8);
      bCtx.fill();
    } else {
      bCtx.fillStyle = '#a1a1aa';
      bCtx.font = '15px Consolas, monospace';
      bCtx.fillText(String(idx + 1), 440, ty + 5);
    }

    bCtx.fillStyle = tr.active ? '#1ed760' : '#f4f4f5';
    bCtx.font = '600 16px "Segoe UI", sans-serif';
    bCtx.fillText(tr.title, 490, ty - 3);

    bCtx.fillStyle = '#a1a1aa';
    bCtx.font = '13.5px "Segoe UI", sans-serif';
    bCtx.fillText(tr.artist, 490, ty + 16);

    bCtx.fillStyle = '#a1a1aa';
    bCtx.font = '14.5px "Segoe UI", sans-serif';
    bCtx.fillText(tr.album, 1020, ty + 5);

    bCtx.font = '14px Consolas, monospace';
    bCtx.fillText(tr.dur, 1485, ty + 5);
  });

  // 3. Bottom Now-Playing Transport Bar
  bCtx.fillStyle = '#09090b';
  bCtx.fillRect(0, 792, W, 108);
  drawAlbumCover(bCtx, 24, 812, 68, 8);

  bCtx.fillStyle = '#ffffff';
  bCtx.font = '600 15.5px "Segoe UI", sans-serif';
  bCtx.fillText('Kids', 110, 842);
  bCtx.fillStyle = '#a1a1aa';
  bCtx.font = '13px "Segoe UI", sans-serif';
  bCtx.fillText('Kyle Dixon & Michael Stein', 110, 864);

  // Center Transport Play Circle + Prev/Next Chevrons + Volume Bar
  bCtx.fillStyle = '#ffffff';
  bCtx.beginPath();
  bCtx.arc(W * 0.5, 828, 18, 0, Math.PI * 2);
  bCtx.fill();

  bCtx.fillStyle = '#a1a1aa';
  bCtx.font = '16px sans-serif';
  bCtx.fillText('⏮', W * 0.5 - 58, 834);
  bCtx.fillText('⏭', W * 0.5 + 42, 834);

  // Scrubber background
  bCtx.fillStyle = '#27272a';
  rRect(bCtx, 510, 864, 580, 5, 2.5);
  bCtx.fill();

  // Right volume slider
  bCtx.fillStyle = '#27272a';
  rRect(bCtx, 1390, 844, 140, 5, 2.5);
  bCtx.fill();
  bCtx.fillStyle = '#e4e4e7';
  rRect(bCtx, 1390, 844, 96, 5, 2.5);
  bCtx.fill();

  drawIpsVignette(bCtx, W, H);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let initialized = false;
  let lastPlaying = null;

  const draw = (elapsed = 0, audioPlaying = false) => {
    if (initialized && !audioPlaying && lastPlaying === false) return;
    initialized = true;
    lastPlaying = audioPlaying;

    ctx.drawImage(baseCanvas, 0, 0);

    // Active row (#2: y = 478) number or live animated green EQ bars
    const activeY = 420 + 1 * 58;
    if (audioPlaying) {
      ctx.fillStyle = '#1ed760';
      for (let b = 0; b < 4; b++) {
        const bh = 6 + Math.floor(15 * Math.abs(Math.sin(elapsed * 4.8 + b * 1.15)));
        ctx.fillRect(436 + b * 5.5, activeY + 9 - bh, 3.8, bh);
      }
      // Pause bars inside center transport button
      ctx.fillStyle = '#000000';
      ctx.fillRect(W * 0.5 - 6, 821, 4, 14);
      ctx.fillRect(W * 0.5 + 2, 821, 4, 14);
    } else {
      ctx.fillStyle = '#1ed760';
      ctx.font = 'bold 15px Consolas, monospace';
      ctx.fillText('2', 440, activeY + 5);
      // Play triangle inside center transport button
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 4, 820);
      ctx.lineTo(W * 0.5 + 7, 828);
      ctx.lineTo(W * 0.5 - 4, 836);
      ctx.closePath();
      ctx.fill();
    }

    const prog = audioPlaying ? 0.35 + ((elapsed * 0.015) % 0.55) : 0.42;
    ctx.fillStyle = '#1ed760';
    rRect(ctx, 510, 864, 580 * prog, 5, 2.5);
    ctx.fill();

    ctx.fillStyle = '#71717a';
    ctx.font = '12px Consolas, monospace';
    const secTotal = Math.floor(158 * prog);
    const mins = Math.floor(secTotal / 60);
    const secs = String(secTotal % 60).padStart(2, '0');
    ctx.fillText(`${mins}:${secs}`, 466, 871);
    ctx.fillText('2:38', 1104, 871);

    texture.needsUpdate = true;
  };

  draw(0, false);
  return { texture, draw };
}

function buildMonitorMesh({ screenTexture, metalRoughness }) {
  const monGroup = new THREE.Group();

  const bezelMat = new THREE.MeshStandardMaterial({
    color: '#111319',
    roughness: 0.42,
    metalness: 0.45,
  });
  const standCastMetalMat = new THREE.MeshPhysicalMaterial({
    color: '#1c1f26',
    roughnessMap: metalRoughness,
    roughness: 0.36,
    metalness: 0.78,
    clearcoat: 0.08,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: '#0b0d11',
    roughness: 0.75,
  });

  // 27" Slim-Bezel Panel (center at local y=0, bottom chin at y=-0.178, deskpad at y=-0.3058)
  const panelChassis = new THREE.Mesh(
    new RoundedBoxGeometry(0.612, 0.356, 0.02, 4, 0.005),
    bezelMat
  );
  panelChassis.castShadow = true;
  monGroup.add(panelChassis);

  // Subtle curved rear electronics housing bump (like real Dell / LG 27" IPS monitors!)
  const rearHousing = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.22, 0.018, 4, 0.006),
    bezelMat
  );
  rearHousing.position.set(0, -0.01, -0.014);
  rearHousing.castShadow = true;
  monGroup.add(rearHousing);

  const chin = new THREE.Mesh(
    new RoundedBoxGeometry(0.612, 0.015, 0.022, 2, 0.0025),
    bezelMat
  );
  chin.position.set(0, -0.171, 0.001);
  monGroup.add(chin);

  const powerDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0014, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#cbd5e1' })
  );
  powerDot.position.set(0.265, -0.171, 0.0125);
  monGroup.add(powerDot);

  // Philips Hue Play Light Bar mounted horizontally on rear housing
  const hueBar = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.034, 0.026, 3, 0.006),
    bezelMat
  );
  hueBar.position.set(0, 0.055, -0.026);
  monGroup.add(hueBar);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.594, 0.334),
    new THREE.MeshBasicMaterial({ map: screenTexture })
  );
  screenMesh.position.set(0, 0.004, 0.0104);
  screenMesh.userData.isMonitorScreen = true;
  monGroup.add(screenMesh);

  // Satin anti-glare IPS panel optical coating catching faint oblique ambient sheen
  const screenGlaze = new THREE.Mesh(
    new THREE.PlaneGeometry(0.594, 0.334),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.036,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.26,
      depthWrite: false,
    })
  );
  screenGlaze.position.set(0, 0.004, 0.0108);
  monGroup.add(screenGlaze);

  // =========================================================================
  // IRL DIE-CAST ERGONOMIC MONITOR STAND (LG UltraGear / Dell S27 Style)
  //   - Quick-release VESA tilt head at rear bay
  //   - Angled rectangular aero riser spine with open cable-management hole!
  //   - Low-profile die-cast V-wing metal base resting flat on the deskpad!
  // =========================================================================
  const standGroup = new THREE.Group();
  const deskLocalY = -0.3058; // Exact height of deskpad relative to monitor center (1.05 - 0.7442)

  // 1. VESA Quick-Release Tilt Carriage behind center of panel
  const vesaHead = new THREE.Mesh(
    new RoundedBoxGeometry(0.104, 0.104, 0.016, 3, 0.004),
    standCastMetalMat
  );
  vesaHead.position.set(0, -0.01, -0.026);
  standGroup.add(vesaHead);

  const tiltHinge = new THREE.Mesh(
    new RoundedBoxGeometry(0.052, 0.038, 0.044, 3, 0.005),
    standCastMetalMat
  );
  tiltHinge.position.set(0, -0.01, -0.048);
  standGroup.add(tiltHinge);

  // 2. Sculpted Rectangular Aero Riser Neck with Open Cable-Pass-Through Cutout!
  //    Upper solid column (y from -0.18 up to +0.02)
  const neckZ = -0.068;
  const upperNeck = new THREE.Mesh(
    new RoundedBoxGeometry(0.054, 0.21, 0.026, 3, 0.005),
    standCastMetalMat
  );
  upperNeck.position.set(0, -0.082, neckZ);
  upperNeck.castShadow = true;
  standGroup.add(upperNeck);

  //    Open Cable-Management Window Zone (y from -0.255 to -0.185): left & right vertical pillars framing the hole!
  [-0.0185, 0.0185].forEach((px) => {
    const holePillar = new THREE.Mesh(
      new RoundedBoxGeometry(0.017, 0.075, 0.026, 2, 0.004),
      standCastMetalMat
    );
    holePillar.position.set(px, -0.22, neckZ);
    holePillar.castShadow = true;
    standGroup.add(holePillar);
  });

  //    Lower solid neck collar (y from deskLocalY + 0.008 up to -0.255)
  const lowerNeck = new THREE.Mesh(
    new RoundedBoxGeometry(0.058, 0.052, 0.03, 3, 0.005),
    standCastMetalMat
  );
  lowerNeck.position.set(0, deskLocalY + 0.03, neckZ - 0.002);
  lowerNeck.castShadow = true;
  standGroup.add(lowerNeck);

  // 3. Sleek Low-Profile Die-Cast V-Wing Desk Base (Resting flat on deskpad!)
  const standHubAo = createContactShadow({
    width: 0.24,
    depth: 0.21,
    opacity: 0.44,
    roundness: 0.48,
    y: deskLocalY + 0.0004,
  });
  standHubAo.position.z = neckZ + 0.035;
  standGroup.add(standHubAo);

  const baseHub = new THREE.Mesh(
    new RoundedBoxGeometry(0.074, 0.009, 0.068, 3, 0.003),
    standCastMetalMat
  );
  baseHub.position.set(0, deskLocalY + 0.0045, neckZ - 0.004);
  baseHub.castShadow = true;
  baseHub.receiveShadow = true;
  standGroup.add(baseHub);

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(
      new RoundedBoxGeometry(0.032, 0.0075, 0.162, 3, 0.0028),
      standCastMetalMat
    );
    const ang = side * 0.66;
    wing.rotation.y = ang;
    wing.position.set(
      side * 0.058,
      deskLocalY + 0.0038,
      neckZ + 0.054
    );
    wing.castShadow = true;
    wing.receiveShadow = true;
    standGroup.add(wing);
  });

  // 4. Tidy DisplayPort & Power Cables routing down from panel through the neck hole!
  [-0.005, 0.005].forEach((cx) => {
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 2.2, -0.09, -0.024),
      new THREE.Vector3(cx, -0.16, -0.045),
      new THREE.Vector3(cx, -0.225, neckZ),       // Threads right through the cable cutout hole!
      new THREE.Vector3(cx * 1.4, deskLocalY + 0.015, neckZ - 0.055),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 20, 0.0024, 8, false),
      cableMat
    );
    standGroup.add(cable);
  });

  monGroup.add(standGroup);

  return { monGroup, screenMesh };
}

export function createMonitorsAndMac({ metalRoughness } = {}) {
  const group = new THREE.Group();
  const clickableScreens = [];

  // --- 1. Dual 27" Monitors Turned Slightly to the Center ---
  const leftCtrl = createCodeMonitorController();
  const rightCtrl = createSpotifyMonitorController();

  const leftMon = buildMonitorMesh({
    screenTexture: leftCtrl.texture,
    metalRoughness,
  });
  leftMon.monGroup.position.set(-0.314, 1.05, -0.175);
  leftMon.monGroup.rotation.y = 0.215;
  leftMon.screenMesh.userData.screenRole = 'code';
  clickableScreens.push(leftMon.screenMesh);
  group.add(leftMon.monGroup);

  const rightMon = buildMonitorMesh({
    screenTexture: rightCtrl.texture,
    metalRoughness,
  });
  rightMon.monGroup.position.set(0.314, 1.05, -0.175);
  rightMon.monGroup.rotation.y = -0.215;
  rightMon.screenMesh.userData.screenRole = 'spotify';
  clickableScreens.push(rightMon.screenMesh);
  group.add(rightMon.monGroup);

  const screenBounce = new THREE.PointLight('#7da2ce', 0.68, 1.35, 1.5);
  screenBounce.position.set(0, 1.0, 0.02);
  group.add(screenBounce);

  // --- 2. On the Left: CLOSED Space-Grey MacBook Pro ---
  const closedMac = new THREE.Group();
  closedMac.position.set(-0.565, 0.7442, 0.05);
  closedMac.rotation.y = 0.14;

  // Tight ambient-occlusion shadow directly beneath the unibody chassis & rubber feet
  closedMac.add(
    createContactShadow({
      width: 0.332,
      depth: 0.24,
      opacity: 0.62,
      roundness: 0.16,
      y: 0.00035,
    })
  );

  const spaceGreyMat = new THREE.MeshPhysicalMaterial({
    color: '#787d87',
    metalness: 0.88,
    roughnessMap: metalRoughness,
    roughness: 0.26,
    clearcoat: 0.12,
    clearcoatRoughness: 0.3,
  });
  const seamDarkMat = new THREE.MeshStandardMaterial({
    color: '#111318',
    roughness: 0.75,
  });

  // Rubber feet
  [
    [-0.122, -0.078],
    [0.122, -0.078],
    [-0.122, 0.078],
    [0.122, 0.078],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.002, 16),
      seamDarkMat
    );
    foot.position.set(fx, 0.001, fz);
    closedMac.add(foot);
  });

  // Lower Unibody Base (0.312m x 0.0086m x 0.221m)
  const lowerHalf = new THREE.Mesh(
    new RoundedBoxGeometry(0.312, 0.0086, 0.221, 5, 0.0032),
    spaceGreyMat
  );
  lowerHalf.position.y = 0.0062;
  lowerHalf.castShadow = true;
  lowerHalf.receiveShadow = true;
  closedMac.add(lowerHalf);

  // Thin dark recessed lid-closure gasket seam around perimeter
  const gasketSeam = new THREE.Mesh(
    new RoundedBoxGeometry(0.3105, 0.0012, 0.2195, 3, 0.002),
    seamDarkMat
  );
  gasketSeam.position.y = 0.0108;
  closedMac.add(gasketSeam);

  // Closed Upper Display Lid resting shut on top (0.312m x 0.0066m x 0.221m)
  const closedLid = new THREE.Mesh(
    new RoundedBoxGeometry(0.312, 0.0066, 0.221, 5, 0.0028),
    spaceGreyMat
  );
  closedLid.position.y = 0.0144;
  closedLid.castShadow = true;
  closedLid.receiveShadow = true;
  closedMac.add(closedLid);

  // Front thumb-open scoop notch centered on front edge (+Z)
  const thumbNotch = new THREE.Mesh(
    new RoundedBoxGeometry(0.046, 0.0025, 0.004, 2, 0.001),
    seamDarkMat
  );
  thumbNotch.position.set(0, 0.0098, 0.1092);
  closedMac.add(thumbNotch);

  // Side USB-C / Thunderbolt & MagSafe port recesses along right & left flanks
  [-0.068, -0.045, -0.025].forEach((pz, idx) => {
    const port = new THREE.Mesh(
      new RoundedBoxGeometry(0.002, 0.0026, idx === 0 ? 0.013 : 0.0085, 2, 0.0006),
      seamDarkMat
    );
    port.position.set(0.1555, 0.0064, pz);
    closedMac.add(port);
  });

  // Glossy dark specular Apple-style emblem flush on center of closed lid
  const lidEmblem = new THREE.Mesh(
    new THREE.CircleGeometry(0.018, 32),
    new THREE.MeshPhysicalMaterial({
      color: '#2c3038',
      metalness: 0.96,
      roughness: 0.06,
      clearcoat: 1.0,
    })
  );
  lidEmblem.rotation.x = -Math.PI / 2;
  lidEmblem.position.set(0, 0.0178, 0);
  closedMac.add(lidEmblem);

  group.add(closedMac);

  let lastDraw = -1;
  const update = (elapsed, audioPlaying) => {
    if (elapsed - lastDraw > 0.07) {
      lastDraw = elapsed;
      leftCtrl.draw(elapsed);
      rightCtrl.draw(elapsed, audioPlaying);
    }
  };

  return { group, clickableScreens, update };
}
