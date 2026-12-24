import {existsSync} from 'node:fs';
// Sätteri is Astro 7's native processor. No legacy remark dependency.
export function insightsMedia(base=''){
 const prefix=base.replace(/\/$/,'');
 const editorial=ctx=>/(^|\/)content\/insights\//.test(ctx.fileURL?.pathname||'')||Boolean(ctx.data?.astro?.frontmatter?.slug&&ctx.data?.astro?.frontmatter?.category);
 const rewrite=(node,ctx)=>{
  if(prefix&&/^\/(?!\/)/.test(node.url)&&!node.url.startsWith(prefix+'/'))ctx.setProperty(node,'url',prefix+node.url);
 };
 return {name:'insights-media',
  image(node,ctx){
   if(!editorial(ctx))return;
   const path=prefix&&node.url.startsWith(prefix+'/')?node.url.slice(prefix.length):node.url;
   if(!node.alt?.trim())throw Error('Editorial image requires alt text');
   if(!/^\/(images|evidence)\/[a-zA-Z0-9._/-]+$/.test(path)||path.includes('..')||!existsSync('public'+path))throw Error('Editorial image must reference existing public media: '+path);
   rewrite(node,ctx);
  },
  link(node,ctx){if(editorial(ctx))rewrite(node,ctx)}
 };
}
