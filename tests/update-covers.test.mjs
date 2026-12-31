import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {resolveUpdateCover,defaultUpdateCover} from '../src/lib/update-covers.mjs';
test('explicit cover takes precedence over research-derived cover',()=>{
 assert.deepEqual(resolveUpdateCover({cover:'/images/a.png',coverAlt:'A',canonicalResearch:'model-capability'}),{path:'/images/a.png',alt:'A'});
});
test('all registered editorial cover files exist and research covers are 1200x675',async()=>{
 const sharp=(await import('sharp')).default;
 for(const data of ['image-generation','model-capability','privacy-anonymization','decision-benchmarks','inference-efficiency'].map(canonicalResearch=>({canonicalResearch})).concat([{}])){
  const cover=resolveUpdateCover(data);
  const file='public'+cover.path;
  assert.ok(existsSync(file),file);
  if(data.canonicalResearch){const m=await sharp(file).metadata();assert.deepEqual([m.width,m.height],[1200,675],file)}
 }
 assert.equal(resolveUpdateCover({relatedResearch:['model-capability']}).path,'/images/updates/covers/model-capability.png');
 assert.deepEqual(resolveUpdateCover({slug:'new-note'}),defaultUpdateCover);
});

test('built social previews follow the editorial cover or the signal illustration', {
  skip: !existsSync('dist/index.html') && 'requires the Astro build',
}, async () => {
  const {readFile,readdir}=await import('node:fs/promises');
  const sharp=(await import('sharp')).default;
  for(const section of ['updates','research','segnali']){
    for(const slug of await readdir('dist/'+section)){
      const file=`dist/${section}/${slug}/index.html`;
      if(!existsSync(file)) continue;
      const html=await readFile(file,'utf8');
      const cover=html.match(/class="(?:preview-article-cover|signal-take|signal-cover)"[^>]*>[\s\S]*?<img src="([^"]+)"/)?.[1];
      if(!cover && section!=='segnali') continue;
      const meta=key=>html.match(new RegExp(`(?:property|name)="${key}" content="([^"]+)"`))?.[1];
      const image=meta('og:image');
      assert.equal(meta('twitter:image'),image,file);
      const path=new URL(image).pathname;
      if(cover) assert.equal(path,cover,file);
      else assert.ok(path.endsWith(`/og/segnali/${slug}.png`),file);
      const {width,height}=await sharp('dist'+path.slice(path.search(/\/(?:og|images)\//))).metadata();
      assert.equal(+meta('og:image:width'),width,file);
      assert.equal(+meta('og:image:height'),height,file);
    }
  }
});
