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
  buttons.forEach(b=>b.addEventListener('click',()=>{size=b.dataset.size||'0';apply();controls!.removeAttribute('open');controls!.querySelector('summary')?.focus();update()}));apply();controls.hidden=false;progress.hidden=false;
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
