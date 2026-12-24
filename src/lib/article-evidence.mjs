/**
 * Evidence blocks an Article may embed. Each one reuses the self-contained lead figure of its
 * canonical research page, so the data lives in one place. Extend only with components that
 * render standalone (no in-page anchors or page-level scripts).
 */
export const articleEvidenceTargets=['model-capability','decision-benchmarks','privacy-anonymization'];
const markerPrefix='Evidence block:';
const markerLine=/^Evidence block: ([a-z0-9-]+)$/;
const markerHtml=/<p>Evidence block: ([a-z0-9-]+)<\/p>/g;

export function articleEvidenceId(value){
 const trimmed=value.trim();
 if(!trimmed.startsWith(markerPrefix))return null;
 const id=trimmed.match(markerLine)?.[1];
 if(!id||!articleEvidenceTargets.includes(id))throw Error('Unsupported article evidence block: '+trimmed.slice(markerPrefix.length).trim()+' (allowed: '+articleEvidenceTargets.join(', ')+')');
 return id;
}

/** Splits rendered article HTML at marker paragraphs; each target may appear once. */
export function splitArticleHtml(html){
 const parts=[],seen=new Set();let last=0;
 for(const m of html.matchAll(markerHtml)){
  const id=articleEvidenceId('Evidence block: '+m[1]);
  if(seen.has(id))throw Error('Article evidence block used more than once: '+id);
  seen.add(id);
  parts.push({html:html.slice(last,m.index)},{target:id});
  last=m.index+m[0].length;
 }
 parts.push({html:html.slice(last)});
 if(parts.some(p=>p.html?.includes(markerPrefix)))throw Error('Malformed article evidence marker');
 return parts.filter(p=>p.target||p.html.trim());
}

export const stripEvidenceMarkers=body=>body.replace(/^Evidence block: [a-z0-9-]+$/gm,'');
