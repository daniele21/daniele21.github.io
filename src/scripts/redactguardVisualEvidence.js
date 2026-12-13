import { redactguardSummary, prettyRedactguardModel } from './redactguardSummary.js';

export function privacyFinding(data) {
  if (data?.benchmark !== 'redactguard-local-anonymization' ||
      data?.publication?.contains_raw_pii !== false ||
      data?.publication?.has_published_model_metrics !== true) return null;
  const dataset = data.datasets?.find(d => d.id === 'challenge');
  if (!Number.isInteger(dataset?.cases) || dataset.cases <= 0) return null;
  const summary = redactguardSummary(data, 'challenge');
  if (!summary.comparable || summary.groups.length !== 1) return null;
  const rows = summary.groups[0].models;
  const publishedRows = data.models.filter(r => r?.dataset === 'challenge');
  const selected = data.source?.selected_runs?.filter(r => r.dataset === 'challenge');
  if (rows.length !== publishedRows.length || selected?.length !== 1 ||
      selected[0].model_count !== rows.length ||
      selected[0].run_id !== summary.groups[0].runId ||
      rows.some(r => r.provenance.cohort_id !== selected[0].cohort_id ||
        r.provenance.comparison_scope !== 'same_run_exploratory')) return null;
  if (new Set(rows.map(r => r.model)).size !== rows.length ||
      rows.some(r => r.cases !== dataset.cases ||
        !Number.isInteger(r.evaluated_cases) || !Number.isInteger(r.inference_failures) ||
        r.evaluated_cases + r.inference_failures !== dataset.cases ||
        ![r.system_leakage_rate, r.precision].every(v => Number.isFinite(v) && v >= 0 && v <= 1))) return null;
  const low = [...rows].sort((a,b) => a.system_leakage_rate - b.system_leakage_rate)[0];
  const high = [...rows].sort((a,b) => b.system_leakage_rate - a.system_leakage_rate)[0];
  const precise = [...rows].sort((a,b) => b.precision - a.precision)[0];
  return { rows: [...rows].sort((a,b) => a.model.localeCompare(b.model)),
    cases: dataset.cases, runId: summary.groups[0].runId, low, high, precise };
}

const pct = n => (n * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
const sessions = new WeakMap();

export function renderPrivacyStory(root, data) {
  const panel = root.querySelector('[data-privacy-story]');
  if (!panel) return;
  const q = key => panel.querySelector('[data-privacy-' + key + ']');
  const measured = q('measured');
  sessions.get(panel)?.abort();
  const controller = new AbortController();
  sessions.set(panel, controller);
  const options = {signal: controller.signal};
  const setMode = original => {
    q('example').dataset.original = String(original);
    panel.querySelectorAll('[data-privacy-mode]').forEach(button => button.setAttribute('aria-pressed', String((button.dataset.privacyMode === 'original') === original)));
    panel.querySelectorAll('[data-privacy-sensitive]').forEach(mark => {
      mark.textContent = original ? mark.dataset.originalValue : 'REDACTED';
    });
  };
  panel.querySelectorAll('[data-privacy-sensitive]').forEach(mark => {
    if (!mark.dataset.originalValue) mark.dataset.originalValue = mark.textContent;
  });
  panel.querySelectorAll('[data-privacy-mode]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.privacyMode === 'original'), options));
  setMode(false);
  const finding = privacyFinding(data);
  measured.hidden = !finding;
  q('bars').replaceChildren();
  if (!finding) return;
  q('cohort').textContent = finding.cases + ' hard cases · ' + finding.rows.length + ' models · same evaluation run (' + finding.runId.slice(0,8) + ')';
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const displayName = row => prettyRedactguardModel(row.model) + (row.model.endsWith('-q4km') || row.model === 'nemotron-nano-4b' ? ' Q4' : '');
  const render = metric => {
    const leakage = metric === 'system_leakage_rate';
    q('metric-label').textContent = leakage ? 'System character leakage · lower is better' : 'Precision on valid predictions · higher is better';
    const bars = q('bars');
    bars.dataset.metric = metric;
    bars.replaceChildren();
    for (const row of finding.rows) {
      const item = make('div','privacy-bar');
      item.setAttribute('role','listitem');
      const head = make('div','privacy-bar-head');
      head.append(make('span','',displayName(row)),make('strong','',pct(row[metric])));
      const track = make('div','privacy-bar-track');
      track.setAttribute('aria-hidden','true');
      const fill = make('div','privacy-bar-fill');
      fill.style.width = row[metric]*100+'%';
      track.append(fill);item.append(head,track);bars.append(item);
    }
    q('finding').textContent = leakage
      ? 'Observed leakage ranged from ' + pct(finding.low.system_leakage_rate) + ' to ' + pct(finding.high.system_leakage_rate) + '. ' + displayName(finding.low) + ' achieved the lowest leakage with ' + pct(finding.low.precision) + ' precision.'
      : displayName(finding.precise) + ' achieved ' + pct(finding.precise.precision) + ' precision, with ' + pct(finding.precise.system_leakage_rate) + ' system leakage. Protecting more information can come at the expense of precision.';
    panel.querySelectorAll('[data-privacy-metric]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.privacyMetric === metric)));
  };
  panel.querySelectorAll('[data-privacy-metric]').forEach(button => button.addEventListener('click', () => render(button.dataset.privacyMetric), options));
  render('system_leakage_rate');
}
