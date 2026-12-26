/**
 * Homepage behaviour: phone tabs, sticky CTA and the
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

function initSticky() {
  const bar = document.querySelector<HTMLElement>('[data-hp-sticky]');
  const contact = document.getElementById('contatti-m');
  // The contact bar stays out of the way of the hero and the lab: it appears once the lab is behind the reader.
  const lab = document.getElementById('laboratorio');
  if (!bar) return;
  let contactVisible = false;
  if (contact && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { contactVisible = entry.isIntersecting; update(); }).observe(contact);
  }
  function update() {
    const pastLab = lab ? lab.getBoundingClientRect().bottom < 80 : window.scrollY > 520;
    const show = phone.matches && pastLab && !contactVisible;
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

// The logo links to /#top; with the sticky header the hero anchor would stop below it, so go to the very top.
function initTopLink() {
  document.addEventListener('click', (e) => {
    const link = (e.target as Element | null)?.closest?.('a.brand[href]') as HTMLAnchorElement | null;
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.pathname !== location.pathname) return;
    e.preventDefault();
    history.replaceState(null, '', location.pathname);
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}

initTabs();
initSticky();
initContactAnchor();
initTopLink();
