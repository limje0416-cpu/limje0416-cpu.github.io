// 책상용 유선 마우스 모양 커서. 선 끝이 실제로 눌리는 지점이다.
// 진짜 마우스가 움직이면 나타난다. 휴대폰에서는 톡 누를 때만 잠깐 나타난다.
{
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const body = '18,20 42,20 54,32 54,74 42,88 18,88 6,74 6,32';
  const cur = document.createElement('div');
  cur.className = 'mouse'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = `<svg viewBox="0 0 60 96">
    <g class="halo"><path d="M30 1v18"/><polygon points="${body}"/></g>
    <path class="cord" d="M30 1v14"/><path class="ink" d="M23 13h14v8H23z"/>
    <polygon class="shell" points="${body}"/>
    <path class="ink key l" d="M18 20h10.500v30H6V32z"/><path class="ink key r" d="M42 20H31.500v30H54V32z"/>
    <path class="slot" d="M26 25h8l4 4v12l-4 4h-8l-4-4V29z"/><path class="ink" d="M27.500 28h5l2.500 2.500v9L32.500 42h-5L25 39.500v-9z"/>
    <path class="wheel" d="M30 30.500v5"/>
  </svg><span></span>`;
  const svg = cur.firstChild, chip = cur.lastChild, wheel = cur.querySelector('.wheel');
  document.body.append(cur);

  let x = 0, y = 0, lastX = 0, turn = 0, spin = 0, raf = 0, on = false, roll = 0;

  // 마우스가 선에 매달린 것처럼 살짝 흔들린다
  const swing = () => {
    const push = Math.max(-24, Math.min(24, (x - lastX) * 1.1)); lastX = x;
    spin = (spin + (push - turn) * .16) * .78; turn += spin;
    if (Math.abs(turn) + Math.abs(spin) < .05) { turn = spin = 0; raf = 0; } else raf = requestAnimationFrame(swing);
    svg.style.rotate = turn.toFixed(2) + 'deg';
  };
  const things = { work: 'See my work', about: 'About me', contact: 'Write to me' };
  const say = t => {
    if (t.id === 'desk') { const k = document.querySelector('.tags .on')?.dataset.thing; return k === 'lamp' ? document.querySelector('[data-thing=lamp]').textContent : things[k] || ''; }
    return t.closest('[data-say]')?.dataset.say || (t.closest('.cmp') ? 'Drag' : '');
  };
  const look = () => {
    const t = document.elementFromPoint(x, y); if (!t) return;
    const text = say(t);
    if (text) chip.textContent = text;
    cur.classList.toggle('says', !!text);
    cur.classList.toggle('big', innerHeight - y > 90 && !!(text || t.closest('a,button,input')));
    cur.classList.toggle('flip', x > innerWidth - 190);
  };
  const show = v => { on = v; root.classList.toggle('has-mouse', v); };

  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!on) { lastX = x; cur.classList.remove('touch', 'tap'); show(true); }
    cur.style.transform = `translate(${x}px,${y}px)`;
    look();
    if (!calm.matches) raf ||= requestAnimationFrame(swing);
  });
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') cur.classList.add(e.button === 2 ? 'right' : 'left'); else show(false); }, true);
  for (const t of ['pointerup', 'pointercancel', 'dragend']) document.addEventListener(t, () => setTimeout(() => cur.classList.remove('left', 'right'), 140), true);
  root.addEventListener('mouseleave', () => show(false));

  // 휴대폰: 톡 누르면 손가락 바로 위에 나타나 딸깍하고 사라진다. 화면을 밀 때는 나오지 않는다.
  let gone = 0;
  document.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(gone); svg.style.rotate = '0deg';
    cur.classList.remove('says', 'big', 'flip'); cur.classList.add('touch', 'tap', 'left');
    const tx = Math.max(24, Math.min(innerWidth - 24, e.clientX)), ty = e.clientY > 110 ? e.clientY - 92 : e.clientY + 34;
    cur.style.transform = `translate(${tx}px,${ty}px)`;
    gone = setTimeout(() => cur.classList.remove('tap'), 650);
  }, true);

  // 스크롤하면 휠이 굴러간다
  let was = new WeakMap(), queued = false;
  document.addEventListener('scroll', e => {
    const s = e.target === document ? root : e.target, now = s.scrollTop;
    roll += (now - (was.get(s) ?? now)) * .05; was.set(s, now);
    wheel.style.transform = `translateY(${(((roll % 6) + 6) % 6 - 1).toFixed(2)}px)`;
    if (on && !queued) { queued = true; requestAnimationFrame(() => { queued = false; look(); }); }
  }, { capture: true, passive: true });

  // 작업물 창이 열리면 그 안으로 옮겨서 창에 가려지지 않게 한다
  const move = () => (document.querySelector('dialog[open]') || document.body).append(cur);
  for (const d of document.querySelectorAll('dialog')) new MutationObserver(move).observe(d, { attributes: true, attributeFilter: ['open'] });
  move();

  // 작업 사진은 마우스 쪽으로 살짝 기운다
  if (!calm.matches) for (const a of document.querySelectorAll('.job>a')) {
    a.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = a.getBoundingClientRect(); a.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); a.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); });
    a.addEventListener('pointerleave', () => { a.style.setProperty('--rx', '0deg'); a.style.setProperty('--ry', '0deg'); });
  }
}
