import {existsSync} from 'node:fs';
// Only editorial Markdown; preserve absolute base-aware links even without JS.
export function remarkInsightsMedia({base=''}={}){
 const prefix=base.replace(/\/$/,'');
 return (tree,file)=>{
  const paths=[file.path,...(file.history||[])].filter(Boolean).map(p=>String(p).replace(/\\/g,'/'));
  const frontmatter=file.data?.astro?.frontmatter;
  if(!paths.some(p=>/(^|\/)content\/insights\//.test(p))&&!(frontmatter?.slug&&frontmatter?.category&&typeof frontmatter?.draft==='boolean'))return;
  function walk(n){
   if(n.type==='image'){
    if(!n.alt?.trim())throw Error('Editorial image requires alt text');
    if(!/^\/(images|evidence)\/[a-zA-Z0-9._/-]+$/.test(n.url)||n.url.includes('..')||!existsSync('public'+n.url))throw Error('Editorial image must reference existing public media: '+n.url);
    n.data={...n.data,hProperties:{...n.data?.hProperties,loading:'lazy',decoding:'async','data-zoomable':''}};
   }
   if((n.type==='image'||n.type==='link')&&prefix&&/^\/(?!\/)/.test(n.url)&&!n.url.startsWith(prefix+'/'))n.url=prefix+n.url;
   for(const c of n.children||[])walk(c);
  }
  walk(tree);
 };
}
