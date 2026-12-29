{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)');

// ── 책상 ──
const tags = Object.fromEntries($$('[data-thing]').map(a => [a.dataset.thing, a])), hero = $('#top'), h1 = $('h1');
$$('h1 span').forEach((s, i) => s.style.setProperty('--d', i));
let desk = null;
const pick = k => k === 'lamp' ? toggle() : $('#' + k).scrollIntoView();
try { desk = makeDesk({ canvas: $('#desk'), tags, onPick: pick, calm }); } catch (e) { hero.classList.add('flat'); console.info('3D is unavailable, showing the text menu instead.'); }
if (desk && !calm.matches && scrollY < 10 && !location.hash) { desk.arrive = true; hero.classList.add('arrive'); $('main').classList.add('arrive'); }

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
$('#work').innerHTML = PROJECTS.map(p => `<article class="job"><div><h2>${esc(p.name)}</h2><p class="tagline">${esc(p.line)}</p><p>${esc(p.intro)}</p><a class="go" href="#${esc(p.id)}">Open the work</a><a class="go line" href="${esc(p.live)}" target="_blank" rel="noopener">Visit the live site</a></div><a href="#${esc(p.id)}" data-say="Open the work" aria-label="Open the work: ${esc(p.name)}"><img src="${esc(p.cover[0])}" alt="${esc(p.cover[1])}" width="1280" height="800"></a></article>`).join('');
document.addEventListener('input', e => { if (e.target.matches('.cmp input')) e.target.parentNode.style.setProperty('--x', e.target.value + '%'); });

// 지금 보고 있는 구역을 메뉴에 표시
const spy = new IntersectionObserver(es => es.forEach(e => { const a = $(`nav a[data-spy="${e.target.id}"]`); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -50% 0px' });
['#work', '#about', '#contact'].forEach(s => spy.observe($(s)));

$('#mail').innerHTML = `<a href="mailto:${esc(EMAIL)}" data-say="Write to me"><small>Email</small>${esc(EMAIL)}</a><a href="${esc(GITHUB)}" target="_blank" rel="noopener" data-say="See my code"><small>GitHub</small>${esc(GITHUB.replace('https://github.com/', ''))}</a>`;

// ── 프로젝트 파일 ──
$('#cases').innerHTML = `<dialog class="case" id="yeri" aria-label="YERI"><div class="bar"><button class="btn" type="button" data-close>Back to the desk</button></div>${YERI_PAGE}</dialog>`;
wireYeri($('#yeri'));
// 작업물 열기
function openCase(id) {
  const d = document.getElementById(id); if (!d) return;
  if (!d.open) { d.showModal(); d.scrollTop = 0; }
  if (location.hash !== '#' + id) try { history.pushState(null, '', '#' + id); } catch {}
}
const sync = () => { const id = location.hash.slice(1); for (const d of $$('dialog.case')) { if (d.id === id) openCase(id); else if (d.open) d.close(); } };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const id = a.getAttribute('href').slice(1);
  if (PROJECTS.some(p => p.id === id)) { e.preventDefault(); openCase(id); }
});
for (const d of $$('dialog.case')) {
  d.addEventListener('close', () => { if (location.hash === '#' + d.id) try { history.replaceState(null, '', location.pathname + location.search); } catch {} });
  d.querySelector('[data-close]').addEventListener('click', () => d.close());
}
addEventListener('hashchange', sync); addEventListener('popstate', sync); sync();

// YERI 체험판: 보호 · 제외 · 복원
const box = $('[data-demo=closet]');
if (box) {
  const items = ['Black fur-hood MA-1 bomber', 'Coyote brown ripstop down', 'Sage grey hooded down', 'Olive green hooded down', 'Mint curved-quilt light down', 'Black long parka'];
  let out = [], locked = [];
  box.innerHTML = '<header><h3>Which coats stay?</h3><output></output></header><div class="coats"></div><div class="back"></div><p class="small">A small rebuild where you can keep, remove and restore coats yourself. Price tags are in Korean, as in the original.</p>';
  const draw = () => {
    const left = items.map((_, i) => i).filter(i => !out.includes(i));
    box.querySelector('output').innerHTML = `<b>${left.length}</b> left, <b>${out.length}</b> removed`;
    box.querySelector('.coats').innerHTML = left.map(i => { const on = locked.includes(i); return `<div class="coat${on ? ' on' : ''}"><img src="images/coat${i}.jpg" alt="${items[i]}"><div>${on ? '' : `<button data-a="out" data-i="${i}" aria-label="Remove ${items[i]}">Remove</button>`}<button data-a="lock" data-i="${i}" aria-pressed="${on}"  aria-label="Keep ${items[i]}">${on ? 'Kept' : 'Keep'}</button></div></div>`; }).join('')
      || '<div class="none"><p>No coats left.</p><button data-a="all">Restore every coat</button></div>';
    box.querySelector('.back').innerHTML = left.length ? out.map(i => `<button data-a="back" data-i="${i}">Restore ${items[i]}</button>`).join('') : '';
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i, a = b.dataset.a;
    if (a === 'out') out.push(i);
    if (a === 'back') out = out.filter(x => x !== i);
    if (a === 'all') out = [];
    if (a === 'lock') locked = locked.includes(i) ? locked.filter(x => x !== i) : [...locked, i];
    draw();
    (box.querySelector(`[data-a=${a}][data-i="${i}"]`) || box.querySelector('button'))?.focus({ preventScroll: true });
  });
  draw();
}
}
