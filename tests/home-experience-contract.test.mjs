import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildView, homeLead, compareToBest, pts } from '../src/lib/mcb-observatory.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read('src/pages/index.astro');
const css = read('src/styles/homepage.css');
const copy = read('src/content/locales/it/homepage.ts');
const signals = read('src/content/locales/it/signals.ts');
const evidence = read('src/lib/homepage-evidence.ts');
const header = read('src/components/layout/SiteHeader.astro');
const footer = read('src/components/layout/SiteFooter.astro');
const commonIt = read('src/content/locales/it/common.ts');
const i18n = read('src/content/i18n.ts');
const sections = ['HomeHero', 'HomePerspective', 'HomeSignals', 'HomeLab', 'HomeProjects', 'HomeInsights', 'HomeAbout'];
const component = (name) => read(`src/components/homepage/${name}.astro`);
const liveView = buildView(JSON.parse(read('public/evidence/model-capability/v2/advanced.json')));
const liveModel = { view: liveView, lead: homeLead(liveView) };

test('homepage is Italian and composes the approved v6 narrative in order', () => {
  assert.match(page, /lang="it"/);
  assert.match(i18n, /DEFAULT_LOCALE: Locale = 'it'/);
  let cursor = -1;
  for (const name of sections) {
    const at = page.indexOf(`<${name} />`);
    assert.ok(at > cursor, `${name} missing or out of order`);
    cursor = at;
  }
  assert.doesNotMatch(page, /data-method-journey|journeyPathModel|MobileHome/, 'legacy method journey must not render');
});

test('every section ships a dedicated desktop and phone layout from one data source', () => {
  for (const name of sections) {
    const source = component(name);
    assert.match(source, /class="hp-d[ "]/, `${name} lacks a desktop layout`);
    assert.match(source, /class="hp-m[ "]/, `${name} lacks a phone layout`);
    assert.match(source, /from '\.\.\/\.\.\/content'/, `${name} must read copy from the shared content entrypoint`);
  }
  assert.match(css, /@media \(max-width: 959px\) \{\s*\.hp-d \{ display: none !important; \}\s*\.hp-m \{ display: block; \}/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('section anchors are unique and shared by both layouts', () => {
  const ids = sections.flatMap((name) => [...component(name).matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual(ids, ['top', 'prospettiva', 'segnali', 'laboratorio', 'progetti', 'insights', 'chi-sono']);
  const about = component('HomeAbout');
  assert.match(about, /id="contatti"/);
  assert.match(about, /id="contatti-m"/);
  assert.match(read('src/scripts/homepage.ts'), /contatti-m/);
});

test('signals separate measurement, reading, implication and falsifier, without a conviction badge', () => {
  const count = (signals.match(/^\s{4}id: '/gm) || []).length;
  assert.equal(count, 3);
  for (const field of ['horizon:', 'thesis:', 'why:', 'observed:', 'sourceHref:', 'reading:', 'business:', 'changeMind:', 'territory:']) {
    assert.equal((signals.match(new RegExp('^\\s{4,}' + field + " ['{]", 'gm')) || []).length, 3, `each signal needs ${field}`);
  }
  assert.match(signals, /Il modello più capace non è necessariamente quello che conviene utilizzare\./);
  const rendered = component('HomeSignals');
  assert.doesNotMatch(rendered, /conviction|Convinzione/);
  for (const label of ['observedLabel', 'readingLabel', 'businessLabel', 'changeMindLabel']) assert.match(rendered, new RegExp(label));
});

test('lab figures are derived from published evidence, never hand-typed', () => {
  assert.match(evidence, /public\/evidence\/model-capability\/v2\/advanced\.json/);
  assert.match(evidence, /public\/evidence\/privacy-anonymization\/v1\/portfolio-summary\.json/);
  assert.match(evidence, /homeLead/);
  assert.match(evidence, /content\/research\/inferenceEfficiency/);
  const lab = component('HomeLab');
  assert.doesNotMatch(lab + copy, /84[.,]8|81[.,]4|73[.,]8|17[.,]6|2[.,]3%|7[.,]15|2[.,]53/);
  assert.match(lab, /non una classifica globale/, 'model result must keep its scope');
  assert.match(lab, /coppie appaiate/, 'runtime result must keep its scope');
});

test('built homepage shows the computed evidence with its scope', { skip: !existsSync(new URL('../dist/index.html', import.meta.url)) }, () => {
  const html = read('dist/index.html');
  // The model card follows the daily MCB sync: expected figures come from the same snapshot, not from literals.
  const { view, lead } = liveModel;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/'/g, '&#39;');
  for (const fragment of [...(() => { const h = compareToBest(lead.alt || lead.best, lead.best, view.models.length); return [pts(h.value) + h.suffix, h.pre.trim(), h.ref]; })(), ...lead.rows.map((m) => pts(m.score)), `Esplora le ${view.models.length} configurazioni`, '+17,6%', '+2,3%', 'non una classifica globale', 'Realistici']) {
    assert.ok(html.includes(fragment) || html.includes(esc(fragment)), `built homepage missing ${fragment}`);
  }
});

test('personal brand: employee-safe copy and LinkedIn as the main contact channel', () => {
  const all = copy + signals + sections.map(component).join('');
  assert.doesNotMatch(all, /Sky Italia|70%|consulenza|pacchetto/i);
  assert.match(copy, /Scrivimi su LinkedIn/);
  assert.match(component('HomeAbout'), /socialLinks\.linkedin/);
  assert.match(commonIt, /disclaimer: 'Progetti e opinioni personali, non del mio datore di lavoro\.'/);
  assert.match(footer, /ftr\.disclaimer/);
});

test('shared header uses Italian navigation, the contact CTA and a phone menu below 960px', () => {
  assert.match(commonIt, /cta: \{ label: 'Scrivimi', href: '#contatti'/);
  assert.match(header, /hdr\.cta/);
  assert.match(header, /@media \(max-width: 959px\)/);
  const site = read('src/content/locales/it/site.ts');
  for (const label of ['Segnali', 'Progetti', 'Ricerca', 'Insights', 'Chi sono']) assert.match(site, new RegExp(`label: '${label}'`));
});

test('phone interactions are progressive enhancements with accessible semantics', () => {
  const persp = component('HomePerspective');
  assert.match(persp, /role="tablist"/);
  assert.match(persp, /role="tabpanel"/);
  assert.match(persp, /aria-controls=/);
  const script = read('src/scripts/homepage.ts');
  assert.match(script, /ArrowRight/);
  assert.match(script, /inert/);
  assert.match(page, /data-hp-sticky inert/);
});
