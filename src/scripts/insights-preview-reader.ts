const article=document.querySelector<HTMLElement>('[data-reader]');
const body=document.querySelector<HTMLElement>('[data-reading-body]');
const progress=document.querySelector<HTMLElement>('[data-reading-progress]');
const controls=document.querySelector<HTMLElement>('[data-reader-controls]');
if(article&&body&&progress&&controls){
  const key='insights-reading-size-v1';
  const sizes=['-1','0','1'];
  let size='0';
  try{const saved=localStorage.getItem(key);if(saved&&sizes.includes(saved))size=saved}catch{}
  const buttons=Array.from(controls.querySelectorAll<HTMLButtonElement>('[data-size]'));
  function apply(){article!.dataset.readingSize=size;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===size)));try{localStorage.setItem(key,size)}catch{}}
  buttons.forEach(b=>b.addEventListener('click',()=>{size=b.dataset.size||'0';apply();controls!.removeAttribute('open');controls!.querySelector('summary')?.focus();update()}));apply();controls.hidden=false;progress.hidden=article.dataset.contentType==='Short note';
  const links=Array.from(article.querySelectorAll<HTMLAnchorElement>('.preview-toc a'));
  const headings=Array.from(body.querySelectorAll<HTMLElement>('h2[id]'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&controls.hasAttribute('open')){controls.removeAttribute('open');controls.querySelector('summary')?.focus()}});
  document.addEventListener('pointerdown',e=>{if(e.target instanceof Node&&!controls.contains(e.target))controls.removeAttribute('open')});
  links.forEach(a=>a.addEventListener('click',()=>a.closest('details')?.removeAttribute('open')));
  let frame=0;
  function update(){
    const rect=body!.getBoundingClientRect();const top=Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'))||66;
    const distance=Math.max(1,rect.height-window.innerHeight+top);
    const fraction=Math.min(1,Math.max(0,(top-rect.top)/distance));
    progress!.style.setProperty('--reading-progress',String(fraction));
    let current=headings[0]?.id;
    for(const heading of headings){if(heading.getBoundingClientRect().top<=top+40)current=heading.id}
    links.forEach(a=>{if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;update()})}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);if('ResizeObserver'in window)new ResizeObserver(schedule).observe(body);update();
}

const copy=document.querySelector<HTMLButtonElement>('[data-copy-update-link]');
const copyStatus=document.querySelector<HTMLElement>('[data-copy-update-status]');
if(copy&&copyStatus&&navigator.clipboard?.writeText){
 const italian=document.documentElement.lang==='it';
 const label=copy.textContent||'Copy link';
 let timer:number|undefined;
 copy.hidden=false;
 copy.addEventListener('click',async()=>{
  try{
   await navigator.clipboard.writeText(new URL(location.pathname,location.origin).href);
   copy.textContent=italian?'Copiato':'Copied';
   copyStatus.textContent=italian?'Link copiato':'Link copied';
   clearTimeout(timer);
   timer=window.setTimeout(()=>{copy.textContent=label;copyStatus.textContent=''},2000);
  }catch{
   copyStatus.textContent=italian?'Impossibile copiare. Copia il link dalla barra degli indirizzi.':'Could not copy. Copy the address from your browser.';
  }
 });
}
const prose=document.querySelector<HTMLElement>('.editorial-markdown');
if(prose){
 const base=document.querySelector<HTMLLinkElement>('link[rel="alternate"][type="application/rss+xml"]')?.getAttribute('href')?.replace(/rss\.xml$/,'').replace(/\/$/,'')||'';
 for(const img of prose.querySelectorAll<HTMLImageElement>('img')){
  const src=img.getAttribute('src')||'';
  if(base&&src.startsWith('/')&&!src.startsWith(base+'/'))img.src=base+src;
  img.loading='lazy';img.decoding='async';img.dataset.zoomable='';
  if(!img.closest('a,button')){const link=document.createElement('a');link.href=img.src;link.setAttribute('aria-label','Enlarge image: '+img.alt);link.className='editorial-image-link';img.before(link);link.append(img);link.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}})}
 }
 for(const a of prose.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')){const href=a.getAttribute('href')||'';if(base&&!href.startsWith(base+'/'))a.href=base+href}
 for(const h of prose.querySelectorAll<HTMLElement>('h2[id],h3[id]')){const a=document.createElement('a');a.className='preview-anchor';a.href='#'+h.id;a.textContent=' #';a.setAttribute('aria-label','Link to '+h.textContent);h.append(a)}
 for(const table of prose.querySelectorAll('table')){const wrap=document.createElement('div');wrap.className='editorial-table-scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Scrollable table');table.before(wrap);wrap.append(table)}
 for(const pre of prose.querySelectorAll('pre'))pre.tabIndex=0;
}
