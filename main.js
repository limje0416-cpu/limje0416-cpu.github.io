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
const label = () => { const on = 'night' in root.dataset, t = on ? 'Lights on' : 'Lights off'; $('#light span').textContent = t; tags.lamp.textContent = t; $('#light').setAttribute('aria-pressed', on); };
const toggle = () => { const on = !('night' in root.dataset); if (on) root.dataset.night = ''; else delete root.dataset.night; try { localStorage.setItem('desk-night', on ? '1' : '0'); } catch {} desk?.night(on); label(); };
$('#light').addEventListener('click', toggle); tags.lamp.addEventListener('click', toggle);
desk?.night('night' in root.dataset, true); label();

// 스탠드 갓과 이름 위의 불빛이 같은 곳을 향한다
const shine = (x, y) => { const r = hero.getBoundingClientRect(), n = h1.getBoundingClientRect(); desk?.point(x - r.left, y - r.top); h1.style.setProperty('--lx', x - n.left + 'px'); h1.style.setProperty('--ly', y - n.top + 'px'); };
hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') shine(e.clientX, e.clientY); });
hero.addEventListener('pointerdown', e => shine(e.clientX, e.clientY));

// ── 작업물 ──
$('#work').innerHTML = PROJECTS.map(p => `<article class="job"><div><h2>${esc(p.name)}</h2><p class="tagline">${esc(p.line)}</p><p>${esc(p.intro)}</p><a class="go" href="${esc(p.page)}">Open the work</a><a class="go line" href="${esc(p.live)}" target="_blank" rel="noopener">Visit the live site</a></div><a href="${esc(p.page)}" data-say="Open the work" aria-label="Open the work: ${esc(p.name)}"><img src="${esc(p.cover[0])}" alt="${esc(p.cover[1])}" width="1280" height="800"></a></article>`).join('');

// 지금 보고 있는 구역을 메뉴에 표시
const spy = new IntersectionObserver(es => es.forEach(e => { const a = $(`nav a[data-spy="${e.target.id}"]`); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -50% 0px' });
['#work', '#about', '#contact'].forEach(s => spy.observe($(s)));

$('#mail').innerHTML = `<a href="mailto:${esc(EMAIL)}" data-say="Write to me"><small>Email</small>${esc(EMAIL)}</a><a href="${esc(GITHUB)}" target="_blank" rel="noopener" data-say="See my code"><small>GitHub</small>${esc(GITHUB.replace('https://github.com/', ''))}</a>`;

// 예전 #yeri 주소로 들어오면 새 페이지로 보낸다
const old = () => { const p = PROJECTS.find(p => '#' + p.id === location.hash); if (p) location.replace(p.page); };
addEventListener('hashchange', old); old();
}
