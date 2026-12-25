/**
 * Homepage behaviour: phone tabs, swipe position, sticky CTA and the
 * `#contatti` anchor that lives in a different place on desktop and phone.
 * Everything degrades gracefully: without JS all content stays readable.
 */
const phone = window.matchMedia('(max-width: 959px)');

function initTabs() {
  document.querySelectorAll<HTMLElement>('[data-hp-seg]').forEach((list) => {
    const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const select = (tab: HTMLButtonElement, focus = false) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls') || '');
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
  });
}

function initSwipe() {
  const track = document.querySelector<HTMLElement>('[data-hp-swipe]');
  const dots = Array.from(document.querySelectorAll<HTMLElement>('[data-hp-dots] i'));
  if (!track || !dots.length) return;
  let frame = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let active = 0;
      let best = Infinity;
      Array.from(track.children).forEach((card, i) => {
        const el = card as HTMLElement;
        const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid);
        if (d < best) { best = d; active = i; }
      });
      dots.forEach((dot, i) => dot.classList.toggle('on', i === active));
    });
  }, { passive: true });
}

function initSticky() {
  const bar = document.querySelector<HTMLElement>('[data-hp-sticky]');
  const contact = document.getElementById('contatti-m');
  if (!bar) return;
  let contactVisible = false;
  if (contact && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { contactVisible = entry.isIntersecting; update(); }).observe(contact);
  }
  function update() {
    const show = phone.matches && window.scrollY > 520 && !contactVisible;
    bar!.classList.toggle('show', show);
    bar!.inert = !show;
  }
  window.addEventListener('scroll', update, { passive: true });
  phone.addEventListener('change', update);
  update();
}

function contactTarget() {
  return phone.matches ? document.getElementById('contatti-m') : document.getElementById('contatti');
}

function initContactAnchor() {
  const jump = () => contactTarget()?.scrollIntoView({ block: 'start' });
  if (location.hash === '#contatti' && phone.matches) requestAnimationFrame(jump);
  document.addEventListener('click', (e) => {
    const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || !phone.matches) return;
    const url = new URL(link.href, location.href);
    if (url.hash !== '#contatti' || url.pathname !== location.pathname) return;
    e.preventDefault();
    history.replaceState(null, '', '#contatti');
    jump();
  });
}

initTabs();
initSwipe();
initSticky();
initContactAnchor();
