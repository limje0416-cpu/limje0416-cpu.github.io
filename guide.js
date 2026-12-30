// 펫이 안내판 위에 서서 페이지를 순서대로 소개한다.
{
// ───────── 대사는 여기만 고치면 됩니다 ─────────
// 처음 건네는 말과 버튼 [말, 시작 버튼, 거절 버튼]
const INVITE = ['제 책상에 놀러 오셨네요. 같이 둘러볼래요?', '좋아요', '혼자 볼게요'];
// 함께 둘러보는 순서 [비출 곳, 하는 말]
const TOUR = [
  ['', '안녕하세요, 저는 Product Engineer 임재은이에요. 하나씩 보여 드릴게요.'],
  ['#about h2', '제가 제일 먼저 하는 일이에요. 화면을 그리기 전에, 상태를 누가 관리할지부터 정해요.'],
  ['#about dl', 'AI에게는 초안을 맡겨요. 직접 눌러 보고, 줄이고, 고치고, 마지막에 결정하는 건 저예요.'],
  ['.job>a', '다섯 명이 만든 YERI예요. 저는 상품 목록과 보호 버튼, 복원 팝업을 맡았어요.'],
  ['#mail', '여기까지예요. 더 궁금한 게 있으면 편하게 메일 주세요!'],
];
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)');
const make = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; document.body.append(e); return e; };
const start = () => {
  const say = make('div', 'say', '<p></p><div></div>'), [line, btns] = say.children, spot = make('i', 'spot'), live = make('p', 'live'); live.setAttribute('aria-live', 'polite');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── 한 글자씩 말하기. 자리는 처음부터 다 차지해서 말풍선 크기가 흔들리지 않는다 ──
  let typing = 0, full = null;
  const type = (p, text, done) => {
    clearInterval(typing); live.textContent = text; let i = 0;
    const put = () => { p.textContent = text.slice(0, i); if (i < text.length) { const u = document.createElement('u'); u.textContent = text.slice(i); p.append(u); } };
    full = () => { clearInterval(typing); typing = 0; full = null; i = text.length; put(); done?.(); };
    if (calm.matches) return full(); put(); typing = setInterval(() => { if (++i >= text.length) full(); else put(); }, 32);
  };
  const hush = () => { clearInterval(typing); typing = 0; full = null; };

  // ── 말풍선은 머리 위에, 자리가 없으면 옆에 ──
  let raf = 0, target = null;
  const place = () => {
    raf = 0; const n = pet.now, w = say.offsetWidth, h = say.offsetHeight, up = n.y - n.tall - h - 12, side = up < 8;
    const x = side ? (n.x > n.W / 2 ? n.x - n.half - w - 6 : n.x + n.half + 6) : n.x - w / 2, X = clamp(x, 12, n.W - w - 12), Y = side ? clamp(n.y - n.tall, 8, Math.max(8, n.H - h - 12)) : up;
    say.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; say.style.setProperty('--tail', clamp(n.x - X, 18, w - 18) + 'px'); say.classList.toggle('side', side);
    if (target) { const r = target.getBoundingClientRect(), p = 14, l = Math.max(6, r.left - p); spot.style.cssText = `transform:translate(${l}px,${r.top - p}px);width:${Math.min(n.W - 6, r.right + p) - l}px;height:${r.height + p * 2}px`; }
    if (say.classList.contains('on') || target) raf = requestAnimationFrame(place);
  };
  const track = () => { raf ||= requestAnimationFrame(place); };
  const light = sel => { const t = sel && $(sel); spot.className = 'spot' + (t ? ' on' : ''); target = t || null; track(); };
  const bubble = (text, buttons) => {
    btns.replaceChildren(...buttons.map(([t, f, c = '']) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c; b.onclick = f; return b; }));
    say.classList.add('on'); type(line, text); track();
  };
  const quiet = () => { hush(); say.classList.remove('on'); };
  const middle = () => { if (!target) return null; const r = target.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // 글과 링크를 가장 덜 가리는 자리를 찾는다. b는 말풍선의 대략적인 크기
  const clear = (b = [320, 110]) => {
    const n = pet.now, foot = n.H - 7, things = [...document.querySelectorAll('main :is(h2,p,dt,dd,a,img)')].map(e => [e.getBoundingClientRect(), e.tagName === 'A' ? 4 : 1]).filter(([r]) => r.width && r.bottom > 0 && r.top < n.H);
    const hit = (l, t, r, d) => things.reduce((s, [q, k]) => s + k * Math.max(0, Math.min(r, q.right) - Math.max(l, q.left)) * Math.max(0, Math.min(d, q.bottom) - Math.max(t, q.top)), 0);
    let best = n.x, low = Infinity;
    for (let i = 0; i <= 16; i++) { const x = n.half + (n.W - 2 * n.half) * i / 16, l = clamp(x - b[0] / 2, 12, n.W - b[0] - 12), top = foot - n.tall; const c = hit(x - n.half, top, x + n.half, foot) + hit(l, top - b[1], l + b[0], top) + Math.abs(x - n.x) * 6; if (c < low) low = c, best = x; }
    return best;
  };
  // 펫을 앞으로 불러내고, 도착하면 말하게 한다
  const call = (x, speak) => { let spoken = false, X = null; pet.say({ x: () => X ??= x(), talking: () => !!typing, look: middle, ready() { if (!spoken) { spoken = true; speak(); } } }); };
  const free = () => { quiet(); pet.say(null); };
  // 첫인사(노트북 뒤에서 나와 손 흔들기)가 끝난 뒤에
  const greeted = f => { const t = setInterval(() => { if (pet.now.state !== 'hello' || calm.matches) { clearInterval(t); f(); } }, 200); };
  const go = sel => { const t = sel && $(sel); if (!t) return scrollTo({ top: 0 }); const r = t.getBoundingClientRect(), room = innerHeight - tour.offsetHeight - 24 - pet.now.tall; scrollTo({ top: r.top + scrollY - Math.max(28, (room - r.height) / 2) }); };
  // ── 함께 둘러보기 ──
  const tour = make('section', 'tour', '<b>임재은</b><p></p><div><span></span><button type="button">그만 보기</button><button type="button">이전</button><button type="button" class="next">다음</button></div>');
  tour.setAttribute('aria-label', '함께 둘러보기'); tour.inert = true; const text = tour.querySelector('p'), count = tour.querySelector('span'), [stop, prev, next] = tour.querySelectorAll('button'), nav = $('nav'); let at = 0;
  const open = on => { tour.classList.toggle('on', on); tour.inert = !on; nav.inert = on; document.body.classList.toggle('touring', on); window.petFloor = on ? tour : null; };
  const show = i => { at = i; const [sel, t] = TOUR[i]; count.textContent = `${i + 1} / ${TOUR.length}`; prev.disabled = !i; next.textContent = i === TOUR.length - 1 ? '끝내기' : '다음'; light(sel); go(sel); type(text, t); };
  const end = () => { hush(); light(''); open(false); pet.say(null); };
  const begin = () => { asking = false; clearTimeout(timer); quiet(); open(true); call(() => tour.getBoundingClientRect().left + pet.now.half + 14, () => {}); show(0); next.focus({ preventScroll: true }); };
  next.onclick = () => full ? full() : at < TOUR.length - 1 ? show(at + 1) : end(); prev.onclick = () => at && show(at - 1); stop.onclick = end;
  addEventListener('keydown', e => { if (e.key === 'Escape' && tour.classList.contains('on')) end(); });
  let timer = 0, asking = false, askedAt = 0;
  const leave = () => { asking = false; clearTimeout(timer); free(); };
  const invite = () => { asking = true; askedAt = scrollY; call(() => clear([320, 180]), () => { if (!asking) return free(); bubble(INVITE[0], [[INVITE[1], begin], [INVITE[2], leave, 'line']]); clearTimeout(timer); timer = setTimeout(leave, 15000); }); };
  // 대답하지 않고 아래로 내려가면 따라다니며 조르지 않는다
  addEventListener('scroll', () => { if (asking && scrollY > askedAt + innerHeight * .5) leave(); }, { passive: true });
  greeted(() => { if (scrollY < innerHeight * .4 && !$('dialog[open]')) invite(); });
  // 말풍선이 떠 있을 때 펫을 끌면 놀고 싶은 것이니 권유를 거둔다
  $('.pet button').addEventListener('pointermove', () => { if (asking && pet.now.state === 'drag') leave(); });
  // 펫을 누르면 먼저 반응하고, 다시 안내를 권한다. 책 위에서는 안경만 쓰고 벗는다
  pet.poked(() => {
    if (tour.classList.contains('on')) { full?.(); return true; } if (asking) { if (pet.now.on !== 'books') return true; leave(); return false; }
    if (pet.now.on !== 'books') { const t = setInterval(() => { if (pet.now.state === 'react' && !calm.matches) return; clearInterval(t); if (pet.now.state !== 'drag' && !tour.classList.contains('on')) invite(); }, 200); }
    return false;
  });
};
const t = setInterval(() => { if (document.querySelector('.pet-room')) { clearInterval(t); start(); } }, 100);
}
