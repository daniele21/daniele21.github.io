/**
 * Homepage lab, live MCB card. The card is complete without this script; it adds:
 * hover/tap/keyboard on chart points and taps on the phone bars, which update the headline
 * (configuration versus the best), and an entrance animation (frontier draws, points appear, number counts up).
 */
import { compareToBest, pts } from '../lib/mcb-observatory.mjs';

type M = { id: string; short: string; variant: string; score: number; p50: number; pareto: boolean; x: number; y: number };
type Data = { best: string; selected: string; total: number; models: M[] };

const root = document.querySelector<HTMLElement>('[data-hl]');
const raw = root?.querySelector('[data-hl-data]')?.textContent;
if (root && raw) init(root, JSON.parse(raw) as Data);

function init(root: HTMLElement, data: Data) {
  const byId = new Map(data.models.map((m) => [m.id, m]));
  const best = byId.get(data.best)!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chart = root.querySelector<HTMLElement>('[data-hl-chart]');
  const svg = chart?.querySelector('svg');
  const label = root.querySelector<SVGTextElement>('[data-hl-label]');
  let current = data.selected;

  function count(el: HTMLElement, to: number, suffix: string) {
    if (reduce) { el.textContent = pts(to) + suffix; return; }
    const from = parseFloat((el.dataset.shown || '0').replace(',', '.')) || 0;
    const start = performance.now(), dur = 450;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / dur), e = 1 - (1 - k) ** 3;
      el.textContent = pts(from + (to - from) * e) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    el.dataset.shown = String(to);
  }

  function select(id: string, animate = true) {
    const m = byId.get(id); if (!m) return;
    current = id;
    const h = compareToBest(m, best, data.total);
    root.querySelectorAll<HTMLElement>('[data-hl-value]').forEach((el) => (animate ? count(el, h.value, h.suffix) : (el.textContent = pts(h.value) + h.suffix, el.dataset.shown = String(h.value))));
    root.querySelectorAll('[data-hl-unit]').forEach((el) => (el.textContent = h.unit));
    for (const k of ['pre', 'ref', 'post'] as const) root.querySelectorAll(`[data-hl-${k}]`).forEach((el) => (el.textContent = h[k]));
    root.querySelectorAll('[data-hl-subject]').forEach((el) => (el.textContent = h.subject));
    svg?.querySelectorAll('.hl-pt').forEach((g) => g.classList.toggle('is-sel', (g as SVGGElement).dataset.id === id));
    // Fixed labels hide when they would duplicate the live one.
    svg?.querySelectorAll<SVGTextElement>('.hl-fixed').forEach((t) => t.classList.toggle('is-hidden', t.dataset.for === id));
    if (label) {
      const right = m.x < 330, near = Math.abs(m.y - best.y) < 30 && m.id !== best.id;
      label.setAttribute('x', String(right ? m.x + 16 : m.x - 16));
      label.setAttribute('y', String(near ? m.y + 30 : m.y - 16));
      label.setAttribute('text-anchor', right ? 'start' : 'end');
      label.textContent = `${m.short} · ${pts(m.score)}`;
    }
    root.querySelectorAll<HTMLButtonElement>('[data-hl-bars] button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  }

  // Chart: the nearest point within reach follows the pointer (mouse) or the tap (touch).
  if (svg && chart) {
    const nearest = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect(), k = 600 / r.width;
      const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
      let hit: M | null = null, d = 32 * 32;
      for (const m of data.models) { const dd = (m.x - x) ** 2 + (m.y - y) ** 2; if (dd < d) { d = dd; hit = m; } }
      return hit;
    };
    svg.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const m = nearest(e); if (m && m.id !== current) select(m.id); });
    svg.addEventListener('pointerdown', (e) => { const m = nearest(e); if (m) select(m.id); });
    // Keyboard: the chart is one stop; arrows walk the configurations by time.
    const order = [...data.models].sort((a, b) => a.p50 - b.p50);
    chart.tabIndex = 0;
    chart.setAttribute('aria-describedby', 'hp-lab-title');
    chart.addEventListener('keydown', (e) => {
      const i = order.findIndex((m) => m.id === current);
      const next = { ArrowRight: order[i + 1], ArrowUp: order[i + 1], ArrowLeft: order[i - 1], ArrowDown: order[i - 1], Home: order[0], End: order.at(-1) }[e.key];
      if (next) { e.preventDefault(); select(next.id); }
    });
  }
  root.querySelector('[data-hl-bars]')?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-id]'); if (b) select(b.dataset.id!);
  });

  const hint = root.querySelector<HTMLElement>('[data-hl-hint]');
  if (hint && !matchMedia('(hover: hover)').matches) hint.textContent = hint.textContent!.replace('Passa su', 'Tocca');

  // Entrance: draw once when the card scrolls into view.
  select(current, false);
  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('hl-ready');
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      en.target.classList.add('hl-in');
      const h = compareToBest(byId.get(current)!, best, data.total);
      en.target.querySelectorAll<HTMLElement>('[data-hl-value]').forEach((el) => { el.dataset.shown = '0'; count(el, h.value, h.suffix); });
    }
  }, { threshold: 0.35 });
  root.querySelectorAll('.hp-lab-feat, .hp-m [data-evidence="model-capability"]').forEach((el) => io.observe(el));
}
