{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)');

// ── 책상 ──
const tags = Object.fromEntries($$('[data-thing]').map(a => [a.dataset.thing, a])), hero = $('#top'), h1 = $('h1');
$$('h1 span').forEach((s, i) => s.style.setProperty('--d', i));
let desk = null;
const pick = k => k === 'lamp' ? toggle() : k === 'contact' && window.openLetter ? openLetter() : $('#' + k).scrollIntoView();
try { desk = makeDesk({ canvas: $('#desk'), tags, onPick: pick, calm }); } catch (e) { hero.classList.add('flat'); console.info('3D is unavailable, showing the text menu instead.'); }
if (desk && !calm.matches && scrollY < 10 && !location.hash) { desk.arrive = true; hero.classList.add('arrive'); $('main').classList.add('arrive'); }

window.desk3d = desk; // 펫이 노트북 위치를 물어본다

// ── 불 ──
const label = () => { const on = 'night' in root.dataset, t = on ? 'Lights on' : 'Lights off'; $('#light span').textContent = t; tags.lamp.textContent = t; $('#light').setAttribute('aria-pressed', on); $('#light').dataset.say = t; };
const toggle = () => { const on = !('night' in root.dataset); if (on) root.dataset.night = ''; else delete root.dataset.night; try { localStorage.setItem('desk-night', on ? '1' : '0'); } catch {} desk?.night(on); label(); };
$('#light').addEventListener('click', toggle); tags.lamp.addEventListener('click', toggle);
desk?.night('night' in root.dataset, true); label();

// 스탠드 갓과 이름 위의 불빛이 같은 곳을 향한다
const shine = (x, y) => { const r = hero.getBoundingClientRect(), n = h1.getBoundingClientRect(); desk?.point(x - r.left, y - r.top); h1.style.setProperty('--lx', x - n.left + 'px'); h1.style.setProperty('--ly', y - n.top + 'px'); };
hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') shine(e.clientX, e.clientY); });
hero.addEventListener('pointerdown', e => shine(e.clientX, e.clientY));

// ── 작업물 ──
$('#work').innerHTML = PROJECTS.map(p => `<article class="job"><div><h2>${esc(p.name)}</h2><p class="tagline">${esc(p.line)}</p><p>${esc(p.intro)}</p><a class="go" href="${esc(p.page)}">Open the work</a><a class="go line" href="${esc(p.live)}" target="_blank" rel="noopener">Visit the live site</a></div><a href="${esc(p.page)}" data-say="Open the work" aria-label="Open the work: ${esc(p.name)}"><img src="${esc(p.cover[0])}" alt="${esc(p.cover[1])}" width="1280" height="800"></a></article>`).join('');

// 지금 보고 있는 구역을 메뉴에 표시. 검은 칸은 그 메뉴 자리로 미끄러진다
const fill = $('nav .fill'), slide = () => {
  const a = $('nav a[aria-current]'); if (!a) return fill.classList.remove('on');
  fill.classList.toggle('jump', !fill.classList.contains('on')); // 처음 나타날 때는 제자리에서
  fill.style.width = a.offsetWidth + 'px'; fill.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`; fill.classList.add('on');
};
new ResizeObserver(slide).observe($('nav'));
const spy = new IntersectionObserver(es => { es.forEach(e => { const a = $(`nav a[data-spy="${e.target.id}"]`); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); slide(); }, { rootMargin: '-50% 0px -50% 0px' });
['#work', '#about', '#contact'].forEach(s => spy.observe($(s)));

$('#mail').innerHTML = `<a href="mailto:${esc(EMAIL)}" data-say="Write to me"><small>Email</small>${esc(EMAIL)}</a><a href="${esc(GITHUB)}" target="_blank" rel="noopener" data-say="See my code"><small>GitHub</small>${esc(GITHUB.replace('https://github.com/', ''))}</a>`;

// 내리면 메뉴가 아래로 숨고, 올리면 다시 나온다. 맨 위에서는 늘 보인다
let was = null, ready = Infinity; // #work 같은 주소로 들어올 때 저절로 내려가는 동안은 메뉴를 그대로 둔다
addEventListener('load', () => { ready = performance.now() + 1500; });
addEventListener('scroll', () => {
  const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight)); // 끝에서 튕기는 스크롤은 세지 않는다
  if (performance.now() < ready) { was = y; return; } if (y < 40) $('nav').classList.remove('away'); else if (was !== null && Math.abs(y - was) < 6) return; else if (was !== null) $('nav').classList.toggle('away', y > was);
  was = y;
}, { passive: true });

// 마우스가 박스에 다가오면 가까운 쪽 테두리가 진해진다
let near = 0, at = null;
const rim = () => { near = 0; $$('.beam').forEach(b => {
  const r = b.getBoundingClientRect(), x = at ? at[0] - r.left : 0, y = at ? at[1] - r.top : 0;
  const far = Math.hypot(Math.max(-x, 0, x - r.width), Math.max(-y, 0, y - r.height));
  b.style.setProperty('--near', at ? Math.max(0, 1 - far / 130).toFixed(2) : 0); if (at) { b.style.setProperty('--bx', x + 'px'); b.style.setProperty('--by', y + 'px'); }
}); };
const aim = p => { at = p; near ||= requestAnimationFrame(rim); };
['pointermove', 'pointerdown'].forEach(t => addEventListener(t, e => aim([e.clientX, e.clientY]), { passive: true }));
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (e.pointerType !== 'mouse') aim(null); }));
root.addEventListener('pointerleave', () => aim(null));

// 예전 #yeri 주소로 들어오면 새 페이지로 보낸다
const old = () => { const p = PROJECTS.find(p => '#' + p.id === location.hash); if (p) location.replace(p.page); };
addEventListener('hashchange', old); old();
}
