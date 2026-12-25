/**
 * Article covers for the canonical research editions (1200×675, Italian copy).
 * Every figure comes from the same public evidence the research pages render; nothing is hand-typed.
 * The output is committed; normal builds do not run this script.
 *
 * Text is rendered by Chromium (Playwright) with the site fonts, so covers match the site typography.
 * COVER_FONT_DIR must contain plus-jakarta-sans-latin-800-normal.ttf, inter-latin-400-normal.ttf and
 * inter-latin-600-normal.ttf (for example from @fontsource, OFL licensed). Playwright is the review tool
 * already used by the visual checks: npm install --no-save --package-lock=false playwright@1.55.0
 *   COVER_FONT_DIR=/path/to/fonts node scripts/generate-research-covers.mjs
 */
import fs from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {chromium} from 'playwright';
import {selectModelLead,selectDecisionLead} from '../src/lib/research-lead-evidence.mjs';
import {selectPrivacyEvidence} from '../src/lib/privacy-evidence.mjs';

const FONT_DIR=process.env.COVER_FONT_DIR;
const FONTS={display:['Plus Jakarta Sans',800,'plus-jakarta-sans-latin-800-normal.ttf'],body:['Inter',400,'inter-latin-400-normal.ttf'],strong:['Inter',600,'inter-latin-600-normal.ttf']};
if(!FONT_DIR||Object.values(FONTS).some(f=>!fs.existsSync(join(FONT_DIR,f[2]))))throw Error('Set COVER_FONT_DIR to a folder with '+Object.values(FONTS).map(f=>f[2]).join(', '));
const fontFaces=Object.values(FONTS).map(([family,weight,file])=>`@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/ttf;base64,${fs.readFileSync(join(FONT_DIR,file)).toString('base64')})}`).join('');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1200,height:675},deviceScaleFactor:1});

const read=p=>JSON.parse(fs.readFileSync('public/evidence/'+p,'utf8'));
const OUT='public/images/updates/covers';
fs.mkdirSync(OUT,{recursive:true});

const W=1200,H=675,PAD=72;
const C={bg:'#0f1b33',grid:'#2a3c5c',ink:'#f3f6fc',muted:'#a9b9d1',blue:'#84aaff',teal:'#66d8c6',orange:'#ffc08a'};
const num=(v,d=1)=>v.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=(v,d=1)=>num(v*100,d)+'%';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/**
 * One cover: SVG shapes plus absolutely positioned text. `y` of a text is its visual centre line,
 * so labels line up with the shapes they describe. `background` is a data URL drawn under everything.
 */
function cover(){
 const shapes=[],texts=[];
 return {
  shape(s){shapes.push(s)},
  text(x,y,s,{size=22,font='body',fill=C.muted,anchor='start',spacing=0}={}){texts.push({x,y,s,size,font,fill,anchor,spacing})},
  async render({background}={}){
   const tx={start:'0',middle:'-50%',end:'-100%'};
   const html=texts.map(t=>{const [family,weight]=FONTS[t.font];return `<div style="position:absolute;left:${t.x}px;top:${t.y}px;transform:translate(${tx[t.anchor]},-50%);font:${weight} ${t.size}px/1.15 '${family}';color:${t.fill};letter-spacing:${t.spacing}px;white-space:nowrap">${esc(t.s)}</div>`}).join('');
   const ground=background?`<img src="${background}" style="position:absolute;inset:0;width:${W}px;height:${H}px">`:`<div style="position:absolute;inset:0;background:${C.bg};border-top:6px solid ${C.teal}"></div>`;
   await page.setContent(`<!doctype html><meta charset="utf-8"><style>${fontFaces}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}</style>${ground}<svg style="position:absolute;inset:0" width="${W}" height="${H}">${shapes.join('')}</svg>${html}`);
   await page.evaluate(()=>document.fonts.ready);
   if(await page.evaluate(()=>[...document.fonts].some(f=>f.status==='error')))throw Error('Cover font failed to load');
   return sharp(await page.screenshot({type:'png'}));
  }
 };
}
/** Shared frame: kicker, two-line headline and scope caption. */
function framed({kicker,lines,caption}){
 const c=cover();
 c.text(PAD,96,kicker,{size:20,font:'strong',fill:C.teal,spacing:3});
 lines.forEach((l,i)=>c.text(PAD,166+i*68,l,{size:58,font:'display',fill:C.ink,spacing:-.5}));
 c.text(PAD,H-48,caption,{size:20});
 return c;
}
async function save(name,c){
 await (await c.render()).png({compressionLevel:9,palette:true,quality:95}).toFile(`${OUT}/${name}.png`);
 console.log('wrote',`${OUT}/${name}.png`);
}
const dot=(x,y,r,fill,stroke='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="3"`:''}/>`;

// Inference efficiency: the six matched decode trial pairs (reference → tuned), same model and Mac.
{
 const native=read('inference-efficiency/v1/native-evidence.json');
 const pairs=native.comparisons[0].pairs.map(p=>p.slice(0,2));
 const c=framed({kicker:'RICERCA · INFERENZA',lines:['Più veloce','con lo stesso modello'],caption:`Decode di ${native.fixture.model} su ${native.fixture.hardware} · ${pairs.length} coppie di prove appaiate`});
 const x0=PAD,x1=W-PAD,max=25,X=v=>x0+(x1-x0)*v/max,top=322,step=34;
 for(const t of [0,5,10,15,20,25]){c.shape(`<line x1="${X(t)}" y1="${top-24}" x2="${X(t)}" y2="${top+step*5+24}" stroke="${C.grid}" stroke-width="2"/>`);c.text(X(t),top+step*5+50,t===25?'25 token/s':String(t),{size:20,anchor:t===0?'start':t===25?'end':'middle'})}
 pairs.forEach(([a,b],i)=>{const y=top+i*step;c.shape(`<line x1="${X(a)}" y1="${y}" x2="${X(b)}" y2="${y}" stroke="${C.muted}" stroke-opacity=".45" stroke-width="5"/>`+dot(X(a),y,10,C.blue)+dot(X(b),y,10,C.teal))});
 c.shape(dot(W-PAD-312,96,9,C.blue)+dot(W-PAD-146,96,9,C.teal));
 c.text(W-PAD-296,96,'Riferimento',{size:20});c.text(W-PAD-130,96,'Ottimizzato',{size:20});
 await save('inference-efficiency',c);
}

const overview=read('model-capability/v1/overview.json');

// Model capability: quality vs median latency for the selected matched local cohort.
{
 const lead=selectModelLead(overview);
 const rows=lead.rows.map(r=>({label:r.label,q:r.overall_quality_score,s:r.latency_p50_ms/1000}));
 const c=framed({kicker:'RICERCA · MODELLI LOCALI',lines:['Qualità e velocità','raccontano storie diverse'],caption:`${rows.length} modelli locali comparabili · stessi ${lead.cases} casi · ${lead.hardware} · scala qualità 60-90`});
 const x0=PAD+56,x1=W-PAD,y0=540,y1=318,maxS=Math.ceil(lead.maxLatency/1000),qMin=60,qMax=90;
 const X=s=>x0+(x1-x0)*s/maxS,Y=q=>y0-(y0-y1)*(q-qMin)/(qMax-qMin);
 for(const q of [60,70,80,90]){c.shape(`<line x1="${x0}" y1="${Y(q)}" x2="${x1}" y2="${Y(q)}" stroke="${C.grid}" stroke-width="2"/>`);c.text(x0-16,Y(q),String(q),{size:20,anchor:'end'})}
 for(let s=0;s<=maxS;s+=2)c.text(X(s),y0+30,s===maxS?s+' s':String(s),{size:20,anchor:s===maxS?'end':'middle'});
 c.text(x0-16,y1-34,'Qualità',{size:20,font:'strong'});
 c.text(x1,y1-34,'Latenza mediana',{size:20,font:'strong',anchor:'end'});
 const best=Math.max(...rows.map(r=>r.q));
 for(const r of rows){const x=X(r.s),y=Y(r.q),right=x<x1-320;c.shape(dot(x,y,13,r.q===best?C.teal:C.blue,C.ink));
  c.text(right?x+24:x-24,y,`${r.label} · ${num(r.q)}`,{size:21,font:'strong',fill:C.ink,anchor:right?'start':'end'})}
 await save('model-capability',c);
}

// Decision benchmarks: intent classification accuracy for matched configurations.
{
 const lead=selectDecisionLead(overview);
 const rows=lead.rows.map(r=>({label:r.label.replace(' · ',' con '),v:r.primary_value}));
 const c=framed({kicker:'RICERCA · DECISIONI',lines:['Non serve sempre','il modello più grande'],caption:`Accuratezza nella classificazione degli intenti · ${lead.cases} casi comparabili`});
 const best=Math.max(...rows.map(r=>r.v)),x0=PAD,x1=W-PAD;
 rows.forEach((r,i)=>{const y=318+i*86;
  c.text(x0,y,r.label,{size:24,font:'strong',fill:C.ink});c.text(x1,y,pct(r.v),{size:26,font:'display',fill:C.ink,anchor:'end'});
  c.shape(`<rect x="${x0}" y="${y+22}" width="${x1-x0}" height="20" rx="10" fill="${C.grid}"/><rect x="${x0}" y="${y+22}" width="${(x1-x0)*r.v}" height="20" rx="10" fill="${r.v===best?C.teal:C.blue}"/>`)});
 await save('decision-benchmarks',c);
}

// Privacy: run-level system leakage on the selected Ambiguous PII run (not a document disclosure rate).
{
 const {dataset,row}=selectPrivacyEvidence(read('privacy-anonymization/v1/portfolio-summary.json'));
 const c=framed({kicker:'RICERCA · PRIVACY',lines:['Locale non vuol dire','anonimo'],caption:`Benchmark ${dataset.title} · ${row.evaluated_cases} casi valutati · esecuzione selezionata`});
 c.text(PAD-6,428,pct(row.system_leakage_rate),{size:150,font:'display',fill:C.ink,spacing:-3});
 c.text(PAD,528,'esposizione residua del sistema',{size:28,font:'strong',fill:C.teal});
 // Abstract redaction marks: no example documents and no PII.
 for(const [x,y,w,leak] of [[700,330,360],[700,372,300],[700,414,380,[820,120]],[700,456,250],[700,498,340,[700,90]],[700,540,280]]){
  c.shape(`<rect x="${x}" y="${y}" width="${w}" height="20" rx="6" fill="${C.grid}"/>`+(leak?`<rect x="${leak[0]}" y="${y}" width="${leak[1]}" height="20" rx="6" fill="${C.orange}"/>`:''))}
 await save('privacy-anonymization',c);
}

// Image generation: one continuous leaf detail at matched scale, original 1K (left) and AI-enhanced 4K (right).
{
 const dir='public/evidence/image-generation/v1/';
 const [ox,oy,ow,oh]=[380,392,400,225],half=W/2;
 const left=await sharp(dir+'01-original.webp').extract({left:ox,top:oy,width:ow/2,height:oh}).resize(half,H,{kernel:'lanczos3'}).toBuffer();
 const right=await sharp(dir+'01-refined.webp').extract({left:(ox+ow/2)*4,top:oy*4,width:ow*2,height:oh*4}).resize(half,H,{kernel:'lanczos3'}).toBuffer();
 const c=cover();
 c.shape(`<rect x="${half-2}" y="0" width="4" height="${H}" fill="#ffffff"/>`);
 const pill=(x,s,w)=>{c.shape(`<rect x="${x}" y="${H-96}" width="${w}" height="52" rx="26" fill="${C.bg}" fill-opacity=".82"/>`);c.text(x+24,H-70,s,{size:22,font:'strong',fill:C.ink})};
 pill(32,'Originale 1K',176);pill(half+32,'AI locale 4K',176);
 const base=await sharp({create:{width:W,height:H,channels:3,background:C.bg}}).composite([{input:left,left:0,top:0},{input:right,left:half,top:0}]).png().toBuffer();
 await (await c.render({background:'data:image/png;base64,'+base.toString('base64')})).jpeg({quality:84,mozjpeg:true}).toFile(`${OUT}/image-generation.jpg`);
 console.log('wrote',`${OUT}/image-generation.jpg`);
}
await browser.close();
