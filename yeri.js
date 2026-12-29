// YERI 작업물 페이지. 글과 사진은 여기에서 고친다.
const LIVE = 'https://yeri-neon.vercel.app/', CODE = 'https://github.com/obh3706/KANT-1-Good';
const yeriPic = (n, alt, cap = '') => `<figure><img src="images/yeri/${n}.jpg" alt="${alt}" loading="lazy">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
const yeriLinks = `<p class="links"><a class="btn" href="${LIVE}" target="_blank" rel="noopener">Visit the live site</a><a class="btn line" href="${CODE}" target="_blank" rel="noopener">See the code</a></p>`;

const YERI_PAGE = `
<div class="zone"><div class="zip">
  <div class="inside"><h2>Fewer choices.<br>Clearer decisions.</h2><p>YERI helps you take away the clothes you don't want, then compare price history and reviews for the ones left.</p>${yeriLinks}</div>
  <div class="half l" aria-hidden="true"><b>YERI</b><i></i></div><div class="half r" aria-hidden="true"><b>YERI</b><i></i></div>
  <button class="pull" type="button" aria-label="Unzip">Pull me</button>
</div></div>

<section class="paper">
  <div class="duo"><h3>A shop built around what you keep</h3>
  <div><p>Discounts alone don't tell you when to buy, and comparing means opening the same detail pages again and again. YERI goes from search, to narrowing the list, to six months of prices and reviews.</p>
  <dl><div><dt>Team</dt><dd>Joayo~, five people</dd></div><div><dt>My work</dt><dd>Dec 22 to 28, 2026</dd></div><div><dt>Built with</dt><dd>React, React Router, CSS, lucide-react</dd></div><div><dt>Status</dt><dd>Live on Vercel</dd></div></dl></div></div>
  <a class="live" href="${LIVE}" target="_blank" rel="noopener"><img src="images/yeri/live.jpg" alt="YERI home screen with a whale under water and a search box"><span>Open yeri-neon.vercel.app</span></a>
  <div class="two-up">
    <div><h4>What I built</h4><p>The list screen, where you narrow the choices down. ProductGrid draws the result cards and the empty list. ProtectButton keeps a coat and blocks removing it. RestoreList shows removed coats with image, name, price and count, and brings each one back. I put ListPage together and updated how App, Home and ProductCard connect.</p></div>
    <div><h4>What my teammates built</h4><p>The home search, shared UI, price graph and reviews, and the detail screen.</p></div>
  </div>
</section>

<section class="navy"><div class="demo" data-demo="closet"></div></section>

<section class="lime">
  <h3>Both lists are empty. The next step isn't the same.</h3>
  <div class="two-up">
    <div>${yeriPic(2, 'YERI saying no clothes matched the search')}<h4>Nothing matched the search</h4><p>No product in the original list fits the search, so the restore button stays hidden.</p></div>
    <div>${yeriPic(3, 'YERI saying no clothes are left, with a restore button')}<h4>You removed everything</h4><p>Matching products exist but none are visible, so a restore button appears. <code>items.some(matches)</code> tells the two apart.</p></div>
  </div>
</section>

<section class="paper">
  <h3>Your picks survive the page change</h3>
  <div class="two-up">
    <div>${yeriPic(4, 'One coat kept with a lime tag, one coat not kept')}<h4>Keep and remove</h4><p>Kept product IDs live in the <code>locked</code> array. Keeping a coat changes its lock icon and price tag colour, and <code>disabled={locked}</code> blocks removal. <code>aria-pressed</code> and <code>aria-label</code> announce the state.</p></div>
    <div>${yeriPic(5, 'Popup listing one removed coat with a restore button')}<h4>Restore one by one</h4><p><code>restoreOpen</code> controls the popup and <code>useRef</code> points at the dialog. <code>useEffect</code> calls <code>showModal()</code> and closes it on cleanup. Esc, the close button and a click outside all work.</p></div>
  </div>
  <div class="flow"><span>App<small>remaining, locked</small></span><span>/list and /search</span><span>ListPage</span><span>ProductGrid</span></div>
  <p class="wide">State kept in ListPage can reset when a page change rebuilds the component. I moved it up to App so both routes share it. I also tried localStorage, then took it out: it outlives a refresh, and the plan was for a refresh to start over.</p>
</section>

<section class="paper rule">
  <h3>One list decides the count</h3>
  <ol class="count"><li><b>5</b>Search for "padding", keep the first coat</li><li><b>4</b>Remove the brown coat</li><li><b>5</b>Restore it</li></ol>
  <p class="wide">There are six coats in total. The black long parka doesn't match the search word 패딩 (padded jacket), so the search starts at five. The removed count ignores the search and covers every removed coat.</p>
  <div class="two-up">
    ${yeriPic(6, 'List with five coats left and one removed', 'One coat removed, five left')}
    ${yeriPic(7, 'List with all six coats back in order', 'Restored to its old place, and the kept coat is still kept')}
  </div>
  <div class="two-up">
    <div><h4>Count what is on screen</h4><pre tabindex="0"><code><del>remaining.length</del>
closet.visible.length</code></pre><p>Cards and count both come from <code>visible</code>. There is no separate count to fall out of step.</p></div>
    <div><h4>Put it back in order</h4><pre tabindex="0"><code>function restoreItem(target) {
  setRemaining(prev =>
    items.filter(item =>
      item === target || prev.includes(item))
  )
}</code></pre><p>I turned the team's restore logic into a functional update and wired it to the popup. Filtering the original array returns coat 2 between 1 and 3, not at the end.</p></div>
  </div>
</section>

<section class="dark">
  <div class="duo"><div><h3>The list went blank. I traced it back.</h3><pre tabindex="0"><code>Cannot read properties of undefined
(reading 'includes')</code></pre></div>
  <div class="cmp"><img src="images/yeri/8.jpg" alt="Coat before keeping, white tag"><img src="images/yeri/9.jpg" alt="Coat after keeping, lime tag"><i></i><b>Before</b><b>After</b><input type="range" min="0" max="100" value="50" aria-label="Compare before and after keeping"></div></div>
  <ol class="steps3"><li><h4>Symptom</h4><p>The product list vanished right after I connected the keep feature.</p></li><li><h4>Cause</h4><p>From the console error I compared the <code>includes()</code> call in ProductGrid with the <code>closet</code> object in ListPage. I hadn't saved a change, so <code>locked</code> and <code>toggleLock</code> never arrived.</p></li><li><h4>Fix</h4><p>I added both to <code>closet</code> and saved. Then I checked keeping, the lock and tag colours, the disabled remove button, and page changes by hand.</p></li></ol>
  <p class="wide">What I learned: a build that succeeds is not the same as a screen that renders.</p>
</section>

<section class="paper">
  <h3>Four pull requests</h3>
  <ul class="log">
    <li><b>Dec 23, PR #5</b><code>feature/grid ac9ba20</code><span>Product list and keep button: map rendering, empty list, lock icon and tag colour, blocked removal, responsive layout</span></li>
    <li><b>Dec 24, PR #12</b><code>feature/RestoreList 915b797</code><span>Separate list page and restore popup: /list route, link from Home, no double footer, image preloading with decode()</span></li>
    <li><b>Dec 28, PR #18</b><code>feature/Listheader 6679a86</code><span>Shared state and correct counts: remaining and locked moved to App, visible.length, useLayoutEffect dependencies</span></li>
    <li><b>Dec 28, PR #23</b><code>test ee439b5</code><span>Checks and clean-up: RemoveAction, unused imports, CSS and data-restore removed, aria-label spacing</span></li>
  </ul>
  <p class="wide">Before coding, on Dec 22, I gathered images, names, brands, prices and discounts for six coats and asked the team to use one file naming rule, outer1 to outer6. The team's final merge was PR #24.</p>
</section>

<section class="lime">
  <h3 class="huge">AI generates.<br>I verify.</h3>
  <div class="two-up">
    <div><h4>AI</h4><p>First drafts of JSX and CSS for the product list, keep button and restore popup, and help finding the cause of errors.</p></div>
    <div><h4>Me</h4><p>Tested blocked removal, the popup, restore order and responsive layout. Removed a duplicate RemoveAction and an unneeded "view all" button, and switched the count to <code>visible.length</code>.</p></div>
    <div><h4>Keep doing</h4><p>One job per component, one PR per feature, comments that trace the data, and testing in order: search, keep, remove, restore.</p></div>
    <div><h4>Do better</h4><p>Agree on prop names, types and defaults first. Decide how long state should live before building. I tried image preloading but never measured it, so next time I will.</p></div>
  </div>
  ${yeriLinks}
</section>`;

// 지퍼: 스크롤하거나 손잡이를 끌면 열린다
const wireYeri = d => {
  const zone = d.querySelector('.zone'), pull = d.querySelector('.pull'), l = d.querySelector('.half.l'), r = d.querySelector('.half.r');
  const len = () => Math.max(1, zone.offsetHeight - d.clientHeight), at = () => Math.max(0, Math.min(1, d.scrollTop / len()));
  const draw = () => {
    const p = at(), open = Math.min(1, p * 1.35), out = Math.max(0, (p - .55) / .45), gap = 36 * open, y = Math.min(100, 16 + open * 100);
    l.style.transform = `translateX(${-100 * out}%)`; r.style.transform = `translateX(${100 * out}%)`;
    l.style.clipPath = `polygon(0 0,${100 - gap}% 0,100% ${y}%,100% 100%,0 100%)`; r.style.clipPath = `polygon(${gap}% 0,100% 0,100% 100%,0 100%,0 ${y}%)`;
    pull.style.top = 16 + open * 90 + '%'; pull.style.visibility = p > .85 ? 'hidden' : 'visible'; l.parentNode.classList.toggle('open', p > .6);
  };
  let drag = null, moved = false;
  pull.addEventListener('pointerdown', e => { drag = { y: e.clientY, p: at() }; moved = false; pull.setPointerCapture(e.pointerId); });
  pull.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientY - drag.y) > 5) moved = true; d.scrollTop = (drag.p + (e.clientY - drag.y) / d.clientHeight) * len(); });
  const end = () => { if (drag && moved && at() > .42) d.scrollTo({ top: len(), behavior: 'smooth' }); drag = null; };
  pull.addEventListener('pointerup', end); pull.addEventListener('pointercancel', () => { drag = null; });
  pull.addEventListener('click', () => { if (!moved) d.scrollTo({ top: len(), behavior: 'smooth' }); });
  d.addEventListener('scroll', draw, { passive: true }); new ResizeObserver(draw).observe(zone); draw();
};
