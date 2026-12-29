/**
 * Evidence blocks an Article may embed. Each one reuses the self-contained lead figure of its
 * canonical research page, so the data lives in one place. Extend only with components that
 * render standalone (no in-page anchors or page-level scripts).
 */
export const articleEvidenceTargets=['model-capability','decision-benchmarks','privacy-anonymization'];
const markerPrefix='Evidence block:';
const captionPrefix='Evidence caption:';
const markerLine=/^Evidence block: ([a-z0-9-]+)$/;
const markerHtml=/<p>Evidence block: ([a-z0-9-]+)<\/p>/g;

export function articleEvidenceId(value){
 const trimmed=value.trim();
 if(!trimmed.startsWith(markerPrefix))return null;
 const id=trimmed.match(markerLine)?.[1];
 if(!id||!articleEvidenceTargets.includes(id))throw Error('Unsupported article evidence block: '+trimmed.slice(markerPrefix.length).trim()+' (allowed: '+articleEvidenceTargets.join(', ')+')');
 return id;
}

/** An optional, short, plain-text qualification for the immediately preceding evidence block. */
export function articleEvidenceCaption(value){
 const trimmed=value.trim();
 if(!trimmed.startsWith(captionPrefix))return null;
 const note=trimmed.slice(captionPrefix.length).trim();
 if(!trimmed.startsWith(captionPrefix+' ')||!note||note.length>400||/[\r\n]/.test(note)||note.includes(markerPrefix)||note.includes(captionPrefix))throw Error('Invalid article evidence caption (expected one plain-text line, 1-400 characters)');
 return note;
}

// Decode only plain text from the rendered Markdown paragraph, once. The result is rendered
// by Astro as escaped text, never as HTML. Markdown formatting inside the caption fails closed.
function decodeCaptionText(s){
 return s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,entity=>{
  const named={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};
  const key=entity.toLowerCase();
  if(Object.hasOwn(named,key))return named[key];
  const n=key.startsWith('&#x')?Number.parseInt(key.slice(3,-1),16):Number.parseInt(key.slice(2,-1),10);
  if(!Number.isInteger(n)||n<=0||n>0x10ffff||n>=0xd800&&n<=0xdfff)throw Error('Invalid character entity in evidence caption');
  return String.fromCodePoint(n);
 });
}

/** Splits rendered article HTML at marker paragraphs; each target may appear once. */
export function splitArticleHtml(html){
 const parts=[],seen=new Set();let last=0;
 for(const m of html.matchAll(markerHtml)){
  const id=articleEvidenceId('Evidence block: '+m[1]);
  if(seen.has(id))throw Error('Article evidence block used more than once: '+id);
  seen.add(id);
  parts.push({html:html.slice(last,m.index)});
  const part={target:id};
  last=m.index+m[0].length;
  const caption=html.slice(last).match(/^\s*<p>Evidence caption: ([^<]+)<\/p>/);
  if(caption){
   part.captionNote=articleEvidenceCaption(captionPrefix+' '+decodeCaptionText(caption[1]));
   last+=caption[0].length;
  }
  parts.push(part);
 }
 parts.push({html:html.slice(last)});
 if(parts.some(p=>p.html&&(p.html.includes(markerPrefix)||p.html.includes(captionPrefix))))throw Error('Malformed article evidence marker or caption: a caption must immediately follow its evidence block');
 return parts.filter(p=>p.target||p.html.trim());
}

export const stripEvidenceMarkers=body=>body.replace(/^Evidence block: [a-z0-9-]+$/gm,'').replace(/^Evidence caption: /gm,'');
