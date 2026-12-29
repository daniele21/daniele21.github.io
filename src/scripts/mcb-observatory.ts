/**
 * MCB observatory interaction. The page is complete without it; this adds:
 * wait slider and presets, family filters, variant lines, hover/tap/keyboard selection,
 * a tooltip for mouse users and a docked card with ‹ › stepping for touch users.
 */
import {
  chartSvg, cardHtml, findings, findingsHtml, heatHtml, barsHtml, waitAnswer, nearestPoint, visibleModels,
  sliderToWait, waitToSlider, limit, pts, secs, esc,
} from '../lib/mcb-observatory.mjs';

type Model = { id: string; family: string; name: string; variant: string; score: number; p50: number; pareto: boolean };
type View = { models: Model[]; families: { id: string }[] };

for (const root of document.querySelectorAll<HTMLElement>('[data-mcb]')) init(root);

function init(root: HTMLElement) {
  const view: View = JSON.parse(root.querySelector('[data-mcb-view]')!.textContent || '{}');
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const chart = $<HTMLElement>('[data-mcb-chart]');
  const tip = $<HTMLElement>('[data-mcb-tip]');
  const slider = $<HTMLInputElement>('#mcb-wait');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const byId = (id: string) => view.models.find((m) => m.id === id)!;
  const top = [...view.models].sort((a, b) => b.score - a.score)[0];
  const state = {
    on: new Set(view.families.map((f) => f.id)), selected: top.id, maxMs: sliderToWait(+slider.value),
    links: true, hoverFamily: null as string | null, answer: null as string | null,
  };

  const width = () => Math.max(300, Math.round(chart.clientWidth));
  const ordered = () => [...visibleModels(view, state)].sort((a: Model, b: Model) => a.p50 - b.p50 || b.score - a.score) as Model[];

  function drawChart() {
    chart.querySelector('svg')?.remove();
    chart.insertAdjacentHTML('afterbegin', chartSvg(view, state, width()));
  }
  function drawWait() {
    const label = state.maxMs ? 'fino a ' + limit(state.maxMs) : 'nessun limite';
    $('#mcb-wait-value').textContent = label;
    slider.setAttribute('aria-valuetext', label);
    root.querySelectorAll<HTMLButtonElement>('[data-mcb-presets] button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.s! * 1000 === state.maxMs)));
    const answer = waitAnswer(visibleModels(view, state), state.maxMs);
    $('[data-mcb-answer]').innerHTML = answer.html;
    state.answer = answer.best;
  }
  function drawSide() {
    $('[data-mcb-card]').innerHTML = cardHtml(view, state);
    $('[data-mcb-heat]').innerHTML = heatHtml(view, state);
    $('[data-mcb-bars]').innerHTML = barsHtml(view, state);
  }
  function render() {
    root.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) => b.setAttribute('aria-pressed', String(state.on.has(b.dataset.f!))));
    drawWait(); drawChart(); drawSide();
    $('[data-mcb-findings]').innerHTML = findingsHtml(findings(visibleModels(view, state)));
  }

  function showTip(id: string) {
    if (!finePointer.matches) return; // touch: the docked card shows the selection
    const p = byId(id);
    const dot = chart.querySelector(`[data-id="${id}"] .mcb-dot`) as SVGCircleElement | null;
    if (!dot) return;
    const box = dot.getBoundingClientRect(), host = chart.getBoundingClientRect();
    tip.innerHTML = `<b>${esc(p.name)}</b>${esc(p.variant || 'predefinita')}<div class="v"><span><strong>${pts(p.score)}</strong> qualità</span><span><strong>${secs(p.p50)}</strong> mediano</span></div>`;
    tip.hidden = false;
    const x = box.left - host.left + box.width / 2, y = box.top - host.top;
    tip.style.left = Math.min(Math.max(0, x - tip.offsetWidth / 2), host.width - tip.offsetWidth) + 'px';
    tip.style.top = (y - tip.offsetHeight - 12 < 0 ? y + box.height + 12 : y - tip.offsetHeight - 12) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  function select(id: string, { focus = false } = {}) {
    state.selected = id;
    drawChart(); drawSide();
    if (focus) (chart.querySelector(`[data-id="${id}"]`) as SVGGElement | null)?.focus();
  }

  // Wait question.
  slider.addEventListener('input', () => { state.maxMs = sliderToWait(+slider.value); drawWait(); drawChart(); });
  $('[data-mcb-presets]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button'); if (!b) return;
    state.maxMs = +b.dataset.s! * 1000; slider.value = String(waitToSlider(state.maxMs)); drawWait(); drawChart();
  });

  // Families: tap toggles (at least one stays on); mouse hover highlights.
  const fams = $('[data-mcb-families]');
  fams.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-f]'); if (!b) return;
    const f = b.dataset.f!;
    if (state.on.has(f) && state.on.size > 1) state.on.delete(f); else state.on.add(f);
    if (!state.on.has(byId(state.selected).family)) state.selected = [...visibleModels(view, state)].sort((a: Model, b2: Model) => b2.score - a.score)[0].id;
    render();
  });
  fams.addEventListener('mouseover', (e) => {
    if (!finePointer.matches) return;
    const f = (e.target as Element).closest<HTMLButtonElement>('[data-f]')?.dataset.f;
    if (f && state.on.has(f) && state.hoverFamily !== f) { state.hoverFamily = f; drawChart(); }
  });
  fams.addEventListener('mouseleave', () => { if (state.hoverFamily) { state.hoverFamily = null; drawChart(); } });
  $<HTMLInputElement>('[data-mcb-links]').addEventListener('change', (e) => { state.links = (e.target as HTMLInputElement).checked; drawChart(); });

  // Chart: a tap selects the nearest point (touch-sized radius), so small, close dots are easy to hit.
  chart.addEventListener('click', (e) => {
    const host = chart.getBoundingClientRect();
    const p = nearestPoint(view, state, width(), e.clientX - host.left, e.clientY - host.top) as Model | null;
    if (!p) return;
    select(p.id);
    showTip(p.id);
  });
  chart.addEventListener('mouseover', (e) => { const g = (e.target as Element).closest<SVGGElement>('.mcb-pt'); if (g) showTip(g.dataset.id!); });
  chart.addEventListener('mouseout', (e) => { if (!(e.relatedTarget as Element | null)?.closest?.('.mcb-pt')) hideTip(); });
  chart.addEventListener('focusin', (e) => { const g = (e.target as Element).closest<SVGGElement>('.mcb-pt'); if (g) showTip(g.dataset.id!); });
  chart.addEventListener('focusout', hideTip);
  chart.addEventListener('keydown', (e) => {
    const g = (e.target as Element).closest<SVGGElement>('.mcb-pt'); if (!g) return;
    const list = ordered(), i = list.findIndex((m) => m.id === g.dataset.id);
    const next = { ArrowRight: list[i + 1], ArrowDown: list[i + 1], ArrowLeft: list[i - 1], ArrowUp: list[i - 1], Home: list[0], End: list.at(-1) }[e.key];
    if (!next) return;
    e.preventDefault(); select(next.id, { focus: true }); showTip(next.id);
  });

  // Docked card: ‹ › step through configurations from the fastest, a thumb-friendly alternative to tapping dots.
  $('[data-mcb-card]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-step]'); if (!b || b.disabled) return;
    const list = ordered(), i = list.findIndex((m) => m.id === state.selected);
    const next = list[i + Number(b.dataset.step)];
    if (next) { select(next.id); $<HTMLButtonElement>(`[data-mcb-card] [data-step="${b.dataset.step}"]`)?.focus(); }
  });

  // Capability matrix rows select too.
  $('[data-mcb-heat]').addEventListener('click', (e) => {
    const tr = (e.target as Element).closest<HTMLTableRowElement>('tr[data-id]'); if (tr) select(tr.dataset.id!);
  });

  let frame = 0, lastWidth = width();
  new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { if (width() !== lastWidth) { lastWidth = width(); drawChart(); } });
  }).observe(chart);

  render();
}
