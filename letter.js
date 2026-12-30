// Contact를 누르면 편지꽂이의 편지가 날아와 열린다.
{
  const box = document.querySelector('dialog.letter'), post = box.querySelector('.post'), $ = s => box.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  $('[data-email]').textContent = EMAIL; $('[data-write]').href = 'mailto:' + EMAIL; $('[data-github]').href = GITHUB; $('[data-github]').textContent = GITHUB.replace('https://github.com/', '');

  // 봉투가 3D 편지와 겹치는 자리. 편지꽂이가 화면에 없으면 화면 아래에서 올라온다
  const start = () => {
    const w = post.offsetWidth, h = w * .66, r = box.getBoundingClientRect(), x = r.left + post.offsetLeft + w / 2, y = r.top + post.offsetTop - box.scrollTop + post.offsetHeight - h / 2, s = window.desk3d?.spots?.().letter, seen = s && s.w && s.y > 0 && s.y < innerHeight;
    return { seen, from: seen ? `translate(${s.x - x}px,${s.y - y}px) rotate(-1deg) scale(${s.w * 2 / w})` : `translate(0,${innerHeight - y + h}px) scale(.7)`, mid: `translateY(${innerHeight / 2 - y}px)` };
  };
  let closing = false;
  const move = (el, frames, o) => el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.3,.9,.3,1)', ...o });
  window.openLetter = () => {
    if (box.open) return; box.showModal(); box.scrollTop = 0; closing = false; $('[data-copy] span').textContent = 'Copy address';
    if (calm.matches) { box.classList.add('read'); return; }
    const p = start(), h = post.offsetWidth * .66; box.classList.remove('read'); if (p.seen) desk3d.letter(false);
    move(post, [{ transform: p.from }, { transform: p.mid }], { duration: 620 });
    move($('.cover'), [{ transform: 'none' }, { transform: 'scaleX(0)' }], { delay: 560, duration: 150, easing: 'ease-in' });       // 뒤집기
    for (const el of box.querySelectorAll('.lining,.pocket,.flap')) move(el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { delay: 710, duration: 170, easing: 'ease-out' });
    move($('.flap'), [{ transform: 'none', zIndex: 5 }, { transform: 'scaleY(0)', zIndex: 5, offset: .5 }, { transform: 'scaleY(0)', zIndex: 2, offset: .501 }, { transform: 'scaleY(-1)', zIndex: 2 }], { delay: 960, duration: 340, easing: 'linear', fill: 'forwards' });
    move($('.paper'), [{ opacity: 0 }, { opacity: 1 }], { delay: 880, duration: 1 });
    move($('.paper'), [{ transform: `translateY(${post.offsetHeight - h + 10}px)` }, { transform: 'none' }], { delay: 1240, duration: 620 });
    move(post, [{ transform: p.mid }, { transform: 'none' }], { delay: 1240, duration: 620, fill: 'forwards' }).finished.then(() => box.classList.add('read'), () => {});
  };
  const clean = () => { for (const a of box.getAnimations({ subtree: true })) a.cancel(); closing = false; box.classList.remove('read'); window.desk3d?.letter(true); };
  const shut = () => {
    if (closing) return; if (calm.matches) return box.close(); closing = true; box.classList.remove('read');
    const p = start(); move(post, [{ transform: getComputedStyle(post).transform, opacity: 1 }, { opacity: 1, offset: .6 }, { transform: p.from, opacity: 0 }], { duration: 340, easing: 'ease-in' }).finished.then(() => box.close(), () => {});
  };
  // 편지가 열려 있는 동안 뒤쪽 페이지는 스크롤되지 않는다
  for (const t of ['wheel', 'touchmove']) box.addEventListener(t, e => { if (box.scrollHeight <= box.clientHeight + 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  box.addEventListener('close', clean);
  box.addEventListener('cancel', e => { if (!closing) { e.preventDefault(); shut(); } });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('.shut')) shut(); });
  $('[data-copy]').addEventListener('click', async e => { const t = $('[data-copy] span'); try { await navigator.clipboard.writeText(EMAIL); t.textContent = 'Copied'; } catch { t.textContent = 'Select and copy above'; getSelection().selectAllChildren($('[data-email]')); } });
  // 새 탭으로 열기 같은 조작은 원래 링크 그대로 둔다
  document.addEventListener('click', e => { const a = e.target.closest('a[href="#contact"]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); openLetter(); });
}
