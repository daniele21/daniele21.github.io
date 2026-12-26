import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const page = fs.readFileSync('src/pages/about.astro', 'utf8');
const read = path => fs.readFileSync(path, 'utf8');

test('Italian biography connects the home, career, speaking and lab across deployment bases', () => {
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.match(page, /lang="it"/);
  assert.match(page, /ProfilePage/);
  const html = read('dist/about/index.html');
  const home = read('dist/index.html');
  for (const id of ['percorso','interventi']) {
    assert.ok(html.includes('id="' + id + '"'));
    assert.match(home, new RegExp('/about/?#' + id));
  }
  for (const id of ['laboratorio','prospettiva']) {
    assert.ok(home.includes('id="' + id + '"'));
    assert.ok(html.includes('/#' + id));
  }
  assert.ok(fs.existsSync('dist/images/nova-111-2022.webp'));
  assert.match(html, /details\/recommendations/);
  assert.match(html, /mailto:.*?Invito%20evento/);
});

test('public career facts distinguish employers, education and independent work', () => {
  for (const item of ['Accenture','Gruppo Distribuzione','Sky Italia','Talentware','Politecnico di Milano','Nova 111','80 articoli','150 progetti','Ricerca indipendente']) {
    assert.ok(page.includes(item), item);
  }
  assert.doesNotMatch(page, /70%|30%|five.nines|CVPR|Gold Impact Writer|150\+ (mentees|people mentored)|Data Scientist Manager|70B.*competitive|guarantee true data sovereignty/i);
  assert.match(page, /Local AI First/);
  assert.match(page, /youtube\.com/);
  assert.match(page, /community\.codemotion\.com/);
});
