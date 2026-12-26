// MCB observatory view model, shared by the build (complete page at rest) and the browser (interaction).
// Input: the validated Advanced v1 snapshot (public/evidence/model-capability/v2/advanced.json).
// Nothing here rescores: scores, cohort and the Pareto frontier come from MCB as published.

/** Display names: presentation only. Unknown families fall back to their published key. */
export const FAMILY_NAMES = {
  'muse-glimmer': { short: 'Muse Glimmer', full: 'Muse Glimmer 1.5 30B' },
  qwen4: { short: 'Qwen 4', full: 'Qwen 4 35B A3B' },
  'qwen3.8': { short: 'Qwen 3.8', full: 'Qwen 3.8 27B' },
  gemma4: { short: 'Gemma 4', full: 'Gemma 4 26B A4B' },
  loyal: { short: 'Loyal', full: 'Loyal 6 GB' },
};
export const CAPABILITY_NAMES = {
  'advanced-intent-classification': 'Classificazione intenti',
  'advanced-mathematical-reasoning': 'Ragionamento matematico',
  'advanced-oos-calibration': 'Richieste fuori ambito',
  'advanced-qa-abstention': 'Sapere quando non rispondere',
  'advanced-structured-output': 'Output strutturato',
};
export const UNCERTAINTY_POINTS = 4; // about ±3-4 points at 300 cases (contract): smaller gaps are not differences

const nf1 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const pts = (v) => nf1.format(v);
export const secs = (ms) => nf1.format(ms / 1000) + ' s';
/** A chosen limit, as people say it: 10 s, 7,5 s. */
export const limit = (ms) => (ms % 1000 === 0 ? String(ms / 1000) : nf1.format(ms / 1000)) + ' s';
export const day = (iso) => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' }).format(new Date(iso));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const titleCase = (s) => String(s).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function variantOf(m) {
  if (m.reasoning_budget != null) return `ragionamento ${m.reasoning_budget} token`;
  const effort = String(m.requested_thinking || m.model_key).match(/\b(xhigh|high|low|medium)\b/);
  return effort ? `thinking ${effort[1]}` : '';
}

export function buildView(snapshot) {
  const families = [...new Set(snapshot.models.map((m) => m.family || m.model_key))];
  const models = snapshot.models.map((m, i) => {
    const family = m.family || m.model_key;
    const names = FAMILY_NAMES[family] || { short: titleCase(family), full: titleCase(family) };
    return {
      id: 'm' + i,
      family,
      color: families.indexOf(family) % 5 + 1,
      name: names.full,
      short: names.short,
      variant: variantOf(m),
      score: m.overall_quality_score,
      p50: m.latency_p50_ms,
      p95: m.latency_p95_ms,
      fail: m.failure_count,
      pareto: m.observed_quality_latency_pareto === true,
      budget: m.reasoning_budget,
      sampling: m.sampling_policy,
      quant: m.quantization,
      date: m.latest_completed_at_utc,
      hardware: m.hardware ? `${m.hardware.cpu_model === 'Apple M6' ? 'Mac mini M6' : m.hardware.cpu_model} · ${Math.round(m.hardware.total_memory_bytes / 2 ** 30)} GB` : null,
      caps: Object.fromEntries(snapshot.scope.capabilities.map((id) => [id, m.capabilities[id].normalized_quality_score])),
    };
  });
  return {
    source: { commit: snapshot.source.commit, blob: snapshot.source.blob_sha, url: snapshot.source.url, generated: snapshot.source.generated_at_utc },
    caps: snapshot.scope.capabilities.map((id) => ({ id, name: CAPABILITY_NAMES[id] || titleCase(id.replace(/^advanced-/, '')), cases: snapshot.scope.expected_cases[id] })),
    total: snapshot.scope.cases_per_configuration,
    families: families.map((id) => ({ id, name: (FAMILY_NAMES[id] || { short: titleCase(id) }).short, color: families.indexOf(id) % 5 + 1, count: models.filter((m) => m.family === id).length })),
    excluded: snapshot.excluded.map((e) => ({ name: (FAMILY_NAMES[e.model_key?.split('-')[0]]?.full) || e.model_key, reasons: [...new Set(e.issues.map((i) => i.reason))] })),
    hardware: models[0]?.hardware,
    models,
  };
}

export const fullName = (m) => m.name + (m.variant ? ' · ' + m.variant : '');
const byQuality = (a, b) => b.score - a.score || a.p50 - b.p50;

/** Answer to "how long can you wait?": the highest quality within the limit (0 = no limit). */
export function bestWithin(models, maxMs) {
  const within = models.filter((m) => m.p50 != null && (!maxMs || m.p50 <= maxMs)).sort(byQuality);
  const top = [...models].sort(byQuality)[0];
  return { within, best: within[0] || null, top, fastest: [...models].filter((m) => m.p50 != null).sort((a, b) => a.p50 - b.p50)[0] || null };
}

/**
 * Up to three deterministic readings of the visible selection. No "best overall" index, no generated text.
 * Each: { what, text (HTML, escaped), scope }.
 */
export function findings(models) {
  if (models.length < 2) return [{ what: 'Selezione', text: 'Seleziona almeno due configurazioni per confrontarle.', scope: '' }];
  const out = [];
  const top = [...models].sort(byQuality)[0];
  out.push({ what: 'Qualità più alta', text: `<b>${esc(fullName(top))}</b> raggiunge <b>${pts(top.score)}</b> su 100, con un tempo mediano di ${secs(top.p50)}.`, scope: `Su ${models.length} configurazioni.` });
  const faster = models.filter((m) => m.pareto && m.p50 < top.p50).sort(byQuality)[0];
  if (faster) {
    const gap = top.score - faster.score;
    out.push({ what: 'Alternativa più veloce', text: `<b>${esc(fullName(faster))}</b> ottiene ${pts(faster.score)}: ${pts(gap)} punti in meno, <b>${nf1.format(top.p50 / faster.p50)} volte più veloce</b>.`, scope: gap < UNCERTAINTY_POINTS ? 'La differenza di qualità è entro l’incertezza di 3-4 punti.' : 'Entrambe sulla frontiera pubblicata.' });
  }
  // Same model and settings, at least two reasoning budgets: what more reasoning costs and gives.
  const groups = {};
  for (const m of models) if (m.budget != null) (groups[m.name + '|' + m.sampling] ||= []).push(m);
  const group = Object.values(groups).filter((g) => g.length > 1).map((g) => [...g].sort((a, b) => a.budget - b.budget))
    .sort((a, b) => (b.at(-1).score - b[0].score) - (a.at(-1).score - a[0].score))[0];
  if (group) {
    const lo = group[0], hi = group.at(-1);
    out.push({ what: 'Budget di ragionamento', text: `${esc(lo.name)}: da ${lo.budget} a ${hi.budget} token la qualità passa da ${pts(lo.score)} a <b>${pts(hi.score)}</b>, il tempo mediano da ${secs(lo.p50)} a ${secs(hi.p50)}.`, scope: `Stesso modello e stesse impostazioni, ${group.length} budget misurati.` });
  } else {
    const fast = models.filter((m) => m.pareto).sort((a, b) => a.p50 - b.p50)[0];
    if (fast && fast !== top && fast !== faster) out.push({ what: 'Più veloce sulla frontiera', text: `<b>${esc(fullName(fast))}</b>: ${secs(fast.p50)} con qualità ${pts(fast.score)}.`, scope: 'Il tempo più basso non è automaticamente la scelta migliore.' });
  }
  return out.slice(0, 3);
}

/** Sentence answering the wait question, as HTML. */
export function waitAnswer(models, maxMs) {
  const { within, best, top, fastest } = bestWithin(models, maxMs);
  if (!best) return { html: `Nessuna configurazione risponde in ${limit(maxMs)} o meno. La più veloce impiega ${secs(fastest.p50)}.`, best: null };
  const gap = top.score - best.score;
  const tail = best === top ? 'È anche la qualità più alta della selezione.' : `Sono ${pts(gap)} punti sotto la più alta (${pts(top.score)})${gap < UNCERTAINTY_POINTS ? ', entro l’incertezza' : ''}.`;
  return {
    html: `${maxMs ? 'Entro ' + limit(maxMs) : 'Senza limiti di tempo'}: ${within.length} su ${models.length}. La qualità più alta è <b>${esc(fullName(best))}</b>, <b>${pts(best.score)}</b> in ${secs(best.p50)}. ${tail}`,
    best: best.id,
  };
}

/** Pixel geometry of the chart for a given width (log time axis 2-50 s, quality 50-100). */
export function chartGeometry(width, models) {
  const phone = width < 560;
  const height = Math.round(phone ? Math.min(420, Math.max(320, width * 0.95)) : Math.min(480, Math.max(340, width * 0.6)));
  const m = { l: phone ? 34 : 52, r: phone ? 10 : 24, t: 24, b: 46 };
  const xMin = 2000, xMax = 50000;
  const qLow = Math.min(50, Math.floor(Math.min(...models.map((p) => p.score)) / 10) * 10);
  const X = (ms) => m.l + (Math.log(ms) - Math.log(xMin)) / (Math.log(xMax) - Math.log(xMin)) * (width - m.l - m.r);
  const Y = (q) => m.t + (100 - q) / (100 - qLow) * (height - m.t - m.b);
  return { width, height, phone, m, X, Y, qLow };
}

/**
 * The chart as an SVG string. state: { on:Set(family), selected, maxMs, links, hoverFamily, answer }.
 * Points are <g data-id> groups; the browser adds the interaction.
 */
export function chartSvg(view, state, width) {
  const vis = view.models.filter((m) => state.on.has(m.family) && m.p50 != null);
  const g = chartGeometry(width, view.models);
  const { m, X, Y, phone } = g;
  const W = g.width, H = g.height;
  const xt = [2000, 5000, 10000, 20000, 40000];
  const yt = []; for (let q = g.qLow; q <= 100; q += 10) yt.push(q);
  const color = (p) => `var(--mcb-f${p.color})`;
  let s = `<svg class="mcb-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Qualità contro tempo di risposta mediano, ${vis.length} configurazioni">`;
  if (state.maxMs) {
    const lx = X(state.maxMs);
    s += `<rect class="mcb-zone" x="${lx}" y="${m.t}" width="${Math.max(0, W - m.r - lx)}" height="${H - m.t - m.b}"/>`
      + `<line class="mcb-limit" x1="${lx}" x2="${lx}" y1="${m.t - 6}" y2="${H - m.b}"/>`
      + `<text class="mcb-limit-label" x="${lx + (lx > W - 90 ? -6 : 6)}" y="${m.t + 8}" text-anchor="${lx > W - 90 ? 'end' : 'start'}">oltre ${limit(state.maxMs)}</text>`;
  }
  s += '<g class="mcb-grid">' + yt.map((q) => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(q)}" y2="${Y(q)}"/>`).join('') + xt.map((t) => `<line y1="${m.t}" y2="${H - m.b}" x1="${X(t)}" x2="${X(t)}"/>`).join('') + '</g>';
  s += '<g class="mcb-axis">' + yt.map((q) => `<text x="${m.l - 6}" y="${Y(q) + 4}" text-anchor="end">${q}</text>`).join('')
    + xt.map((t) => `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t / 1000} s</text>`).join('')
    + `<text x="${W - m.r}" y="${H - 6}" text-anchor="end">${phone ? 'Tempo mediano (log)' : 'Tempo di risposta mediano, scala logaritmica'}</text>`
    + `<text x="${m.l - (phone ? 30 : 0)}" y="${m.t - 10}" text-anchor="start">Qualità</text></g>`;
  if (state.links) {
    const groups = {};
    for (const p of vis) (groups[p.name] ||= []).push(p);
    for (const list of Object.values(groups)) if (list.length > 1) {
      const line = [...list].sort((a, b) => a.p50 - b.p50);
      const dim = state.hoverFamily && state.hoverFamily !== line[0].family;
      s += `<path class="mcb-variants${dim ? ' is-dim' : ''}" style="stroke:${color(line[0])}" d="M${line.map((p) => X(p.p50).toFixed(1) + ',' + Y(p.score).toFixed(1)).join(' L')}"/>`;
    }
  }
  const frontier = vis.filter((p) => p.pareto).sort((a, b) => a.p50 - b.p50);
  if (frontier.length > 1) s += `<path class="mcb-frontier" d="M${frontier.map((p) => X(p.p50).toFixed(1) + ',' + Y(p.score).toFixed(1)).join(' L')}"/>`;
  const order = [...vis].sort((a, b) => (a.id === state.selected) - (b.id === state.selected));
  for (const p of order) {
    const x = X(p.p50), y = Y(p.score), sel = p.id === state.selected;
    const dim = state.hoverFamily && state.hoverFamily !== p.family;
    const far = state.maxMs && p.p50 > state.maxMs;
    // Phones: the docked card names the selection, so only the wait answer gets a label.
    const label = phone ? p.id === state.answer : sel || p.id === state.answer || (p.pareto && !far && !dim);
    const right = x < W * 0.62, r = p.pareto ? 7.5 : 6;
    const dot = p.pareto ? `<circle class="mcb-dot" cx="${x}" cy="${y}" r="${r}" style="fill:${color(p)}"/>` : `<circle class="mcb-dot" cx="${x}" cy="${y}" r="${r - 1}" style="fill:var(--surface-canvas);stroke:${color(p)}" stroke-width="2.5"/>`;
    s += `<g class="mcb-pt${sel ? ' is-sel' : ''}${dim ? ' is-dim' : far ? ' is-far' : ''}" data-id="${p.id}" tabindex="${sel ? 0 : -1}" role="button" aria-pressed="${sel}" aria-label="${esc(fullName(p))}: qualità ${pts(p.score)}, ${secs(p.p50)}${p.pareto ? ', sulla frontiera' : ''}">`
      + `<circle class="mcb-hit" cx="${x}" cy="${y}" r="20"/>${sel ? `<circle class="mcb-ring" cx="${x}" cy="${y}" r="${r + 5}"/>` : ''}${dot}`
      + (label ? `<text class="mcb-label" x="${x + (right ? 1 : -1) * (sel ? 20 : 13)}" y="${y + 4}" text-anchor="${right ? 'start' : 'end'}">${esc(phone ? p.short : fullName(p))}</text>` : '')
      + '</g>';
  }
  return s + '</svg>';
}

/** Nearest visible point to a pointer position, within a touch-sized radius (px). */
export function nearestPoint(view, state, width, px, py, radius = 44) {
  const g = chartGeometry(width, view.models);
  let best = null, bestD = radius;
  for (const p of view.models) {
    if (!state.on.has(p.family) || p.p50 == null) continue;
    const d = Math.hypot(g.X(p.p50) - px, g.Y(p.score) - py);
    if (d <= bestD) { best = p; bestD = d; }
  }
  return best;
}

// ---------- HTML renderers (build and browser share them) ----------
export const visibleModels = (view, state) => view.models.filter((m) => state.on.has(m.family));

export function cardHtml(view, state) {
  const vis = visibleModels(view, state);
  const p = view.models.find((m) => m.id === state.selected) || vis[0];
  const top = [...vis].sort(byQuality)[0];
  const gap = top.score - p.score;
  const sampling = p.sampling === 'model-card' ? 'consigliate dal modello' : 'registrate nel run';
  const order = [...vis].sort((a, b) => a.p50 - b.p50);
  const i = order.findIndex((m) => m.id === p.id);
  return `<div class="mcb-card-top"><span class="mcb-k">Configurazione ${i + 1} di ${order.length} <span class="mcb-k-sub">dalla più veloce</span></span>`
    + `<div class="mcb-step"><button type="button" data-step="-1" aria-label="Configurazione più veloce precedente"${i <= 0 ? ' disabled' : ''}>‹</button><button type="button" data-step="1" aria-label="Configurazione successiva, più lenta"${i >= order.length - 1 ? ' disabled' : ''}>›</button></div></div>`
    + `<div class="mcb-name"><span class="mcb-swatch" style="background:var(--mcb-f${p.color})"></span><div><h3>${esc(p.name)}</h3><p>${esc(p.variant || 'configurazione predefinita')}</p></div></div>`
    + `<div class="mcb-big"><div><b>${pts(p.score)}</b><span>qualità su 100</span></div><div><b>${secs(p.p50)}</b><span>tempo mediano</span></div></div>`
    + `<p class="mcb-status ${p.pareto ? 'is-on' : ''}">${p.pareto ? 'Sulla frontiera: nessuna è più veloce e migliore' : 'Superata: un’altra è più veloce e migliore'}</p>`
    + `<p class="mcb-gap">${p === top ? 'La qualità più alta della selezione.' : `${pts(gap)} punti sotto la più alta${gap < UNCERTAINTY_POINTS ? ', entro l’incertezza' : ''}.`}${state.maxMs && p.p50 > state.maxMs ? ` Oltre il limite di ${limit(state.maxMs)}.` : ''}</p>`
    + `<details class="mcb-more"><summary>Dettagli della misura</summary><dl>`
    + `<dt>Tempo al 95° percentile</dt><dd>${p.p95 ? secs(p.p95) : 'N/A'}</dd><dt>Risposte non valide</dt><dd>${p.fail} su ${view.total}</dd>`
    + `<dt>Quantizzazione</dt><dd>${esc(p.quant || 'N/A')}</dd><dt>Impostazioni</dt><dd>${sampling}</dd>`
    + `<dt>Hardware</dt><dd>${esc(p.hardware || 'N/A')}</dd><dt>Misurata il</dt><dd>${p.date ? day(p.date) : 'N/A'}</dd></dl></details>`;
}

export const findingsHtml = (list) => list.map((f) => `<li><span class="mcb-what">${f.what}</span><p>${f.text}</p>${f.scope ? `<span class="mcb-scope">${f.scope}</span>` : ''}</li>`).join('');

const heat = (v) => `color-mix(in srgb, var(--accent-blue) ${Math.round(4 + Math.pow(v / 100, 2) * 30)}%, var(--surface-canvas))`;
export function heatHtml(view, state) {
  const rows = [...visibleModels(view, state)].sort(byQuality);
  return `<thead><tr><th scope="col">Configurazione</th>${view.caps.map((c) => `<th scope="col">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>`
    + rows.map((p) => `<tr data-id="${p.id}"${p.id === state.selected ? ' class="is-sel" aria-current="true"' : ''}><th scope="row"><span class="mcb-swatch" style="background:var(--mcb-f${p.color})"></span>${esc(p.name)}<small>${esc(p.variant || 'predefinita')} · ${pts(p.score)}</small></th>`
      + view.caps.map((c) => `<td style="background:${heat(p.caps[c.id])}">${pts(p.caps[c.id])}</td>`).join('') + '</tr>').join('') + '</tbody>';
}

export function barsHtml(view, state) {
  const vis = visibleModels(view, state);
  const p = view.models.find((m) => m.id === state.selected) || vis[0];
  return `<p class="mcb-bars-for">${esc(fullName(p))}</p>` + view.caps.map((c) => {
    const v = p.caps[c.id], best = Math.max(...vis.map((m) => m.caps[c.id]));
    return `<div class="mcb-bar"><div><span>${esc(c.name)}</span><b>${pts(v)}</b></div><div class="mcb-track" aria-hidden="true"><span class="mcb-fill" style="width:${v}%"></span><span class="mcb-best" style="left:calc(${best}% - 1px)"></span></div></div>`;
  }).join('') + '<p class="mcb-hint">La tacca indica il valore più alto della selezione.</p>';
}

export function resultsHtml(view) {
  const rows = [...view.models].sort(byQuality);
  const table = '<table class="mcb-table"><thead><tr><th scope="col">Configurazione</th><th scope="col">Qualità</th><th scope="col">Mediano</th><th scope="col">95°</th><th scope="col">Non valide</th><th scope="col">Frontiera</th><th scope="col">Quantizzazione</th><th scope="col">Misurata</th></tr></thead><tbody>'
    + rows.map((p) => `<tr><th scope="row">${esc(fullName(p))}</th><td>${pts(p.score)}</td><td>${secs(p.p50)}</td><td>${p.p95 ? secs(p.p95) : 'N/A'}</td><td>${p.fail}</td><td>${p.pareto ? 'sì' : 'no'}</td><td>${esc(p.quant || 'N/A')}</td><td>${p.date ? day(p.date) : 'N/A'}</td></tr>`).join('') + '</tbody></table>';
  const list = '<ul class="mcb-list">' + rows.map((p) => `<li><b>${esc(p.name)}</b><span>${esc(p.variant || 'predefinita')}</span><span class="mcb-list-v">${pts(p.score)} · ${secs(p.p50)} · ${p.pareto ? 'frontiera' : 'superata'}</span></li>`).join('') + '</ul>';
  return table + list;
}

export function methodHtml(view) {
  const reason = (r) => (r === 'missing_or_different_lineage' ? 'misurata su versioni diverse dei test' : r);
  return [
    `Qualità: media dei punteggi normalizzati delle ${view.caps.length} capacità, ${view.caps[0].cases} casi ciascuna. Con ${view.total} casi l’intervallo al 95% è di circa 3-4 punti: differenze più piccole non indicano un vincitore.`,
    `Tempo: tempo di risposta per caso, misurato sul computer del test (${esc(view.hardware || 'N/A')}). Su hardware diverso i valori cambiano; il confronto resta relativo.`,
    'Impostazioni: alcune configurazioni usano i parametri consigliati dal modello, altre quelli registrati nel run. Il confronto tra i due gruppi è osservazionale.',
    'Un valore mancante significa non misurato, mai zero.',
    ...view.excluded.map((e) => `Esclusa dal confronto: ${esc(e.name)} (${e.reasons.map(reason).join(', ')}).`),
    'Il sito non ricalcola nulla: punteggi, coorte e frontiera arrivano dal benchmark pubblicato.',
  ].map((t) => `<li>${t}</li>`).join('');
}

// Wait slider: 0-99 maps to 2-45 s on a log scale; 100 means no limit.
const W_MIN = 2000, W_MAX = 45000;
export const sliderToWait = (v) => (v >= 100 ? 0 : Math.round(Math.exp(Math.log(W_MIN) + (v / 99) * (Math.log(W_MAX) - Math.log(W_MIN))) / 100) * 100);
export const waitToSlider = (ms) => (!ms ? 100 : Math.round((Math.log(ms) - Math.log(W_MIN)) / (Math.log(W_MAX) - Math.log(W_MIN)) * 99));

/** Entry points (homepage, research library, research navigation) share one path and one summary. */
export const LIVE_PATH = 'research/model-capability/live/';
export function liveSummary(snapshot) {
  return {
    path: LIVE_PATH,
    date: day(snapshot.source.generated_at_utc),
    iso: snapshot.source.generated_at_utc,
    configurations: snapshot.counts.configurations,
    cases: snapshot.scope.cases_per_configuration,
    families: new Set(snapshot.models.map((m) => m.family || m.model_key)).size,
  };
}

/**
 * Homepage lead: the highest-quality configuration and the best faster alternative on the published frontier.
 * Deterministic and derived from the snapshot, so the homepage follows each daily sync without hand-typed figures.
 */
export function homeLead(view) {
  const ms = view.models.filter((m) => m.p50 != null);
  const best = [...ms].sort((a, b) => b.score - a.score || a.p50 - b.p50)[0];
  const frontier = ms.filter((m) => m.pareto).sort((a, b) => a.p50 - b.p50);
  const alt = frontier.filter((m) => m.id !== best.id && m.p50 < best.p50).sort((a, b) => b.score - a.score)[0] || null;
  const fastest = frontier[0] || null;
  const round1 = (n) => Math.round(n * 10) / 10;
  let headline = null, gap = null, ratio = null;
  if (alt) {
    gap = round1(best.score) - round1(alt.score);
    ratio = best.p50 / alt.p50;
    const speed = ratio >= 1.95 ? `${ratio < Math.round(ratio) ? 'quasi' : 'più di'} ${Math.round(ratio)} volte più veloce` : `${pts(ratio)} volte più veloce`;
    headline = `${alt.name}: ${pts(gap)} punti in meno, ${speed} del migliore.`;
    if (gap < UNCERTAINTY_POINTS) headline += ' Differenza entro l\'incertezza.';
  }
  const rows = [best, alt, fastest].filter((m, i, a) => m && a.findIndex((x) => x && x.id === m.id) === i);
  const kpi = alt ? { ratio: `${pts(ratio)}×`, gap: pts(gap), withinUncertainty: gap < UNCERTAINTY_POINTS } : null;
  return { best, alt, fastest, frontier, headline, kpi, rows };
}

/**
 * One configuration against the highest-quality one, as a short headline for the homepage.
 * Used at build time (default: the faster frontier alternative) and in the browser when a point is hovered or tapped.
 */
export function compareToBest(m, best, total) {
  const round1 = (n) => Math.round(n * 10) / 10;
  const subject = m.variant ? `${m.short} · ${m.variant}` : m.short;
  // The note reads pre + ref + post; ref (the term of comparison) is emphasized on the page.
  // "Best" is always scoped to the measured selection, never a global ranking.
  // Time is the change in response time versus the best: a percentage reads better than a multiplier.
  const out = (display, unit, pre, ref, post) => ({ subject, display, unit, pre, ref, post, note: pre + ref + post });
  if (m.id === best.id) return out(pts(round1(m.score)), 'su 100', '', 'Il punteggio più alto', ` delle ${total} configurazioni misurate, in ${secs(m.p50)} di risposta.`);
  const ref = `${best.short}, il punteggio più alto (${pts(best.score)})`;
  const gap = round1(best.score) - round1(m.score);
  const within = gap < UNCERTAINTY_POINTS ? ', entro l\'incertezza' : '';
  return out(timeDelta(m.p50, best.p50), 'tempo di risposta', `Con ${pts(gap)} punti di qualità in meno rispetto a `, ref, `${within}.`);
}

/** Response-time change of `ms` against `refMs`, as "−27%" or "+4%" (Unicode minus sign, never a dash). */
export function timeDelta(ms, refMs) {
  const p = Math.round((ms / refMs - 1) * 100);
  return p < 0 ? `−${-p}%` : p > 0 ? `+${p}%` : '0%';
}
