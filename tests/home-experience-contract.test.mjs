import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildView, homeLead } from '../src/lib/mcb-observatory.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read('src/pages/index.astro');
const css = read('public/brand/home.css');
const copy = read('src/content/locales/it/homepage.ts');
const signals = read('src/content/locales/it/signals.ts');
const evidence = read('src/lib/homepage-evidence.ts');
const header = read('src/components/layout/SiteHeader.astro');
const footer = read('src/components/layout/SiteFooter.astro');
const commonIt = read('src/content/locales/it/common.ts');
const i18n = read('src/content/i18n.ts');
const sections = ['HomeHero', 'HomeSignals', 'HomeLab', 'HomePerspective', 'HomeProjects', 'HomeInsights', 'HomeAbout'];
const component = (name) => read(`src/components/homepage/${name}.astro`);
const liveView = buildView(JSON.parse(read('public/evidence/model-capability/v2/advanced.json')));
const liveModel = { view: liveView, lead: homeLead(liveView) };

test('homepage is Italian and composes the V16B narrative in order: vision, evidence, reading, method, delivery', () => {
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

test('responsive motion uses one set of accessible sections', () => {
 const source=sections.map(component).join('');
 for(const id of ['top','laboratorio','segnali','prospettiva','progetti','articoli','insights','chi-sono','contatti','contatti-m']){
   assert.equal(source.split('id="'+id+'"').length,2,id);
 }
 assert.match(css,/prefers-reduced-motion: reduce/);
 assert.match(css,/max-width: ?999px/);
 assert.match(component('HomeHero'),/aria-controls="site-menu"/);
 assert.match(component('HomeHero'),/aria-expanded="false"/);
});

test('signals separate measurement, reading, implication and falsifier, without a conviction badge', () => {
  const count = (signals.match(/^\s{4}id: '/gm) || []).length;
  assert.equal(count, 3);
  for (const field of ['horizon:', 'thesis:', 'why:', 'observed:', 'sourceHref:', 'reading:', 'business:', 'changeMind:', 'territory:']) {
    assert.equal((signals.match(new RegExp('^\\s{4,}' + field + " ['{]", 'gm')) || []).length, 3, `each signal needs ${field}`);
  }
  assert.match(signals, /Il modello migliore non è sempre la scelta migliore\./);
  // Each signal points to its own experiment, not to a generic homepage anchor.
  const hrefs = [...signals.matchAll(/sourceHref: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ['research/inference-efficiency/', 'research/model-capability/live/', 'research/privacy-anonymization/']);
  const rendered = component('HomeSignals');
  assert.doesNotMatch(rendered, /conviction|Convinzione/);
  assert.match(rendered,/cards.map/);
  assert.doesNotMatch(rendered,/card\.proof|signal-proof/);
  assert.equal(rendered.split('class="signal-action"').length,2);
  assert.equal(rendered.split('class="glyph"').length,4);
  for(const label of ['class="signal-action"','class="textlink"']) assert.ok(rendered.includes(label));
});

test('lab figures are derived from published evidence, never hand-typed', () => {
  assert.match(evidence, /public\/evidence\/model-capability\/v2\/advanced\.json/);
  assert.match(evidence, /public\/evidence\/privacy-anonymization\/v1\/portfolio-summary\.json/);
  assert.match(evidence, /homeLead/);
  assert.match(evidence, /content\/research\/inferenceEfficiency/);
  const lab = component('HomeLab');
  assert.doesNotMatch(lab + copy, /84[.,]8|81[.,]4|73[.,]8|17[.,]6|2[.,]3%|7[.,]15|2[.,]53/);
  assert.match(lab.replace(/\s+/g,' '), /non una classifica globale/, 'model result must keep its scope');
  assert.match(lab, /view\.hardware/, 'model result must name the measured hardware');
  assert.doesNotMatch(lab, /data-hp-swipe|data-hp-dots/, 'no phone carousel: studies are listed, not swiped');
});

test('built homepage shows the computed evidence with its scope', { skip: !existsSync(new URL('../dist/index.html', import.meta.url)) }, () => {
  const html = read('dist/index.html').replace(/\s+/g,' ');
  // The model card follows the daily MCB sync: expected figures come from the same snapshot, not from literals.
  const { view, lead } = liveModel;
  for (const fragment of [view.hardware.replace(' · ', ', '), ...lead.rows.map(m=>m.score.toLocaleString('it-IT',{maximumFractionDigits:1})),view.models.length+' configurazioni', 'non una classifica globale', 'Tutti gli esperimenti']) assert.ok(html.includes(fragment),fragment);
  const grid=html.split('id="segnali"')[1].split('</section>')[0];
  assert.equal((grid.match(/class="signal-tile"/g)||[]).length,3);
  const links=[...grid.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(links).size,3);
  for(const href of links) assert.ok(existsSync(new URL('../dist/'+href.replace(/^\/(dev\/|pr-preview\/\d+\/)?/,'')+'index.html',import.meta.url)),href);
  const items = JSON.parse(html.match(/data-models="([^"]+)"/)[1].replaceAll('&quot;', '"'));
  assert.deepEqual(items.map(m=>[m.id,m.p50,m.score,m.pareto]),view.models.filter(m=>m.p50>0).map(m=>[m.id,m.p50,m.score,m.pareto]));
  assert.equal((html.match(/class="chart-point/g)||[]).length,items.length);
});

test('personal brand: employee-safe copy and LinkedIn as the main contact channel', () => {
  const all = copy + signals + sections.map(component).join('');
  assert.doesNotMatch(all, /70%|30% di churn|pacchetto/i);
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
  const labels = [...site.matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(labels, ['Segnali', 'Laboratorio', 'Progetti', 'Articoli', 'Chi sono'], 'signals first, then lab, projects, articles, about');
  assert.match(site, /label: 'Laboratorio', href: '#laboratorio'/);
});

test('hero, navigation and Pareto interactions preserve the compact design',()=>{
 const hero=component('HomeHero');
 assert.match(hero,/AI Strategist &amp; Builder/);
 assert.ok(hero.indexOf('href="#segnali"') < hero.indexOf('href="#laboratorio"'));
 assert.match(hero,/class="primary" href="#segnali"/);
 assert.match(hero,/class="secondary" href="#posizione"/);
 const motion=read('src/scripts/brand-motion.js');
 for(const key of ['ScrollTrigger','Lenis','prefers-reduced-motion','panel.showModal()', 'panel.addEventListener("cancel"', 'aria-expanded','refreshInit']) assert.ok(motion.includes(key));
 const chart=read('src/scripts/brand-chart.js');
 for(const key of ['focusin','pointerdown','pointermove','Escape','p50','score'])assert.ok(chart.includes(key));
 for(const name of ['hero.png','about.png'])assert.ok(existsSync('public/brand/'+name));
 assert.doesNotMatch(component('HomeLab'),/bio-portrait|hero-person/);
});

test('Navy menu separates six main destinations from profile and contact links', () => {
  const menu = component('HomeHero').match(/<dialog id="site-menu"[^>]*>([\s\S]*?)<\/dialog>/)[1];
  const nav = menu.match(/<nav[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), [
    'segnali', 'laboratorio', 'prospettiva', 'progetti', 'articoli', 'chi-sono'
  ]);
  for (const id of ['#top', '#posizione', '/about/#interventi', '#contatti', 'socialLinks.linkedin']) {
    assert.ok(menu.includes(id), id);
  }
  assert.ok(existsSync('public/brand/b5-micro-white.svg'));
});
