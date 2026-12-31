// 홈페이지를 돌아다니는 펫. 노트북 위에 앉고, 뒤에 숨었다가 얼굴을 내민다.
// 상태 하나가 제너레이터 하나다. 한 프레임마다 한 걸음씩 진행하고, 끝나면 next()가 다음 상태를 고른다.
{
  const CW = 192, CH = 208, FOOT = 201;               // 시트 한 칸의 크기와 발바닥 높이
  const ROW = { idle: 0, right: 1, left: 2, wave: 3, jump: 4, shy: 5, wait: 6, think: 7, review: 8 };
  const PLAY = { wave: [170, 150, 190, 150, 190, 150, 170], shy: [160, 160, 200, 260, 900, 320, 260, 200], wait: [220, 220, 320, 420, 320, 260], think: [320, 460, 460, 520, 460, 320], review: [260, 300, 460, 380, 620, 320] };
  const CELLS = { wave: [0, 1, 2, 1, 2, 3, 0] };       // 손은 두 번 흔든다
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
  const pickOne = list => { let r = Math.random() * list.reduce((n, c) => n + c[1], 0); for (const c of list) if ((r -= c[1]) < 0) return c[0]; return list[0][0]; };

  // ── 화면에 놓기 ──
  const room = document.createElement('div'); room.className = 'pet-room';
  room.innerHTML = '<i class="pet-shade"></i><div class="pet"><canvas width="192" height="208" aria-hidden="true"></canvas><canvas width="864" height="624" aria-hidden="true"></canvas><button type="button" data-say="Say hi" aria-label="Say hi to the little Jaeeun walking around this page"></button></div>';
  const [shade, el] = room.children, cv = el.firstChild, glass = el.children[1], hit = el.lastChild, ctx = cv.getContext('2d', { willReadFrequently: true });
  const sheet = new Image(), sit = new Image(), point = new Image(), nav = document.querySelector('nav');

  // ── 그리기 ──
  let shown = '', cells = new Map(), hasLook = false;
  const cell = (row, col) => { const k = row * 8 + col; if (!cells.has(k)) { ctx.clearRect(0, 0, CW, CH); ctx.drawImage(sheet, col * CW, row * CH, CW, CH, 0, 0, CW, CH); cells.set(k, ctx.getImageData(0, 0, CW, CH).data); shown = ''; } return cells.get(k); };
  // 안경: 칸마다 두 눈의 자리 [왼x, 왼y, 오른x, 오른y]. 손으로 눈을 가린 칸에서는 이마 위로 올려 쓴다
  const EYES = [
    [[88, 54.5, 112.5, 57.5], [88, 51.5, 113, 54.5], [85, 56, 113, 59], [86, 56, 112, 58.5], [89, 54, 115, 57.5], [88, 57, 111.5, 59.5]],
    [[126, 65, 142.5, 67], [127, 64, 143.5, 66], [127, 61, 143.5, 63], [127, 63, 143.5, 65], [127, 64.5, 143.5, 66.5], [129, 64.5, 145.5, 66.5], [128.5, 61, 145, 63], [128.5, 62.5, 145, 64.5]],
    [[48.5, 67, 65, 65], [48.5, 65.5, 65, 63.5], [50, 62.5, 66.5, 60.5], [49.5, 65, 66, 63], [46.5, 66.5, 63, 64.5], [46, 66.5, 62.5, 64.5], [47, 63, 63.5, 61], [46, 64.5, 62.5, 62.5]],
    [[89, 58, 114, 61], [89, 57.5, 112, 61], [92, 60, 118.5, 67], [90, 58.5, 114.5, 62.5]],
    [[88, 64.5, 113, 67], [92, 85, 116, 87.5], [93, 52.5, 120, 60], [88.5, 75.5, 117, 84], [87, 64.5, 114, 67]],
    [[88, 55.5, 112.5, 58], [87, 59, 113, 61], [88, 71.5, 112.5, 73.5], [87, 86, 115, 88], [86, 60, 112, 61.5], [87, 91, 114, 94.5], [87, 81, 114.5, 85], [86, 57, 112, 59.5]],
    [[88, 60, 112.5, 62.5], [88, 60.5, 114, 67], [91.5, 55.5, 115.5, 66.5], [89, 60, 118, 74], [88.5, 59.5, 113.5, 68.5], [86.5, 61, 111, 63]],
    [[89, 62, 113, 64], [85.5, 55.5, 110, 62.5], [88.5, 69.5, 116, 76.5], [90.5, 67, 116.5, 71], [91, 66, 116.5, 71], [89, 67, 115.5, 71]],
    [[92, 56, 117, 60.5], [98.5, 68, 123, 73], [102, 89, 129.5, 92], [92, 64.5, 117.5, 60], [100.5, 55, 127, 67], [89, 58.5, 114, 62]]
  ];
  // 안경은 세 배 촘촘한 캔버스를 얼굴 위에 겹쳐 그려서 가는 테도 또렷하다. turn은 고개를 돌린 정도(-1~1)
  const gx2 = glass.getContext('2d'); let bare = true;
  const noSpecs = () => { if (!bare) { gx2.clearRect(0, 0, glass.width, glass.height); bare = true; } };
  const specs = ([ax, ay, bx, by], mx = 0, my = 0, turn = 0) => {
    const c = gx2, far = Math.hypot(bx - ax, by - ay), big = Math.max(1, far / 27), d = far / big, side = d < 20, R = side ? 10.8 : d * .435, near = ax > 100 ? 0 : 1; // 옆얼굴이면 먼 쪽 알이 좁아진다
    const INK = '#19181b', line = (w, color) => { c.lineWidth = w; c.strokeStyle = color; c.stroke(); };
    noSpecs(); bare = false; c.save(); c.scale(3, 3); c.translate(48 + (ax + bx) / 2 + mx, (ay + by) / 2 + my + 1.5); c.rotate(Math.atan2(by - ay, bx - ax)); c.scale(big, big); c.lineCap = c.lineJoin = 'round';
    const eyes = [-1, 1].map((k, i) => ({ k, x: k * d / 2, w: side ? R * (i === near ? .84 : .46) : R * (1 - Math.max(0, k * turn) * .1), h: R * .95, far: side && i !== near }));
    const rim = ({ x, w, h }, g = 0, dy = 0) => { c.beginPath(); c.ellipse(x, dy, w - g, h - g, 0, 0, 7); };
    // 다리: 경첩에서 관자놀이 쪽으로 가늘어지며 머리카락 속으로 들어간다
    for (const { k, x, w, far } of eyes) {
      if (far) continue; const a = x + k * (w + .3), L = side ? 17 : 6.5, y = side ? 1.6 : -3.4, fade = c.createLinearGradient(a, 0, a + k * L, 0); fade.addColorStop(0, INK); fade.addColorStop(.6, INK); fade.addColorStop(1, '#19181b00');
      c.beginPath(); c.moveTo(a - k * .6, -4); c.quadraticCurveTo(a + k * L * .6, side ? -2.6 : -4.4, a + k * L, y); c.lineTo(a + k * L, y + .9); c.quadraticCurveTo(a + k * L * .6, side ? -.6 : -2.6, a - k * .6, -1.7); c.closePath(); c.fillStyle = fade; c.fill();
    }
    for (const e of eyes) {
      const { x, w, h } = e;
      c.save(); rim(e, -1, 1.7); c.clip(); rim(e, 0, 1.5); line(2, '#6b3a2c38'); c.restore();                                     // 볼에 지는 그림자
      const tint = c.createLinearGradient(x - w, -h, x + w * .6, h); tint.addColorStop(0, '#ffffff4d'); tint.addColorStop(.5, '#ffffff12'); tint.addColorStop(1, '#cfe0ee2e'); rim(e); c.fillStyle = tint; c.fill();
      c.save(); rim(e, .8); c.clip(); c.transform(1, 0, -.55, 1, 0, 0); c.fillStyle = '#ffffff52'; c.fillRect(x - w * .78, -h, w * .34, h * 2); c.fillStyle = '#ffffff30'; c.fillRect(x - w * .3, -h, w * .13, h * 2); c.restore(); // 비스듬한 반사 두 줄
      rim(e); line(1.9, INK); c.beginPath(); c.ellipse(x, 0, w, h, 0, 3.5, 5.9); line(2.35, INK);                                  // 윗테가 조금 더 두껍다
      c.beginPath(); c.ellipse(x, -.35, w, h, 0, 3.75, 4.65); line(.5, '#ffffffb0'); c.beginPath(); c.ellipse(x, .2, w, h, 0, .7, 1.7); line(.4, '#ffffff66');
    }
    // 코받침과 콧등 다리
    const l = -d / 2 + eyes[0].w, r = d / 2 - eyes[1].w;
    if (!side) for (const [x, k] of [[l, 1], [r, -1]]) { c.beginPath(); c.ellipse(x + k * .35, 2.9, .75, 1.5, k * .35, 0, 7); c.fillStyle = '#f3e4d8d9'; c.fill(); line(.3, '#19181b80'); }
    c.beginPath(); c.moveTo(l - .5, -1.4); c.quadraticCurveTo((l + r) / 2, -4.2, r + .5, -1.4); line(1.9, INK); c.beginPath(); c.moveTo(l + .4, -2.3); c.quadraticCurveTo((l + r) / 2, -4.1, r - .4, -2.3); line(.4, '#ffffff8c');
    for (const { k, x, w, far } of eyes) if (!far) { c.beginPath(); c.arc(x + k * (w + .5), -2.9, .62, 0, 7); c.fillStyle = '#d9b27a'; c.fill(); } // 경첩 나사
    c.restore();
  };
  const show = (row, col) => { const k = row + ':' + col + me.wear; if (k === shown) return; shown = k; ctx.clearRect(0, 0, CW, CH); ctx.drawImage(sheet, col * CW, row * CH, CW, CH, 0, 0, CW, CH); me.wear && EYES[row] ? specs(EYES[row][col]) : noSpecs(); };
  const showSit = () => { if (shown === 'sit' + me.wear) return; shown = 'sit' + me.wear; const h = 178, w = h * sit.width / sit.height; ctx.clearRect(0, 0, CW, CH); ctx.drawImage(sit, 96 - w / 2, FOOT - h, w, h); me.wear ? specs([88, 89.7, 113.6, 95.2]) : noSpecs(); };
  // 집게손가락으로 위를 가리킨다. k가 0이면 팔을 쭉, 1이면 살짝 내린 칸
  const showPoint = k => { const id = 'point' + k + me.wear; if (id === shown) return; shown = id; ctx.clearRect(0, 0, CW, CH); ctx.drawImage(point, k * CW, 0, CW, CH, 0, 0, CW, CH); me.wear ? specs(EYES[ROW.wave][2]) : noSpecs(); };
  // 안경을 든 손: 그림 칸, 두 손의 자리와 크기, 그때 안경의 두 알 자리. 안경을 먼저 그리고 손가락을 그 위에 덮는다
  const GRIP = {
    low: { cell: [5, 3], hands: [[84.5, 157.5], [115, 157]], r: [8.5, 7.5], at: [87.5, 149.5, 112.5, 149.5] },
    chest: { cell: [4, 1], hands: [[88, 131.5], [121, 134]], r: [7, 7.5], at: [92, 122.5, 117, 124.5] },
    mouth: { cell: [5, 5], hands: [[94.5, 107], [109.5, 107.5]], r: [8.5, 6.5], at: [89.5, 98.5, 114.5, 99] },
    eyes: { cell: [5, 4], hands: [[92, 93.5], [109.5, 93.5]], r: [8.5, 7.5], at: [88, 84.5, 113, 86] },
    worn: { cell: [5, 5], hands: [], r: [0, 0], at: EYES[5][5] },
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const tip = ([ax, ay, bx, by], a) => { const x = (ax + bx) / 2, y = (ay + by) / 2, c = Math.cos(a), s = Math.sin(a), turn = (X, Y) => [x + (X - x) * c - (Y - y) * s, y + (X - x) * s + (Y - y) * c]; return [...turn(ax, ay), ...turn(bx, by)]; };
  // 자세 a에서 b로 t만큼 넘어가는 순간을 그린다
  const grip = (a, b = a, t = 0, at) => {
    const A = GRIP[a], B = GRIP[b], put = (c, [row, col], k) => { c.globalAlpha = k; c.drawImage(sheet, col * CW, row * CH, CW, CH, 0, 0, CW, CH); c.globalAlpha = 1; };
    shown = ''; ctx.clearRect(0, 0, CW, CH); put(ctx, A.cell, 1); if (t) put(ctx, B.cell, t);
    specs(at || mix(A.at, B.at, t));
    for (const [p, k] of [[A, 1 - t], [B, t]]) if (k) for (const [x, y] of p.hands) { gx2.save(); gx2.scale(3, 3); gx2.translate(48, 0); gx2.beginPath(); gx2.ellipse(x, y, p.r[0], p.r[1], 0, 0, 7); gx2.clip(); put(gx2, p.cell, k); gx2.restore(); }
  };
  // 책 위에 놓인 3D 안경의 두 알이 펫 그림 안에서 어디쯤인지
  const onDesk = () => { const q = spots.specs, X = x => (x - me.x) / (S * me.sx) + 96, y = (q.y - me.y) / (S * me.sy) + FOOT; return [X(q.x - q.w), y, X(q.x + q.w), y]; };

  // 정면 얼굴을 공처럼 돌린다. 얼굴 가운데일수록 많이, 머리 윤곽은 조금 움직인다. 머리카락 끝은 살랑인다
  const out = new ImageData(CW, CH);
  const turnHead = (src, gx, gy, t) => {
    const d = out.data; shown = '';
    for (let y = 0; y < CH; y++) {
      if (y > 146) { d.set(src.subarray(y * CW * 4, (y + 1) * CW * 4), y * CW * 4); continue; }
      const lean = clamp((84 - y) / 76, 0, 1), low = clamp((y - 62) / 50, 0, 1) * clamp((146 - y) / 18, 0, 1), blow = Math.sin(t * 1.7 + y * .045) * 2.1 * low;
      for (let x = 0; x < CW; x++) {
        const ax = (x - 98) / 46, ay = (y - 58) / 50, f = Math.max(0, 1 - ax * ax - ay * ay);
        let e = 0; for (const ex of [87, 111]) { const u = (x - ex) / 8, v = (y - 56) / 6; e = Math.max(e, 1 - u * u - v * v); }
        const sx = x - gx * (6 * f + 2.2 * lean + 1.3 * e) - blow * clamp((Math.abs(x - 97) - 18) / 24, 0, 1), sy = y - gy * (5 * f + 1.2 * lean + e);
        const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0; let r = 0, g = 0, b = 0, a = 0;
        for (let k = 0; k < 4; k++) { const X = x0 + (k & 1), Y = y0 + (k >> 1); if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const i = (Y * CW + X) * 4, w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy) * src[i + 3]; r += src[i] * w; g += src[i + 1] * w; b += src[i + 2] * w; a += w; }
        const i = (y * CW + x) * 4; d[i] = a ? r / a : 0; d[i + 1] = a ? g / a : 0; d[i + 2] = a ? b / a : 0; d[i + 3] = a;
      }
    }
    ctx.putImageData(out, 0, 0);
  };

  // ── 몸과 주변 ──
  // on: floor(화면 바닥) · lid(노트북 위) · back(노트북 뒤) · books(책 위) · lamp(스탠드 위) · go(Open the work 버튼 밑) · air(공중)
  const me = { x: 0, y: 0, u: .5, off: 0, on: 'floor', hidden: false, rot: 0, sx: 1, sy: 1, vx: 0, vy: 0, jig: 0, hurry: 1, o: 0, goal: null, wear: false, low: 9, slip: false, later: 0 };
  let W = 1, H = 1, S = .62, lap = null, spots = {}, bar = null, dt = 0, now = 0, state = '', run = null, held = null;
  const half = () => 54 * S, tall = () => 196 * S;
  const door = document.querySelector('.job .go'); let doorY = 0, doorAt = 0;
  const look = () => {
    W = room.clientWidth; H = room.clientHeight; bar = (window.petFloor || nav)?.getBoundingClientRect(); // 안내판이 열리면 그 위를 걷는다
   
    const l = window.desk3d?.laptop?.(); lap = null; S = W < 760 ? .5 : .64;
    if (l) { const a = l.left[4], b = l.right[0], w = b[0] - a[0]; lap = { x0: l.outline[0][0], x1: l.right[4][0], w, h: l.hinge - a[1], hinge: l.hinge, outline: l.outline, X: u => a[0] + w * u, U: x => (x - a[0]) / w, Y: u => a[1] + (b[1] - a[1]) * clamp(u, 0, 1) + 3 }; S = clamp(lap.h * .92 / 196, .4, S); lap.ok = lap.Y(.5) > tall() * .8 + 8 && lap.hinge < H + 20; }
    spots = window.desk3d?.spots?.() || {}; for (const k of ['books', 'lamp']) if (spots[k]) spots[k].ok = spots[k].y > tall() + 6 && spots[k].y < H - 20 && spots[k].x > half() && spots[k].x < W - half();
    // Open the work 버튼 밑: 손가락 끝이 버튼 한가운데로 오는 자리. 스크롤이 멈춘 뒤에만 뛰어간다
    const q = door?.getBoundingClientRect(); if (q?.width) { const y = q.bottom + 8 + tall(); if (Math.abs(y - doorY) > 1) doorAt = now; doorY = y; spots.go = { x: q.left + q.width / 2 + 32 * S, y, w: 0, ok: q.top > 4 && y < (window.petFloor ? bar.top + 6 : H - 4), calm: now - doorAt > .25 }; }
    if (spots.lamp?.tilt[1] > .1) spots.lamp.ok = false; // 갓이 위를 보면 디딜 수 없다
  };
  const holds = on => on === 'lid' || on === 'back' ? !!lap?.ok : on === 'books' || on === 'lamp' || on === 'go' ? !!spots[on]?.ok : true; // 아직 디딜 수 있는 자리인지
  const ground = x => bar && x > bar.left - 14 && x < bar.right + 14 ? Math.min(bar.top + 3, H - 7) : H - 7;
  // 링크나 버튼을 가리는 자리인지. 몸통 크기의 네모로 견준다
  const links = [...document.querySelectorAll('a[href],main button,nav button,input')];
  const covers = (l, t, r, b) => links.some(a => { const q = a.getBoundingClientRect(); return q.width && q.left < r && q.right > l && q.top < b && q.bottom > t; });
  const free = x => { const y = ground(x); return !covers(x - 42 * S, y - 195 * S, x + 42 * S, y - 7 * S); };
  const settle = () => {
    if (me.on === 'floor') { me.x = clamp(me.x, half(), W - half()); me.y = ground(me.x); }
    if (me.on === 'books' || me.on === 'lamp' || me.on === 'go') { me.x = spots[me.on].x + me.o; me.y = spots[me.on].y; }
    if (me.on === 'lid') { me.x = lap.X(me.u); me.y = lap.Y(me.u); }
    if (me.on === 'back') { me.x = lap.X(me.u); me.y = lap.Y(.5) + me.off; }
  };

  // ── 시선: 16방향 ──
  let px = 0, py = 0, seenAt = -1e9, gx = 0, gy = 0, wander = [0, 0], wanderAt = 0, dir16 = -1, drawn = 0, blink = 2, blinkT = -1;
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; seenAt = now; }, { passive: true });
  addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; seenAt = now; }, { passive: true });
  const stand = () => {
    if (now - seenAt < 4) {
      const dx = px - me.x, dy = py - (me.y - 143 * S), far = Math.hypot(dx, dy);
      dir16 = far < 34 * S ? -1 : (Math.round(Math.atan2(dx, -dy) / (Math.PI / 8)) + 16) % 16; // 0 = 위, 시계 방향
      const a = dir16 * Math.PI / 8, k = dir16 < 0 ? 0 : clamp(far / 150, .35, 1); wander = [Math.sin(a) * k, -Math.cos(a) * k];
    } else if (now > wanderAt) { wanderAt = now + rnd(1.8, 4.5); dir16 = -1; wander = Math.random() < .4 ? [0, 0] : [rnd(-.8, .8), rnd(-.35, .3)]; }
    const k = 1 - Math.exp(-dt * 9); gx += (wander[0] - gx) * k; gy += (wander[1] - gy) * k;
    me.sy = 1 + Math.sin(now * 2.1) * .009; me.sx = 1 - Math.sin(now * 2.1) * .004;
    if (blinkT < 0 && now > blink) blinkT = now; let col = 0; if (blinkT >= 0) { const b = now - blinkT; col = b < .07 ? 2 : b < .17 ? 3 : 0; if (b >= .17) { blinkT = -1; blink = now + rnd(2.2, 5.5); } }
    if (now - drawn < .06) return; drawn = now;
    if (hasLook && dir16 >= 0 && !col && !me.wear) show(9 + (dir16 >> 3), dir16 & 7); else { turnHead(cell(ROW.idle, col), gx, gy, now); me.wear ? specs(EYES[0][col], gx * 7.6, gy * 6, gx) : noSpecs(); }
  };

  // ── 동작 조각 ──
  function* wait(s, draw = stand) { for (let t = 0; t < s; t += dt) { draw(); yield; } }
  function* act(name) { const time = PLAY[name], seq = CELLS[name] || time.map((_, i) => i); me.sx = me.sy = 1; for (let i = 0; i < seq.length; i++) { show(ROW[name], seq[i]); yield* wait(time[i] / 1000, () => {}); } }
  function* over(s, set) { for (let t = 0; t < 1; t += dt / s) { set(ease(t)); yield; } set(1); }
  function* land(hard = 1) { for (let t = 0; t < .26; t += dt) { show(ROW.jump, t < .12 ? 1 : 4); const k = Math.sin(t / .26 * Math.PI) * .1 * hard; me.sy = 1 - k; me.sx = 1 + k * .6; yield; } me.sx = me.sy = 1; }
  // 목표가 스크롤로 움직여도 따라가도록 to()를 매 프레임 다시 묻는다
  function* hop(to, on, { cover, high = 0 } = {}) {
    for (let t = 0; t < .17; t += dt) { show(ROW.jump, 1); me.sy = 1 - t * .5; yield; }
    const x = me.x, y = me.y, g = to(), far = Math.hypot(g.x - x, g.y - y), time = clamp(.42 + far / 1500, .46, .95); me.on = 'air'; me.goal = on; me.sx = me.sy = 1;
    const peak = Math.min(Math.max(30, 34 + Math.abs(g.x - x) * .14 + high), Math.max(20, Math.min(y, g.y) - tall() - 4));
    for (let t = 0; t < 1; t += dt / time) {
      const p = to(); me.x = x + (p.x - x) * t; me.y = y + (p.y - y) * t - 4 * peak * t * (1 - t); me.rot = clamp((p.x - x) * .02, -9, 9) * Math.sin(t * Math.PI);
      if (cover !== undefined && t > .5) me.hidden = cover; show(ROW.jump, t < .62 ? 2 : 3); yield;
    }
    const p = to(); me.rot = 0; me.x = p.x; me.y = p.y; me.on = on; me.goal = null; if (on === 'lid' || on === 'back') me.u = lap.U(p.x); if (spots[on]) me.o = p.x - spots[on].x;
    if (cover !== undefined) me.hidden = cover; if (!me.hidden) yield* land();
  }
  let step = 0;
  const stride = way => { step += dt * 9.5 * me.hurry; show(way > 0 ? ROW.right : ROW.left, Math.floor(step) % 8); me.sx = me.sy = 1; };
  function* walkTo(x) {
    x = clamp(x, half(), W - half());
    while (Math.abs(x - me.x) > 3) {
      const way = Math.sign(x - me.x), nx = me.x + way * Math.min(Math.abs(x - me.x), 235 * S * me.hurry * dt);
      if (Math.abs(ground(nx) - ground(me.x)) > 6) { const to = clamp(nx + way * 42 * S, half(), W - half()); yield* hop(() => ({ x: to, y: ground(to) }), 'floor', { high: 18 }); if (Math.sign(x - me.x) !== way) return; continue; }
      me.x = nx; stride(way); yield;
    }
  }
  const onLid = u => () => ({ x: lap.X(u), y: lap.Y(u) });
  const spot = k => () => ({ x: spots[k].x, y: spots[k].y });
  const here = () => { const { on, x, u, o } = me; return () => on === 'lid' ? onLid(u)() : on === 'books' || on === 'lamp' || on === 'go' ? { x: spots[on].x + o, y: spots[on].y } : { x, y: ground(x) }; };
  function* near(x) { if (me.on === 'floor' && Math.abs(x - me.x) > 420) yield* walkTo(x + Math.sign(me.x - x) * rnd(120, 260)); }
  const edge = () => clamp(38 * S / lap.w, .06, .3);
  const rise = function* (from, to, s, set) { for (let t = 0; t < 1; t += dt / s) { set(from + (to - from) * ease(t)); stand(); yield; } set(to); };

  const poking = t => { const k = t % 1.7, up = k < .9 ? Math.abs(Math.sin(k / .45 * Math.PI)) : 0; showPoint(up > .35 || k > .9 ? 0 : 1); me.sy = 1 + up * .035; me.sx = 1 - up * .015; };

  // ── 상태 ──
  const STATES = {
    *rest(s = rnd(3.5, 7.5)) { yield* wait(s); },
    *walk() {
      const side = bar ? Math.max(bar.left, W - bar.right) : 0; let x = me.x;
      for (let i = 0; i < 40; i++) { x = rnd(half(), W - half()); if (Math.abs(x - me.x) > 60 && free(x) && (side < half() * 2.4 || ground(x) > H - 20)) break; } // 링크를 가리지 않고, 자리가 있으면 메뉴 위도 피한다
      yield* walkTo(x);
    },
    *mood() { yield* act(pickOne([['think', 3], ['review', 3], ['wait', 2], ['wave', 2]])); },
    *climb() { const u = rnd(.12, .88); if (Math.abs(lap.X(u) - me.x) > 420) yield* walkTo(lap.X(u) + Math.sign(me.x - lap.X(u)) * rnd(150, 300)); yield* hop(onLid(u), 'lid', { high: 40 }); },
    // 책 위로 올라가 안경을 쓴다. 이미 쓰고 있으면 제자리에 돌려놓는다
    *books() { yield* near(spots.books.x); yield* hop(spot('books'), 'books', { high: 40 }); yield* me.wear ? STATES.putBack() : STATES.putOn(); },
    // 안경을 집어 쓰고, 벗어 내려놓는다. 안경은 언제나 두 손 사이에 있다
    *putOn() {
      me.rot = 0; yield* over(.26, t => { show(ROW.shy, t < .4 ? 2 : 3); me.sy = 1 - .16 * t; });
      me.wear = true; window.desk3d?.glasses(false); const from = onDesk();
      yield* over(.18, t => grip('low', 'low', 0, mix(from, GRIP.low.at, t)));
      yield* over(.2, t => { me.sy = .84 + .16 * t; grip('low'); });
      yield* over(.09, t => grip('low', 'chest', t));
      yield* over(.62, t => grip('chest', 'chest', 0, tip(GRIP.chest.at, Math.sin(t * Math.PI * 2) * .1)));                // 이리저리 살펴본다
      yield* over(.12, t => grip('chest', 'mouth', t)); yield* over(.12, t => grip('mouth', 'eyes', t));
      yield* over(.3, t => grip('eyes', 'eyes', 0, mix(GRIP.eyes.at, [88, 87, 113, 88.5], t)));                           // 콧등에 맞춰 밀어 올린다
      yield* over(.12, t => grip('eyes', 'worn', t)); yield* wait(.1, () => show(ROW.shy, 5)); yield* wait(.16, () => show(ROW.shy, 6)); yield* wait(.12, () => show(ROW.shy, 7));
      yield* wait(1); yield* act('review');
    },
    *putBack() {
      me.rot = 0; yield* wait(.1, () => show(ROW.shy, 2)); yield* wait(.1, () => show(ROW.shy, 6)); yield* wait(.1, () => show(ROW.shy, 5));
      yield* over(.12, t => grip('worn', 'eyes', t)); yield* over(.24, () => grip('eyes'));
      yield* over(.12, t => grip('eyes', 'mouth', t)); yield* over(.12, t => grip('mouth', 'chest', t)); yield* over(.24, () => grip('chest'));
      yield* over(.09, t => grip('chest', 'low', t)); yield* over(.24, t => { me.sy = 1 - .16 * t; grip('low'); });
      const to = onDesk(); yield* over(.2, t => grip('low', 'low', 0, mix(GRIP.low.at, to, t)));
      me.wear = false; window.desk3d?.glasses(true); yield* wait(.1, () => show(ROW.shy, 3)); yield* over(.24, t => { me.sy = .84 + .16 * t; show(ROW.shy, t < .5 ? 3 : 2); });
      yield* wait(.5); yield* act('wave');
    },
    // Open the work 버튼 밑에 서서 손가락으로 콕콕 가리킨다
    *point() {
      if (me.on !== 'go') { yield* near(spots.go.x); if (!spots.go.ok) return; yield* hop(spot('go'), 'go', { high: 20 }); }
      for (let t = 0; t < 3.4; t += dt) { poking(t); yield; } me.sx = me.sy = 1; yield* wait(1.1);
    },
    // 스탠드 위에서는 두 팔을 벌리고 균형을 잡는다. 올라설 때 갓이 끄덕인다
    *lamp() { yield* near(spots.lamp.x); yield* hop(spot('lamp'), 'lamp', { high: 46 }); window.desk3d?.nod(); yield* STATES.sway(1.6); },
    *sway(s = rnd(1.4, 2.4)) { for (let t = 0; t < s; t += dt) { show(ROW.jump, 2); me.rot = Math.sin(t * 7) * 8 * (1 - t / s); yield; } me.rot = 0; yield* wait(.6); },
    *leave() {
      if (me.on === 'lid') return yield* STATES.down(); if (me.on === 'floor') return; if (me.on === 'back') return yield* STATES.pop();
      if (me.on === 'books' && me.wear && Math.random() < .5) yield* STATES.putBack(); // 절반은 안경을 쓴 채로 돌아다닌다
      const from = me.x, to = () => clamp(from + (Math.random() < .5 ? -1 : 1) * rnd(40, 240), half(), W - half()); let x = to(); for (let i = 0; i < 25 && !free(x); i++) x = to(); yield* hop(() => ({ x, y: ground(x) }), 'floor', { high: 10 });
    },
    *patrol() { const to = clamp(me.u < .5 ? rnd(.6, 1) : rnd(0, .4), edge(), 1 - edge()); while (Math.abs(to - me.u) * lap.w > 2) { const way = Math.sign(to - me.u); me.u += way * Math.min(Math.abs(to - me.u), 150 * S * dt / lap.w); stride(way); yield; } },
    *sit() { me.sx = 1.05; me.sy = .93; yield* wait(.1, showSit); yield* wait(rnd(6, 11), () => { showSit(); me.sy = 1 + Math.sin(now * 2.1) * .01; me.sx = 1; me.rot = Math.sin(now * .9) * 1.1; }); me.rot = 0; },
    *down() { const way = me.u < .5 ? -1 : 1, near = () => clamp(lap.X(way < 0 ? 0 : 1) + way * rnd(-60, 170), half(), W - half()); let x = near(); for (let i = 0; i < 25 && !free(x); i++) x = near(); yield* hop(() => ({ x, y: ground(x) }), 'floor', { high: 10 }); },
    // 노트북 뒤로 쏙
    *hide() { const u = me.u; yield* hop(() => ({ x: lap.X(u), y: lap.Y(.5) + 212 * S }), 'back', { cover: true, high: 26 }); me.off = 212 * S; yield* STATES.lurk(); },
    *lurk() {
      me.on = 'back'; me.hidden = true; let times = 2 + (Math.random() * 2 | 0);
      while (times--) { yield* wait(rnd(1, 2.4)); if (Math.random() < .55) yield* STATES.peekTop(); else yield* STATES.peekSide(); }
      yield* wait(rnd(.5, 1.2)); yield* STATES.pop();
    },
    *peekTop(s = rnd(2.4, 4.6)) {
      me.u = rnd(.16, .84); me.off = 212 * S; const up = 124 * S;
      yield* rise(me.off, up + 34 * S, .5, v => me.off = v); yield* wait(rnd(.4, .9)); yield* rise(me.off, up, .3, v => me.off = v);
      const lean = rnd(-6, 6); yield* rise(0, lean, .3, v => me.rot = v); yield* wait(s); yield* rise(lean, 0, .2, v => me.rot = v); yield* rise(me.off, 212 * S, .22, v => me.off = v);
    },
    *peekSide(s = rnd(2.2, 4)) {
      const room = [lap.x0 > half() * 1.3, W - lap.x1 > half() * 1.3], way = room[0] && (!room[1] || Math.random() < .5) ? -1 : 1; if (!room[0] && !room[1]) return yield* STATES.peekTop();
      const x = way < 0 ? lap.x0 : lap.x1, inn = lap.U(x - way * 62 * S), out = lap.U(x + way * 6 * S); me.off = Math.max(202 * S, lap.h * .93); me.u = inn;
      yield* rise(0, 1, .55, t => { me.u = inn + (out - inn) * t; me.rot = way * 13 * t; }); yield* wait(s); yield* rise(1, 0, .28, t => { me.u = inn + (out - inn) * t; me.rot = way * 13 * t; });
    },
    *pop() { const u = clamp(me.u, edge(), 1 - edge()); me.u = u; me.rot = 0; yield* rise(me.off, 206 * S, .1, v => me.off = v); yield* hop(onLid(u), 'lid', { cover: false, high: 50 }); },
    *fall() {
      me.on = 'air'; me.goal = null; me.hidden = false; me.rot = 0; me.sx = me.sy = 1;
      for (;;) {
        const y = me.y; me.vy += 2500 * dt; me.x += me.vx * dt; me.y += me.vy * dt; me.vx *= Math.exp(-dt * 1.2);
        if (me.x < half() || me.x > W - half()) { me.x = clamp(me.x, half(), W - half()); me.vx *= -.4; } if (me.y < tall()) { me.y = tall(); me.vy = Math.max(0, me.vy); }
        me.rot = clamp(me.vx * .015, -16, 16); show(ROW.jump, me.vy < 260 ? 2 : 3);
        if (lap?.ok && me.vy > 0) { const u = lap.U(me.x), top = lap.Y(u); if (u > .02 && u < .98 && y <= top + 2 && me.y >= top) { me.u = clamp(u, edge(), 1 - edge()); me.on = 'lid'; break; } }
        const k = me.vy > 0 && ['books', 'lamp'].find(k => holds(k) && !(me.slip && k === 'lamp') && Math.abs(me.x - spots[k].x) < spots[k].w && y <= spots[k].y + 2 && me.y >= spots[k].y); if (k) { me.on = k; me.o = k === 'lamp' ? 0 : me.x - spots[k].x; break; }
        if (me.vy > 0 && me.y >= ground(me.x)) { me.on = 'floor'; break; } yield;
      }
      const slipped = me.slip; me.slip = false; const hard = clamp(me.vy / 1100, .5, 1.7); me.rot = me.vx = me.vy = 0; if (me.on === 'lamp') window.desk3d.nod(); yield* land(hard); if (me.on === 'books') yield* me.wear ? STATES.putBack() : STATES.putOn(); if (me.on === 'lamp') yield* STATES.sway(1.4); if (slipped && me.on !== 'books') yield* act('shy');
    },
    *drag() { me.later = now + 8; me.on = 'air'; me.slip = false; me.goal = null; me.hidden = false; me.sx = me.sy = 1; let lx = me.x; while (held) { show(ROW.jump, 2); const v = (me.x - lx) / Math.max(dt, .008); lx = me.x; me.rot += (clamp(v * .035, -24, 24) - me.rot) * (1 - Math.exp(-dt * 10)); yield; } me.vx = clamp(held === null ? toss[0] : 0, -900, 900); me.vy = clamp(toss[1], -900, 500); yield* STATES.fall(); },
    // 눌렀을 때: 인사, 만세, 부끄러움, 끄덕임. 숨어 있을 때 들키면 쏙 들어갔다 튀어나온다
    *react() {
      if (me.on === 'books') return yield* me.wear ? STATES.putBack() : STATES.putOn(); // 책 위에서 누르면 안경을 썼다 벗는다
      if (me.on === 'back') { me.rot = 0; yield* rise(me.off, 212 * S, .14, v => me.off = v); yield* wait(.45); yield* STATES.pop(); return yield* act('wave'); }
      const k = pickOne([['wave', 4], ['cheer', 4], ['shy', 2], ['review', 1]].filter(c => c[0] !== lastReact)); lastReact = k; if (k !== 'cheer') return yield* act(k);
      for (let i = 0; i < 2; i++) yield* hop(here(), me.on, { high: 24 });
    },
  };
  // ── 설명하기 (guide.js) ── cue가 있는 동안은 돌아다니지 않고 앞으로 나와 이야기한다
  let cue = null, cued = false, onPoke = null;
  const TALK = [['wave', 1], ['review', 3], ['wave', 3], ['review', 4], ['wave', 1], ['wave', 2]];
  STATES.tell = function* () {
    const c = cue; if (!c) return; me.rot = 0;
    if (me.on === 'back') yield* STATES.pop();
    if (c.stay) return yield* STATES.speak(c); // 있는 자리에서 바로 말한다
    if (me.on !== 'floor') yield* STATES.leave(); if (me.on !== 'floor') yield* STATES.leave();
    me.hurry = 1.5; for (let i = 0; i < 4 && cue === c; i++) { const x = clamp(c.x(), half(), W - half()); if (Math.abs(x - me.x) < 6) break; yield* walkTo(x); } me.hurry = 1;
    yield* STATES.speak(c);
  };
  STATES.speak = function* (c) {
    if (cue !== c) return; c.ready();
    for (let t = 0; cue === c; t += dt) {
      if (c.point) { // 안내 중 작업물 차례에는 버튼 밑으로 가서 가리킨다
        if (c.point() && me.on !== 'go' && spots.go?.ok && spots.go.calm) { yield* hop(spot('go'), 'go', { high: 20 }); t = 0; }
        if (me.on === 'go') { if (c.point()) { poking(t); yield; continue; } me.sx = me.sy = 1; const x = () => clamp(c.x(), half(), W - half()); yield* hop(() => ({ x: x(), y: ground(x()) }), 'floor', { high: 14 }); }
      }
      if (c.talking()) { me.sy = 1 + Math.sin(now * 9) * .006; me.sx = 1; show(...(([r, k]) => [ROW[r], k])(TALK[Math.floor(t / .55) % TALK.length])); }
      else { const p = c.look?.(); if (p) { [px, py] = p; seenAt = now; } stand(); }
      yield;
    }
  };

  // ── 불이 꺼지면 무서워한다 ──
  const isNight = () => 'night' in document.documentElement.dataset;
  const lampX = () => { const q = document.querySelector('.tags [data-thing=lamp]')?.getBoundingClientRect(); return q && q.width && q.top > 0 && q.bottom < H ? q.left + q.width / 2 : null; };
  const shiver = (col, k = 1) => () => { show(ROW.shy, col); me.jig = Math.sin(now * 62) * 1.3 * k; me.rot = Math.sin(now * 47) * .7 * k; me.sy = .985; };
  const jump = function* (high) { yield* hop(here(), me.on, { high }); };
  Object.assign(STATES, {
    *scare() { if (me.on === 'back') { me.rot = 0; yield* STATES.pop(); } else yield* jump(14); tired = false; yield* STATES.tremble(rnd(2.4, 3.2)); },
    // 눈을 가리고 떨다가, 손을 살짝 내리고 살핀 뒤 다시 가린다
    *tremble(s = rnd(2, 3.4)) { yield* wait(.12, shiver(3)); yield* wait(s, shiver(4)); yield* wait(rnd(.6, 1.1), shiver(5, .6)); yield* wait(rnd(1, 1.8), shiver(4)); me.jig = me.rot = 0; },
    // 스탠드 불빛 쪽으로 후다닥 달려간다
    *toLight() { const x = lampX(); if (x === null) return; me.hurry = 1.8; if (me.on !== 'floor') yield* STATES.leave(); let to = x; for (let i = 0; i < 25; i++) { to = clamp(x + rnd(-120, 120), half(), W - half()); if (free(to)) break; } yield* walkTo(to); me.hurry = 1; },
    *relief() { if (me.on === 'back') { me.rot = 0; yield* STATES.pop(); } yield* wait(.5, () => show(ROW.shy, 6)); yield* wait(.25, () => show(ROW.shy, 7)); yield* jump(26); yield* act('wave'); },
  });
  let feel = '';
  new MutationObserver(() => { feel = isNight() ? 'scare' : 'relief'; still(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-night'] });
  let lastReact = '', toss = [0, 0], tired = false;
  const go = (name, ...a) => { me.jig = 0; me.hurry = 1; state = name; run = STATES[name](...a); };
  const next = () => {
    me.rot = 0; me.sx = me.sy = 1;
    if (cue) return go('tell');
    if (me.on === 'go') return go('point');
    if (isNight()) { // 밤에는 덜 돌아다니고 자주 떤다. 불빛 가까이 있고 싶어 한다
      if (tired) { tired = false; return go('rest', rnd(1.2, 2.6)); } tired = true; const x = lampX(), far = x !== null && Math.abs(x - me.x) > 150;
      return go(pickOne([['tremble', 4], ...(far && me.on !== 'back' ? [['toLight', 5]] : []), ...(holds('lamp') && spots.lamp && me.on !== 'lamp' && me.on !== 'back' ? [['lamp', 2.5]] : []), ...(me.on === 'lid' ? [['hide', 1.2]] : me.on === 'back' ? [['lurk', 3]] : me.on === 'floor' ? [['walk', 1]] : [['leave', .6]])]));
    }
    if (tired) { tired = false; return go('rest'); } tired = true; // 행동 하나가 끝나면 반드시 쉰다
    const trip = [...(spots.books?.ok ? [['books', me.wear ? 5 : 2.6]] : []), ...(spots.lamp?.ok ? [['lamp', 2.2]] : [])];
    if (me.on === 'books') return go(pickOne([['leave', 3], ['mood', 1.4], ...(me.wear ? [['sit', 3]] : [])]));
    if (me.on === 'lamp') return go(pickOne([['leave', 3], ['sway', 1.6], ['mood', 1.4]]));
    if (me.on === 'lid') return go(pickOne([['patrol', 3], ['sit', 3], ['hide', 4], ['down', 1.6], ['mood', 1], ...trip]));
    if (me.on === 'back') return go('lurk');
    go(pickOne([['walk', 4], ['mood', 1.6], ...(lap?.ok ? [['climb', 4]] : []), ...trip]));
  };

  // ── 매 프레임 ──
  let raf = 0, last = 0;
  const paint = () => {
    el.style.transform = `translate(${(me.x + me.jig).toFixed(1)}px,${me.y.toFixed(1)}px) rotate(${me.rot.toFixed(2)}deg) scale(${(S * me.sx).toFixed(4)},${(S * me.sy).toFixed(4)})`;
    // 노트북 윤곽만큼 도려내서 진짜 뒤에 있는 것처럼 보이게 한다
    room.style.clipPath = me.hidden && lap ? `path(evenodd,"M-99 -99H${W + 99}V${H + 99}H-99ZM${lap.outline.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z")` : '';
    const f = me.on === 'air' || me.hidden ? 0 : 1; shade.style.opacity = f; if (f) shade.style.transform = `translate(${me.x.toFixed(1)}px,${me.y.toFixed(1)}px) scale(${(S * 1.05).toFixed(3)})`;
  };
  const frame = t => {
    raf = 0; dt = Math.min(.05, (t - last) / 1000); last = t; now += dt; look();
    // 스탠드 갓이 마우스를 따라 들리면 미끄러져 떨어진다
    if (me.on === 'lamp' && spots.lamp) {
      const [tx, ty] = spots.lamp.tilt; me.low = Math.min(me.low, ty);
      if (ty > .1 || ty - me.low > .45) { go('fall'); me.on = 'air'; me.slip = true; me.vx = tx < 0 ? 230 : -230; me.vy = -260; }
    } else me.low = 9;
    if (!holds(me.on)) { me.vx = me.vy = 0; me.x = clamp(me.x, half(), W - half()); me.y = clamp(me.y, tall(), H - 7); go('fall'); }
    else if (me.on === 'air' && me.goal && !holds(me.goal)) { me.vx = me.vy = 0; go('fall'); } // 뛰어가던 자리가 화면에서 사라졌다
    if (me.on === 'air' && !held && ['rest', 'mood', 'sit', 'patrol', 'tremble'].includes(state)) go('fall'); // 공중에서 쉬지 않는다
    if (feel && me.on !== 'air' && !held) { const f = feel; feel = ''; me.rot = 0; me.sx = me.sy = 1; go(f); }
    if (cued && me.on !== 'air' && !held) { cued = false; if (cue) { me.rot = 0; me.sx = me.sy = 1; go('tell'); } }
    // Open the work 버튼이 보이면 하던 일을 멈추고 그 밑으로 간다
    if (!cue && !held && spots.go?.ok && spots.go.calm && now > me.later && !['go', 'air', 'back'].includes(me.on) && ['rest', 'walk', 'mood', 'hello', 'tremble', 'toLight'].includes(state)) { me.rot = 0; me.sx = me.sy = 1; go('point'); }
    if (run.next().done) next();
    settle(); me.x = clamp(me.x, me.on === 'back' ? -99 : half(), me.on === 'back' ? W + 99 : W - half()); if (me.on !== 'back') me.y = Math.min(me.y, H - 7); paint(); wake();
  };
  const wake = () => { if (run && !document.hidden && !calm.matches) raf ||= requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });

  // 움직임 줄이기: 돌아다니지 않고 한자리에 앉아 있는다. 누르면 손 흔드는 그림으로만 바뀐다
  let pose = 0;
  const still = () => { if (!run || !calm.matches) return; look(); me.rot = 0; me.sx = me.sy = 1; me.hidden = false; if (!held) { if (spots.go?.ok && (!cue?.point || cue.point())) { me.on = 'go'; me.o = 0; } else if (cue?.point) { me.on = 'floor'; me.x = cue.x(); } else if (lap?.ok && me.on !== 'floor') { me.on = 'lid'; me.u = clamp(me.u, edge(), 1 - edge()); } else me.on = 'floor'; settle(); } if (pose) show(ROW.wave, 2); else if (me.on === 'go') showPoint(0); else if (isNight()) show(ROW.shy, 4); else if (me.on === 'lid') showSit(); else show(ROW.idle, 0); now += 1; paint(); };
  addEventListener('scroll', still, { passive: true }); addEventListener('resize', still);

  // ── 누르기와 끌기 ──
  const poke = () => { if (onPoke?.()) return; if (calm.matches) { clearTimeout(pose); pose = setTimeout(() => { pose = 0; still(); }, 1600); return still(); } if (me.on === 'air') return; me.rot = 0; me.sx = me.sy = 1; tired = true; go('react'); };
  // 링크나 버튼과 겹친 자리를 누르면 그쪽에 양보하고, 나머지 몸은 그대로 눌린다
  const under = e => links.find(a => { const q = a.getBoundingClientRect(); return q.width && e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom && !a.closest('[inert]') && getComputedStyle(a).visibility === 'visible'; });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !held) el.classList.toggle('busy', !!under(e)); }, { passive: true });
  let yields = null; // 손을 뗄 때 바로 누르면 뒤따라오는 클릭이 방금 열린 편지를 닫으므로, 클릭이 온 뒤에 넘긴다
  hit.addEventListener('click', e => { const a = yields; yields = null; if (a) a.click(); else if (e.detail === 0) poke(); }); // detail 0은 키보드
  hit.addEventListener('pointerdown', e => { if (e.button) return; hit.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: me.x - e.clientX, dy: me.y - e.clientY, moved: false, trail: [] }; });
  hit.addEventListener('pointermove', e => {
    if (held?.id !== e.pointerId) return; if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 7) return;
    if (!held.moved) { held.moved = true; if (!calm.matches) go('drag'); } me.on = 'air'; me.hidden = false;
    held.trail.push([performance.now(), e.clientX, e.clientY]); if (held.trail.length > 6) held.trail.shift();
    me.x = clamp(e.clientX + held.dx, half(), W - half()); me.y = clamp(e.clientY + held.dy, tall() + 4, H - 7); if (calm.matches) still();
  });
  const drop = e => {
    if (held?.id !== e.pointerId) return; const h = held; held = null; if (!h.moved) { if (e.type === 'pointerup') { yields = under(e); if (!yields) poke(); } return; }
    const a = h.trail[0], b = h.trail.at(-1), s = (b[0] - a[0]) / 1000, fresh = performance.now() - b[0] < 90 && s > .01; toss = fresh ? [(b[1] - a[1]) / s * .6, (b[2] - a[2]) / s * .6] : [0, 0]; tired = true;
    if (calm.matches) { me.on = lap?.ok && lap.U(me.x) > 0 && lap.U(me.x) < 1 && me.y < lap.hinge ? 'lid' : 'floor'; if (me.on === 'lid') me.u = lap.U(me.x); still(); }
  };
  hit.addEventListener('pointerup', drop); hit.addEventListener('pointercancel', drop); hit.addEventListener('dragstart', e => e.preventDefault());

  // ── 시작: 노트북 뒤에 숨어 있다가 얼굴부터 내민다 ──
  const begin = () => {
    hasLook = sheet.naturalHeight >= CH * 11; document.body.append(room); look(); last = performance.now(); me.x = W * .8;
    if (lap?.ok) { me.on = calm.matches ? 'lid' : 'back'; me.u = calm.matches ? .72 : .5; me.off = 212 * S; me.hidden = !calm.matches; }
    run = (function* () { if (me.on === 'back') { yield* wait(1); yield* STATES.peekTop(.7); yield* STATES.pop(); } else yield* wait(.4); })(); state = 'hello';
    settle(); calm.matches ? still() : wake();
  };
  calm.addEventListener('change', () => { if (!run) return; cancelAnimationFrame(raf); raf = 0; if (calm.matches) { if (me.on === 'air') me.on = 'floor'; still(); } else { last = performance.now(); go('rest', 1); wake(); } });
  window.pet = { go, say(c, soon) { cue = c; cued = !!c && !soon; // soon이면 하던 동작을 마치고 말한다
    if (calm.matches && run) { if (c) { look(); me.on = 'floor'; me.x = clamp(c.x(), half(), W - half()); } still(); c?.ready(); } }, poked(f) { onPoke = f; }, get now() { return { state, on: me.on, wear: me.wear, spots, hidden: me.hidden, x: me.x, y: me.y, S, W, H, dir16, tall: tall(), half: half(), top: lap?.Y(.5), ok: lap?.ok, lapH: lap?.h }; } };
  sheet.src = 'images/pet/sheet.webp'; sit.src = 'images/pet/sit.webp'; point.src = 'images/pet/point.webp';
  Promise.all([sheet.decode(), sit.decode(), point.decode()]).then(begin, () => {});
}
