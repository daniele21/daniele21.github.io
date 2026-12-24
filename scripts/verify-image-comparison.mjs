import assert from 'node:assert/strict';

/** Shared visual contract for the canonical article's image workbench. */
export async function verifyImageComparison(page) {
 const panel=page.locator('[data-image-evidence]');
 await panel.waitFor({state:'visible'});
 const gallery=panel.locator('.ig-samples');
 const scene=panel.locator('[data-ig-item]');
 const photo=panel.locator('[data-ig-photo]');
 assert.equal(await scene.count(),5);
 assert.equal(await panel.locator('[data-ig-base="control"]').count(),0);
 assert.equal(await panel.locator('[data-ig-watch]').count(),0);
 assert.equal(await panel.locator('[data-ig-role]').textContent(),'ORIGINAL');
 assert.ok(await panel.locator('.ig-method').evaluate(el=>!el.open),'Methodology remains collapsed');
 assert.ok(await gallery.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Gallery must not scroll horizontally');
 assert.ok(await scene.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1)),'Every example label must fit');
 const layout=await panel.evaluate(el=>{
  const css=getComputedStyle(el),available=el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
  const rect=selector=>el.querySelector(selector).getBoundingClientRect();
  const gallery=el.querySelector('.ig-samples');
  const compare=rect('.ig-compare'),context=rect('.ig-context'),controls=rect('.ig-controls');
  return {available,columns:getComputedStyle(gallery).gridTemplateColumns.split(' ').length,compareWidth:compare.width,contextWidth:context.width,compareTop:compare.top,compareBottom:compare.bottom,contextTop:context.top,controlsBottom:controls.bottom,photoWidth:rect('[data-ig-photo]').width,photoHeight:rect('[data-ig-photo]').height};
 });
 assert.ok(Math.abs(layout.photoWidth-layout.photoHeight)<=1,'Comparison stays square');
 if(layout.available>=640){
  assert.equal(layout.columns,5);
  assert.ok(layout.compareWidth>=layout.contextWidth*1.9,'Comparison should dominate the desktop layout');
 }else{
  assert.equal(layout.columns,3);
  assert.ok(layout.controlsBottom<=layout.compareTop+1,'Zoom controls precede the mobile comparison');
  assert.ok(layout.contextTop>=layout.compareBottom-1,'Context follows the mobile comparison');
 }
 const box=async()=>photo.evaluate(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top+window.scrollY}});
 // Measure only after web fonts swap in: a late font can rewrap headings above the workbench
 // (e.g. at 320px) and shift it, which is font-loading layout shift, not a comparison change.
 await page.evaluate(()=>document.fonts.ready);
 const initial=await box();
 const labels=await scene.evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
 assert.equal(new Set(labels).size,5);
 for(let i=0;i<5;i++){
  await scene.nth(i).click();
  assert.equal(await scene.nth(i).getAttribute('aria-pressed'),'true');
  assert.equal(await panel.locator('[data-ig-scene]').innerText(),labels[i]);
  assert.equal(await panel.locator('[data-ig-role]').textContent(),'ORIGINAL');
  const current=await box();
  for(const key of ['width','height','top'])assert.ok(Math.abs(current[key]-initial[key])<=1,'Changing examples must not move or resize the comparison: '+key);
 }
 await panel.locator('[data-ig-before], [data-ig-after], [data-ig-full]').evaluateAll(async images=>{for(const image of images){await image.decode();if(!image.naturalWidth)throw Error('Selected evidence image did not load')}});
 assert.match(await panel.locator('[data-ig-generator]').innerText(),/Qwen/);
 await panel.locator('[data-ig-level="8"]').click();
 assert.equal(await panel.locator('[data-ig-zoom]').innerText(),'8×');
 assert.equal(await panel.locator('[data-ig-level="8"]').getAttribute('aria-pressed'),'true');
 assert.equal(await panel.locator('[data-ig-roi]').evaluate(el=>parseFloat(el.style.width)),12.5);
 const range=panel.locator('[data-ig-split]');
 await range.fill('28');
 assert.equal(await panel.locator('[data-ig-line]').evaluate(el=>el.style.left),'28%');
 assert.match(await panel.locator('[data-ig-after-layer]').evaluate(el=>el.style.clipPath),/^inset\(0(?:px)? 0(?:px)? 0(?:px)? 28%\)$/);
 // Reset to the first authored example and the center split for reproducible screenshots.
 await scene.first().click();
 await range.fill('50');
 await panel.locator('img').evaluateAll(async images=>{for(const image of images){await image.decode();if(!image.naturalWidth)throw Error('Evidence image did not load')}});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Exploring evidence must not cause page overflow');
}
