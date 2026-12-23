import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base='public/evidence/inference-efficiency/v1/';
const bytes=readFileSync(base+'native-evidence.json');
const e=JSON.parse(bytes);
const s=JSON.parse(readFileSync(base+'source.json','utf8'));
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const median=xs=>{const a=[...xs].sort((a,b)=>a-b);return(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2};
test('imported evidence is byte-identical to the pinned Experiments Git blob',()=>{
 const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(sha,s.blob);assert.match(s.commit,/^[a-f0-9]{40}$/);assert.equal(e.schema,'qwen4-native-evidence/v1');
});
test('executive numbers derive from matched physical trials',()=>{
 const p=e.comparisons.find(c=>c.id===e.executive.baselineComparison).pairs;
 assert.equal(p.length,6);assert.equal(mean(p.map(x=>x[0])).toFixed(2),'17.09');assert.equal(mean(p.map(x=>x[1])).toFixed(2),'20.09');
 assert.equal((100*(median(p.map(x=>x[1]/x[0]))-1)).toFixed(2),'2.32');
 assert.equal(p.filter(x=>x[0]<15).length,2);assert.equal(p.filter(x=>x[1]<15).length,0);
 assert.equal(e.comparisons.reduce((a,c)=>a+c.pairs.length*2,0),76);
 assert.equal(e.roofline.reduce((a,r)=>a+Number(r[3]),0),191);
 assert.equal(e.cache[3].reads,e.cache[4].reads);
});
test('site entry points reuse a single evidence presentation and native project route',()=>{
 for(const path of ['src/components/landing/ResearchHighlights.astro','src/components/landing/ExperimentResultsExplorer.astro','src/pages/korgis.astro','src/pages/korgis/native.astro','src/pages/research/inference-efficiency.astro'])
   assert.match(readFileSync(path,'utf8'),/InferenceEvidencePreview/);
 const page=readFileSync('src/pages/research/inference-efficiency.astro','utf8');
 assert.match(page,/data-cache-explorer/);assert.doesNotMatch(page,/<iframe\b/);assert.doesNotMatch(page,/<main\b/);
});

test('both project heroes communicate complementary objectives before the main visual',()=>{
 const hero=readFileSync('src/components/project/ProjectHero.astro','utf8');
 assert.match(hero,/<slot name="context" \/>/);
 assert.ok(hero.indexOf('<slot name="context"')<hero.indexOf('class="project-hero-visual"'));
 const family=readFileSync('src/components/project/KorgisFamily.astro','utf8');
 assert.match(family,/Serving infrastructure/);
 assert.match(family,/Inference engine research/);
 assert.match(family,/integration into Korgis Server is not yet qualified/);
 assert.match(family,/aria-current=\{p\.id===current\?'page':undefined\}/);
 for(const [path,current] of [['src/pages/korgis.astro','server'],['src/pages/korgis/native.astro','native']]){
   const page=readFileSync(path,'utf8');
   assert.match(page,new RegExp('<KorgisFamily slot="context" current="'+current+'"'));
 }
});

test('native brand assets match the pinned engine repository except documented punctuation',()=>{
 const dir='public/images/korgis-native/brand/';
 const source=JSON.parse(readFileSync(dir+'source.json','utf8'));
 assert.equal(source.repository,'daniele21/korgis-native');
 assert.match(source.commit,/^[a-f0-9]{40}$/);
 // Restore only the explicitly allowed website punctuation edits before hashing.
 // The upstream blob IDs stay pinned; any other change (including SVG geometry) fails.
 const originalSeparator=' '+String.fromCodePoint(0x2014)+' ';
 const overrides={
   'logo.svg':['Korgis Native: Silicon Core'],
   'social-card.svg':['Korgis Native: social preview'],
   'README.md':['Korgis Native brand kit: v1.0','KN-BRAND-01: documentation/visual identity only']
 };
 for(const [name,blob] of Object.entries(source.blobs)){
   let content=readFileSync(dir+name);
   if(overrides[name]){
     let restored=content.toString('utf8');
     for(const phrase of overrides[name]){
       assert.equal(restored.split(phrase).length,2,'Expected one documented website override: '+phrase);
       restored=restored.replace(phrase,phrase.replace(': ',originalSeparator));
     }
     content=Buffer.from(restored);
   }
   assert.equal(createHash('sha1').update('blob '+content.length+'\0').update(content).digest('hex'),blob,name);
 }
 const native=readFileSync('src/pages/korgis/native.astro','utf8');
 assert.equal((native.match(/logoPath="images\/korgis-native\/brand\/icon\.svg"/g)||[]).length,2);
});

test('canonical research shares the Updates reader shell without a product landing layout',()=>{
 const ordinary=readFileSync('src/layouts/ArticleLayout.astro','utf8');
 const research=readFileSync('src/pages/research/inference-efficiency.astro','utf8');
 const shell=readFileSync('src/layouts/ArticleShell.astro','utf8');
 for(const page of [ordinary,research]){assert.match(page,/<ArticleShell\b/);assert.match(page,/<ArticleRelations\b/)}
 assert.doesNotMatch(research,/<(?:ProjectHero|ProjectSection|ProductSubHeader)\b/);
 assert.match(shell,/data-reader/);assert.match(shell,/data-reading-body/);assert.match(shell,/preview-toc/);
 for(const id of ['overview','evidence','method','findings','status'])assert.ok(research.includes('id="'+id+'"'));
 for(const marker of ['overview','performance-comparison','method','cache-explorer','gpu-profile','decision','evidence-boundary'])assert.ok(research.includes('snapshot="'+marker+'"'));
});


test('canonical research leads with median paired decode gain and distinguishes mean bars',()=>{
 const page=readFileSync('src/pages/research/inference-efficiency.astro','utf8');
 const preview=readFileSync('src/components/evidence/InferenceEvidencePreview.astro','utf8');
 assert.match(page, /<InferenceEvidencePreview[^>]*snapshot="overview"[^>]*primaryMetric="paired-median"/);
 assert.match(preview, /primaryMetric='mean'/);
 assert.match(preview, /pairedMedian\?summary\.pairedGain:summary\.after/);
 assert.match(preview, /MEDIAN PAIRED DECODE GAIN/);
 assert.match(preview, /MEAN DECODE SPEED/);
 assert.match(preview, /mean speed gain/);
 assert.match(preview, /DwarfStar · upstream config/);
 assert.doesNotMatch(preview, /DwarfStar · M5 Max reference/);
 assert.match(preview, /Both runtimes on the same Mac/);
 assert.match(preview, /Mean includes two slow baseline trials/);
});
