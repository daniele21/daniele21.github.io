import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  buildView, findings, waitAnswer, bestWithin, chartSvg, chartGeometry, nearestPoint, cardHtml,
  sliderToWait, waitToSlider, UNCERTAINTY_POINTS, liveSummary, LIVE_PATH, homeLead, compareToBest, timeDelta,
} from '../src/lib/mcb-observatory.mjs';

const snapshot = JSON.parse(await readFile(new URL('../public/evidence/model-capability/v2/advanced.json', import.meta.url), 'utf8'));
const view = buildView(snapshot);
const all = () => ({ on: new Set(view.families.map((f) => f.id)), selected: view.models[0].id, maxMs: 10000, links: true, hoverFamily: null, answer: null });

test('view keeps every published configuration, its scores and the MCB frontier flags', () => {
  assert.equal(view.models.length, snapshot.models.length);
  assert.equal(view.total, snapshot.scope.cases_per_configuration);
  for (const [i, m] of view.models.entries()) {
    const src = snapshot.models[i];
    assert.equal(m.score, src.overall_quality_score);
    assert.equal(m.p50, src.latency_p50_ms);
    assert.equal(m.pareto, src.observed_quality_latency_pareto === true);
    assert.ok(m.name && m.short, 'every configuration has a display name');
  }
  assert.equal(view.families.reduce((s, f) => s + f.count, 0), view.models.length);
});

test('findings are deterministic, scoped and respect the uncertainty', () => {
  const list = findings(view.models);
  assert.ok(list.length >= 1 && list.length <= 3);
  const top = [...view.models].sort((a, b) => b.score - a.score)[0];
  assert.match(list[0].text, new RegExp(top.name));
  assert.deepEqual(findings(view.models), list, 'same input, same output');
  // A gap below the uncertainty is labelled as such.
  const close = [
    { ...view.models[0], id: 'a', score: 80, p50: 20000, pareto: true, budget: null },
    { ...view.models[0], id: 'b', score: 80 - (UNCERTAINTY_POINTS - 1), p50: 5000, pareto: true, budget: null },
  ];
  assert.match(findings(close)[1].scope, /incertezza/);
  assert.match(findings([view.models[0]])[0].text, /almeno due/);
});

test('wait answer: highest quality within the limit, never a slower configuration', () => {
  for (const ms of [3000, 5000, 10000, 30000, 0]) {
    const { within, best } = bestWithin(view.models, ms);
    if (best) {
      assert.ok(!ms || best.p50 <= ms);
      assert.equal(best.score, Math.max(...within.map((m) => m.score)));
    }
  }
  assert.match(waitAnswer(view.models, 1000).html, /Nessuna configurazione/);
  assert.match(waitAnswer(view.models, 10000).html, /^Entro 10 s:/);
  assert.equal(sliderToWait(100), 0);
  for (const ms of [5000, 10000, 30000]) assert.ok(Math.abs(sliderToWait(waitToSlider(ms)) - ms) / ms < 0.05);
});

test('chart draws only visible configurations, inside its box, and taps find the nearest point', () => {
  for (const width of [320, 390, 720, 1100]) {
    const state = all();
    const svg = chartSvg(view, state, width);
    assert.equal((svg.match(/class="mcb-pt/g) || []).length, view.models.length);
    const g = chartGeometry(width, view.models);
    for (const m of view.models) {
      const x = g.X(m.p50), y = g.Y(m.score);
      assert.ok(x >= g.m.l && x <= width - g.m.r && y >= g.m.t && y <= g.height - g.m.b, `${m.name} at ${width}px`);
      assert.equal(nearestPoint(view, state, width, x + 6, y + 6)?.id !== undefined, true);
    }
    assert.equal(nearestPoint(view, state, width, -500, -500), null);
  }
  const one = { ...all(), on: new Set([view.families[0].id]) };
  assert.equal((chartSvg(view, one, 720).match(/class="mcb-pt/g) || []).length, view.families[0].count);
});

test('card states measurement scope and missing values as N/A', () => {
  const html = cardHtml(view, all());
  assert.match(html, /qualità su 100/);
  assert.match(html, /di \d+ <span class="mcb-k-sub">dalla più veloce/);
  const noP95 = { ...view, models: view.models.map((m, i) => (i === 0 ? { ...m, p95: null } : m)) };
  assert.match(cardHtml(noP95, all()), /N\/A/);
});

test('live summary feeds the entry points from the same snapshot', () => {
  const s = liveSummary(snapshot);
  assert.equal(s.path, LIVE_PATH);
  assert.equal(s.configurations, view.models.length);
  assert.equal(s.families, view.families.length);
  assert.equal(s.cases, view.total);
  assert.equal(s.iso, snapshot.source.generated_at_utc);
  assert.match(s.date, /^\d{1,2} \w{3} \d{4}$/);
});

test('homepage lead: best overall and the best faster alternative on the frontier', () => {
  const lead = homeLead(view);
  assert.equal(lead.best.score, Math.max(...view.models.map((m) => m.score)));
  assert.ok(lead.alt.pareto && lead.alt.p50 < lead.best.p50);
  for (const m of view.models) if (m.pareto && m.p50 < lead.best.p50 && m.id !== lead.best.id) assert.ok(m.score <= lead.alt.score);
  assert.equal(lead.fastest.p50, Math.min(...view.models.filter((m) => m.pareto).map((m) => m.p50)));
  assert.match(lead.headline, /punti in meno, .* più veloce del migliore\.$/);
  assert.equal(new Set(lead.rows.map((m) => m.id)).size, lead.rows.length);
  // A frontier gap within the uncertainty is said so.
  const close = [{ ...view.models[0], id: 'a', score: 90, p50: 30000, pareto: true }, { ...view.models[0], id: 'b', score: 88, p50: 10000, pareto: true }];
  assert.match(homeLead({ models: close }).headline, /incertezza/);
});

test('homepage headline follows new results: no figure is fixed in the page', () => {
  const head = (snap) => { const v = buildView(snap); const l = homeLead(v); return compareToBest(l.alt || l.best, l.best, v.models.length); };
  const today = head(snapshot);
  const next = structuredClone(snapshot);
  const alt = homeLead(view).alt;
  const src = next.models[view.models.findIndex((m) => m.id === alt.id)];
  src.overall_quality_score = homeLead(view).best.score - 1;
  src.latency_p50_ms = alt.p50 / 2;
  const changed = head(next);
  assert.notDeepEqual(changed, today);
  assert.match(changed.note, /rispetto a .* il punteggio più alto .*incertezza/);
});

test('homepage comparison: response time as a percentage against the best, with the term of comparison', () => {
  assert.equal(timeDelta(26700, 36500), '\u221227%');
  assert.equal(timeDelta(40000, 36500), '+10%');
  assert.equal(timeDelta(36500, 36500), '0%');
  const lead = homeLead(view);
  const h = compareToBest(lead.alt, lead.best, view.models.length);
  assert.equal(h.display, timeDelta(lead.alt.p50, lead.best.p50));
  assert.equal(h.unit, 'tempo di risposta');
  assert.match(h.pre, /^Con \d+,\d punti di qualità in meno rispetto a $/);
  assert.match(h.ref, /il punteggio più alto/);
  assert.doesNotMatch(Object.values(h).join(' '), /\u2014/);
});
