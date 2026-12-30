// 책상 위 물건. 전부 코드로 깎은 입체이고 사진이나 외부 모델은 쓰지 않는다.
const makeDesk = ({ canvas, tags, onPick, calm }) => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 120);

  // 스튜디오 조명판을 비춘 반사
  const studio = new T.Scene(), glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
  studio.add(new T.Mesh(new T.BoxGeometry(30, 20, 30), new T.MeshBasicMaterial({ color: 0x8d8d8d, side: T.BackSide })));
  [[12, 7, -9, 7, 7, 7], [16, 9, 0, 9.5, 3, 3.4], [4, 12, 13, 3, 4, 4], [20, 5, 0, -8, 0, .35]].forEach(([w, h, x, y, z, k]) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), glow(0xffffff, k)); p.position.set(x, y, z); p.lookAt(0, 0, 0); studio.add(p); });
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(studio, .03).texture; pm.dispose();

  const mats = [], mat = (color, roughness = .7, metalness = 0, more = {}) => { const m = new T.MeshStandardMaterial({ color, roughness, metalness, ...more }); mats.push(m); return m; };
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const slab = (w, d, h, r = .08, b = .02) => {
    const x = w / 2 - b, y = d / 2 - b, s = new T.Shape(); r = Math.min(r, x, y);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    return new T.ExtrudeGeometry(s, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, b).rotateX(-Math.PI / 2);
  };
  const upright = (...a) => slab(...a).rotateX(Math.PI / 2);
  const rod = (a, b, r, m, parent) => { const o = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 20), m, parent); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return o; };
  const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.redraw = () => { fn(c.getContext('2d'), w, h); t.needsUpdate = true; }; t.redraw(); return t; };
  const font = (s, w = 500) => `${w} ${s}px Archivo,"Malgun Gothic",sans-serif`;
  const texts = [];

  const steel = mat(0xc4c5c8, .34, .9), dark = mat(0x1b1b1d, .5, .3), brass = mat(0xc79a5c, .42, .85), paper = mat(0xf3efe7, .9);
  const things = {}, thing = name => { const g = new T.Group(), lift = new T.Group(); g.add(lift); scene.add(g); things[name] = { g, lift, up: 0, in: 0 }; return lift; };

  // ── 책과 안경: 소개 ──
  { const g = thing('about'); let y = 0;
    [[2.5, 1.7, .36, 0x26272a, 'React', '#ecebe7', .04], [2.3, 1.6, .28, 0xe4e0d7, 'State & data flow', '#26272a', -.05], [2.05, 1.5, .32, 0xb9808a, 'CSS', '#fff4f2', .09]].forEach(([w, d, h, c, title, ink, turn]) => {
      const b = new T.Group(), cloth = mat(c, .82); b.position.y = y; b.rotation.y = turn; g.add(b);
      mesh(slab(w, d, .04, .03, .012), cloth, b); mesh(slab(w, d, .04, .03, .012), cloth, b, 0, h - .04);
      mesh(new T.BoxGeometry(w - .12, h - .07, d - .1), paper, b, 0, h / 2, -.01);
      mesh(upright(w, h, .05, .05, .015), cloth, b, 0, h / 2, d / 2 - .03);
      const t = paint(1024, Math.round(1024 * h / w), (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = ink; x.font = font(H * .42, 600); x.textBaseline = 'middle'; x.fillText(title, W * .08, H * .52); x.fillRect(W * .9, H * .2, 3, H * .6); }); texts.push(t);
      const p = mesh(new T.PlaneGeometry(w, h), mat(0xffffff, .8, 0, { map: t, transparent: true }), b, 0, h / 2, d / 2 + .023); p.castShadow = false;
      y += h; });
    const s = new T.Group(); s.position.set(.06, y + .035, .3); s.rotation.y = -.3; g.add(s); g.specs = s;
    const lens = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .16, roughness: .05 }); mats.push(lens);
    for (const k of [-1, 1]) { const r = mesh(new T.TorusGeometry(.3, .026, 14, 60), dark, s, k * .37, .29, .3); r.scale.y = .9; const l = mesh(new T.CircleGeometry(.29, 40), lens, s, k * .37, .29, .3); l.scale.y = .9; l.castShadow = false;
      rod(V(k * .66, .36, .28), V(k * .6, .33, -.6), .02, dark, s); rod(V(k * .6, .33, -.6), V(k * .58, .02, -.82), .022, dark, s); }
    rod(V(-.09, .35, .31), V(.09, .35, .31), .022, dark, s);
  }

  // ── 노트북: 작업 ──
  let screen; const coats = [0, 1, 2, 3, 4, 5].map(i => { const im = new Image(); im.src = `images/coat${i}.jpg`; im.onload = () => screen?.redraw(); return im; }); let kept = 0;
  { const g = thing('work');
    mesh(slab(3.7, 2.45, .13, .16, .03), steel, g);
    mesh(slab(3.28, 1.18, .012, .05, .004), mat(0x17171a, .8), g, 0, .125, -.42);
    const key = mat(0x2a2a2e, .62), keys = new T.InstancedMesh(slab(.205, .19, .03, .03, .008), key, 70), m = new T.Matrix4(); let n = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { const space = r === 4 && c > 3 && c < 10; if (space && c !== 4) continue; m.makeTranslation(space ? 0 : -1.5 + c * .2308, .137, -.88 + r * .226); if (space) m.scale(V(6.5, 1, 1)); keys.setMatrixAt(n++, m); }
    keys.count = n; keys.receiveShadow = true; g.add(keys);
    mesh(slab(1.25, .74, .008, .05, .003), mat(0xb6b7ba, .42, .8), g, 0, .127, .74);
    const lid = new T.Group(); lid.position.set(0, .13, -1.16); lid.rotation.x = -.24; g.add(lid); g.lid = lid;
    mesh(upright(3.7, 2.42, .075, .16, .025), steel, lid, 0, 1.21, 0);
    mesh(upright(3.6, 2.32, .01, .13, .003), mat(0x0a0a0b, .3), lid, 0, 1.21, .072);
    screen = paint(1400, 880, (x, W, H) => {
      const b = x.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#0a2246'); b.addColorStop(1, '#040c1c'); x.fillStyle = b; x.fillRect(0, 0, W, H);
      x.fillStyle = '#f5f5f0'; x.textAlign = 'left'; x.font = font(52, 700); x.fillText('YERI', 56, 88); x.font = font(26); x.textAlign = 'right'; x.fillText('6 coats left', W - 56, 84);
      coats?.forEach((im, i) => { const X = 56 + (i % 3) * 436, Y = 130 + (i / 3 | 0) * 366, w = 416, h = 346; if (im.complete && im.naturalWidth) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, X, Y, w, h); }
        if (i === kept) { x.strokeStyle = '#b9f45c'; x.lineWidth = 7; x.strokeRect(X + 3, Y + 3, w - 6, h - 6); x.fillStyle = '#b9f45c'; x.beginPath(); x.roundRect(X + w - 140, Y + 20, 120, 50, 25); x.fill(); x.fillStyle = '#101820'; x.textAlign = 'center'; x.font = font(25, 700); x.fillText('Kept', X + w - 80, Y + 54); } });
    });
    const s = mesh(new T.PlaneGeometry(3.46, 2.175), new T.MeshBasicMaterial({ map: screen, toneMapped: false }), lid, 0, 1.21, .084); s.castShadow = s.receiveShadow = false; g.face = s;
  }

  // ── 스탠드: 낮과 밤. 갓이 마우스를 따라 고개를 돌린다 ──
  const head = new T.Group(), arm = V(1.02, -1.4, 0).normalize(), aim = V(-3, .6, 2), want = aim.clone(); let spot, bulb, inner;
  { const g = thing('lamp'), black = mat(0x202124, .42, .55), A = V(0, .2, 0), B = V(.72, 1.95, 0), C = V(-.3, 3.35, 0);
    mesh(new T.LatheGeometry([[0, 0], [.7, 0], [.74, .03], [.74, .09], [.7, .13], [.14, .16], [.1, .24], [0, .24]].map(p => new T.Vector2(...p)), 72), black, g);
    for (const z of [-.075, .075]) { rod(A.clone().setZ(z), B.clone().setZ(z), .028, black, g); rod(B.clone().setZ(z), C.clone().setZ(z), .028, black, g); }
    [A, B, C].forEach(p => { const k = mesh(new T.CylinderGeometry(.095, .095, .26, 32), brass, g, p.x, p.y, p.z); k.rotation.x = Math.PI / 2; });
    head.position.copy(C); g.add(head); const cup = new T.Group(); cup.position.z = .2; head.add(cup); // 갓을 관절 앞으로 빼서 속에 관절과 대가 들어오지 않게 한다
    const lathe = (pts, m) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 80).rotateX(Math.PI / 2), m, cup);
    lathe([[0, -.3], [.1, -.3], [.15, -.26], [.17, -.05], [.2, .05], [.36, .24], [.56, .56], [.66, .86], [.68, .87], [.675, .89]], black).material = mat(0x202124, .42, .55, { side: T.DoubleSide });
    inner = mat(0xf4efe6, .6, 0, { side: T.DoubleSide, emissive: 0xffb469, emissiveIntensity: 0 }); lathe([[0, .07], [.19, .08], [.34, .26], [.54, .57], [.655, .87]], inner).castShadow = false;
    bulb = mat(0xfff6e6, .3, 0, { emissive: 0xffd9a0, emissiveIntensity: 0 }); mesh(new T.SphereGeometry(.17, 32, 24), bulb, cup, 0, 0, .42).castShadow = false;
    spot = new T.SpotLight(0xffbd78, 0, 0, .8, .85, 1.5); spot.position.set(0, 0, .5); spot.target.position.set(0, 0, 4); cup.add(spot, spot.target);
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = .3; spot.shadow.radius = 5; spot.shadow.bias = -.001; spot.shadow.normalBias = .02;
  }

  // ── 편지꽂이: 연락 ──
  { const g = thing('contact'), wire = mat(0x232427, .45, .6);
    mesh(slab(2.2, .95, .07, .12, .02), wire, g);
    const front = mesh(upright(2.1, .62, .05, .12, .015), wire, g, 0, .36, .36); front.rotation.x = -.06; mesh(upright(2.1, 1.15, .05, .12, .015), wire, g, 0, .62, -.42).rotation.x = -.08;
    const env = (z, y, tilt, c, draw) => { const e = new T.Group(); e.position.set(0, y, z); e.rotation.set(-.1, 0, tilt); g.add(e); mesh(upright(1.95, 1.32, .03, .03, .008), mat(c, .92), e);
      const t = paint(975, 660, draw); texts.push(t); const p = mesh(new T.PlaneGeometry(1.95, 1.32), mat(0xffffff, .92, 0, { map: t, transparent: true }), e, 0, 0, .032); p.castShadow = false; return e; };
    const flap = (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#0002'; x.lineWidth = 4; x.beginPath(); x.moveTo(8, 12); x.lineTo(W / 2, H * .56); x.lineTo(W - 8, 12); x.stroke(); };
    env(-.28, 1.28, .05, 0xb9808a, flap); env(-.05, 1.08, -.045, 0xd9d3c6, flap);
    g.letter = env(.17, .9, .02, 0xf6f3ec, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#26272a'; x.font = font(56, 600); x.fillText('To Jaeeun', 64, 116); x.fillStyle = '#00000022'; x.fillRect(66, 158, 250, 4); x.fillRect(66, 200, 190, 4);
      x.fillStyle = '#b9808a'; x.fillRect(W - 184, 48, 128, 156); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(W - 172, 60, 104, 132); x.fillStyle = '#fff'; x.font = font(56, 700); x.textAlign = 'center'; x.fillText('JE', W - 120, 146); x.textAlign = 'left';
      x.strokeStyle = '#26272a88'; x.lineWidth = 4; x.beginPath(); x.arc(W - 230, 170, 58, 0, 7); x.stroke(); for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(W - 420, 150 + i * 20); x.quadraticCurveTo(W - 360, 138 + i * 20, W - 290, 152 + i * 20); x.stroke(); } });
  }

  // 바닥 그림자와 불빛 웅덩이
  const radial = stops => paint(512, 512, (x, W) => { const g = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.clearRect(0, 0, W, W); x.fillRect(0, 0, W, W); });
  const soft = radial([[0, 'rgba(0,0,0,.6)'], [.45, 'rgba(0,0,0,.34)'], [1, 'rgba(0,0,0,0)']]);
  const catcher = new T.ShadowMaterial({ opacity: .2 });
  for (const [k, w, d] of [['about', 3.3, 2.7], ['work', 4.7, 3.5], ['lamp', 2, 2], ['contact', 2.9, 1.7]]) {
    const f = new T.Mesh(new T.PlaneGeometry(16, 4.4).rotateX(-Math.PI / 2), catcher); f.receiveShadow = true; f.position.y = -.004; things[k].floor = f;
    const s = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })); s.position.y = .003; things[k].blob = s; things[k].g.add(s);
  }
  things.lamp.g.add(things.lamp.floor); things.about.g.add(things.about.floor);
  const pool = new T.Mesh(new T.PlaneGeometry(9, 5.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: radial([[0, 'rgba(255,186,116,.62)'], [.3, 'rgba(235,146,78,.34)'], [.65, 'rgba(170,90,40,.1)'], [1, 'rgba(120,60,20,0)']]), transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); pool.renderOrder = -1; scene.add(pool);

  const sun = new T.DirectionalLight(0xfff8ee, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = .03; sun.shadow.bias = -.0004; scene.add(sun, sun.target);
  const side = new T.PointLight(0xffa860, 0, 14, 1.6); scene.add(side);

  // ── 화면 크기에 맞춘 배치 ──
  const WIDE = { about: [-5.15, 0], work: [-1.35, 0], lamp: [2.35, 0], contact: [5.15, 0] }, NARROW = { work: [-1.35, 4.5], lamp: [2.05, 4.5], about: [-1.55, 0], contact: [1.75, 0] };
  let W = 1, H = 1, narrow = false;
  const size = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; narrow = W < 760;
    const at = narrow ? NARROW : WIDE; if (narrow) at.work[1] = at.lamp[1] = 4.5; for (const k in at) { things[k].g.position.set(at[k][0], at[k][1], 0); things[k].y = at[k][1]; things[k].g.rotation.y = -at[k][0] * (narrow ? .02 : .012); }
    if (narrow && !things.contact.floor.parent) { things.contact.g.add(things.contact.floor); }
    gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false);
    const tan = Math.tan(Math.PI / 18), pad = narrow ? 32 : 128, wide = narrow ? 6.7 : 13.2, tall = narrow ? 8.6 / .6 : 4 / .5;
    let dist = Math.max(wide * W / Math.max(1, W - pad) / (2 * tan * W / H), tall / (2 * tan));
    const aimCam = () => {
      cam.aspect = W / H; cam.clearViewOffset(); cam.position.set(0, dist * .17 + 1.4, dist); cam.lookAt(0, 1.4, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const foot = (1 - V(0, 0, 1.2).project(cam).y) / 2 * H, goal = H - (narrow ? 142 : 168); cam.setViewOffset(W, H, 0, foot - goal, W, H); cam.updateMatrixWorld();
    };
    aimCam();
    // 휴대폰: 노트북과 스탠드가 이름을 덮지 않을 때까지 위아래 간격을 좁히고 조금씩 멀어진다
    if (narrow) {
      const name = document.querySelector('h1'), limit = name.offsetTop + name.offsetHeight + 14, Y = y => (1 - V(0, y, 0).project(cam).y) / 2 * H;
      for (const k of ['work', 'lamp']) things[k].top ??= new T.Box3().setFromObject(things[k].g).max.y - things[k].g.position.y;
      const high = Math.max(things.work.top, things.lamp.top);
      for (let n = 0; n < 60; n++) {
        const unit = Y(0) - Y(1), shelf = Math.min(4.5, 2.35 + 58 / unit); at.work[1] = at.lamp[1] = shelf;
        if (Y(shelf + high) >= limit) break;
        dist *= 1.02; aimCam();
      }
      while (at.work[1] < 4.5 && Y(at.work[1] + .1 + high) >= limit + 10) at.work[1] = at.lamp[1] += .1;
      for (const k of ['work', 'lamp']) things[k].g.position.y = things[k].y = at[k][1];
    }
    sun.position.set(-6, 13, 9); sun.target.position.set(0, narrow ? 2.5 : .5, 0); const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -7; c.near = 1; c.far = 34; c.updateProjectionMatrix();
    place(); wake();
  };
  const place = () => { cam.updateMatrixWorld(); for (const k in tags) { const p = V(things[k].g.position.x, things[k].y, 1.3).project(cam); tags[k].style.transform = `translate(${((p.x + 1) / 2 * W).toFixed(1)}px,${((1 - p.y) / 2 * H + 12).toFixed(1)}px) translateX(-50%)`; } };

  // ── 움직임 ──
  let dip = 0, dipV = 0, dark01 = 0, night = 0, hover = null, raf = 0, last = 0, born = 0, seen = true, beat = 0;
  const ray = new T.Raycaster(), ptr = new T.Vector2(), plane = new T.Plane(V(0, 0, 1), -2.2);
  const under = (x, y) => { ptr.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ptr, cam); return ray; };
  const hit = (x, y) => { under(x, y); for (const h of ray.intersectObjects(Object.values(things).map(t => t.lift), true)) for (let o = h.object; o; o = o.parent) for (const k in things) if (things[k].lift === o) return k; return null; };
  const point = (x, y) => { under(x, y).ray.intersectPlane(plane, want); wake(); };
  const frame = now => {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; born += dt;
    const go = (a, b, s) => calm.matches ? b : a + (b - a) * (1 - Math.exp(-dt * s));
    dark01 = go(dark01, night, 5); aim.lerp(want, calm.matches ? 1 : 1 - Math.exp(-dt * 6));
    let i = 0, busy = Math.abs(dark01 - night) > .002 || aim.distanceTo(want) > .01;
    for (const k of ['work', 'lamp', 'about', 'contact']) { const t = things[k], e = calm.matches || !api.arrive ? 1 : Math.max(0, Math.min(1, (born - .35 - i++ * .13) / .8)), s = 1 - Math.pow(1 - e, 4); t.up = go(t.up, hover === k ? .14 : 0, 10); t.lift.position.y = t.up + (1 - s) * 1.6; t.lift.visible = e > 0; t.lift.scale.setScalar(.9 + s * .1); t.blob.material.opacity = s * (1 - t.up * 2) * (1 - dark01 * .1); if (e < 1 || Math.abs(t.up - (hover === k ? .14 : 0)) > .002) busy = true; }
    // 갓이 대를 파고들지 않도록, 대와 50도보다 가까워지면 그 바깥까지만 돌린다
    const from = head.getWorldPosition(V(0, 0, 0)), to = aim.clone().sub(from).normalize(), c = to.dot(arm), low = Math.cos(.87);
    if (c > low) to.addScaledVector(arm, -c).normalize().multiplyScalar(Math.sin(.87)).addScaledVector(arm, low);
    head.lookAt(from.add(to)); dipV += (-dip * 150 - dipV * 9) * dt; dip += dipV * dt; head.rotateX(dip);
    if (now - beat > 1600 && !calm.matches) { beat = now; kept = (kept + 1) % 6; screen.redraw(); }
    const d = dark01; mats.forEach(m => { m.envMapIntensity = .8 - d * .6; });
    sun.intensity = 2.3 * (1 - d) + .05 * d; catcher.opacity = (d > .5 ? .34 : .17) * Math.abs(1 - 2 * d); sun.castShadow = d <= .5; spot.castShadow = d > .5; spot.intensity = d * 95; bulb.emissiveIntensity = d * 5; inner.emissiveIntensity = d * 1.5;
    side.intensity = d * 16; head.getWorldPosition(side.position); side.position.y -= .6; side.position.z += 1.4;
    things.work.lift.face.material.color.setScalar(1 - d * .25);
    const lp = things.lamp.g.position; pool.material.opacity = d; pool.position.set(lp.x + (Math.max(-7, Math.min(7, aim.x)) - lp.x) * .42, things.lamp.y + .001, .5);
    gl.render(scene, cam);
    if (seen && !document.hidden && !calm.matches) raf = requestAnimationFrame(frame); else if (busy) wake();
  };
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(canvas); document.addEventListener('visibilitychange', wake);
  new ResizeObserver(size).observe(canvas); document.fonts.load(font(40, 600), 'Jaeeun').then(() => { texts.forEach(t => t.redraw()); screen.redraw(); wake(); });
  const setHover = k => { if (k === hover) return; hover = k; for (const n in tags) tags[n].classList.toggle('on', n === k); canvas.style.cursor = k ? 'pointer' : ''; wake(); };
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); if (e.pointerType === 'mouse') setHover(hit(e.clientX - r.left, e.clientY - r.top)); });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('click', e => { const r = canvas.getBoundingClientRect(), k = hit(e.clientX - r.left, e.clientY - r.top); if (k) onPick(k); else point(e.clientX - r.left, e.clientY - r.top); });
  for (const k in tags) { tags[k].addEventListener('pointerenter', () => setHover(k)); tags[k].addEventListener('pointerleave', () => setHover(null)); tags[k].addEventListener('focus', () => setHover(k)); tags[k].addEventListener('blur', () => setHover(null)); }
  // 노트북의 화면 속 윤곽선. 펫(pet.js)이 올라앉거나 뒤에 숨을 때 쓴다
  const laptop = () => {
    if (!W || !H) return null;
    const g = things.work.lift, r = canvas.getBoundingClientRect(); g.updateWorldMatrix(true, true);
    const at = (o, x, y, z) => { const p = V(x, y, z).applyMatrix4(o.matrixWorld).project(cam); return [r.left + (p.x + 1) / 2 * W, r.top + (1 - p.y) / 2 * H]; };
    const arc = (cx, from) => [0, 1, 2, 3, 4].map(i => { const a = from - i * Math.PI / 8; return at(g.lid, cx + Math.cos(a) * .16, 2.26 + Math.sin(a) * .16, -.03); });
    const left = arc(-1.69, Math.PI), right = arc(1.69, Math.PI / 2);
    return { hinge: at(g.lid, 0, 0, .04)[1], left, right, outline: [at(g.lid, -1.85, 0, .04), ...left, ...right, at(g.lid, 1.85, 0, .04), at(g, 1.85, .13, -1.2), at(g, 1.85, 0, 1.22), at(g, -1.85, 0, 1.22), at(g, -1.85, .13, -1.2)] };
  };
  // 펫이 올라설 책 더미와 스탠드 관절, 편지가 날아오를 자리
  const spots = () => {
    if (!W || !H) return {};
    const r = canvas.getBoundingClientRect(), on = (k, x, y, z, w) => { const o = things[k].lift; o.updateWorldMatrix(true, true); const at = X => { const p = V(X, y, z).applyMatrix4(o.matrixWorld).project(cam); return [r.left + (p.x + 1) / 2 * W, r.top + (1 - p.y) / 2 * H]; }, a = at(x - w), b = at(x + w); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, w: (b[0] - a[0]) / 2 }; };
    return { books: on('about', 0, .96, .7, .95), specs: on('about', -.03, 1.285, .55, .37), lamp: { ...on('lamp', -.3, 3.5, 0, .4), tilt: head.getWorldDirection(V(0, 0, 0)).toArray() }, letter: on('contact', 0, .9, .2, .975) };
  };
  const api = { arrive: false, laptop, spots, glasses(v) { things.about.lift.specs.visible = v; wake(); }, letter(v) { things.contact.lift.letter.visible = v; wake(); }, nod() { if (!calm.matches) dipV += 2.4; wake(); }, point, night(on, now) { night = on ? 1 : 0; if (now) dark01 = night; wake(); }, size };
  size(); return api;
};
