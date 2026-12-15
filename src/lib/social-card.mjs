import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
import {xml} from './insights-model.mjs';
export const WIDTH=1200,HEIGHT=630;
export function wrap(text,max=24,limit=4){
 const words=String(text).trim().replace(/\s+/g,' ').split(' ').flatMap(w=>Array.from(w).length>max?Array.from(w.match(new RegExp('.{1,'+max+'}','gu'))||[w]):[w]);
 const lines=[];let current='';
 for(const word of words){if(current&&Array.from(current+' '+word).length>max){lines.push(current);current=word}else current+=(current?' ':'')+word}
 if(current)lines.push(current);
 if(lines.length>limit){lines.length=limit;lines[limit-1]=Array.from(lines[limit-1]).slice(0,max-1).join('')+'…'}
 return lines;
}
export async function makeSocialCard(d){
 if(d.socialImage){
  const buf=await readFile('public'+d.socialImage);const m=await sharp(buf).metadata();
  if(m.format!=='png'||m.width!==WIDTH||m.height!==HEIGHT)throw Error('Social card override must be a 1200×630 PNG');
  return buf;
 }
 const visual=!!d.cover;
 const title=wrap(d.title,visual?20:30,4);
 const size=title.length>=4?46:title.length===3?52:60;
 const top=title.length>=4?194:208;
 const lineHeight=size*1.12;
 const subtitle=wrap(d.description,visual?40:65,2);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="bg"><stop stop-color="#081333"/><stop offset="1" stop-color="#142d56"/></linearGradient></defs><rect width="1200" height="630" fill="url(#bg)"/><path d="M56 108H1144M56 545H1144" stroke="#7195c4" stroke-opacity=".35"/><rect x="56" y="52" width="5" height="32" fill="#6f9cff"/><g font-family="Plus Jakarta Sans, DejaVu Sans, sans-serif"><text x="76" y="76" fill="#e9effb" font-size="24" font-weight="bold">DANIELE MOLTISANTI</text><text x="1144" y="76" text-anchor="end" fill="#9bbdff" font-size="22">INSIGHTS</text><text x="56" y="157" fill="#9bbdff" font-size="22" font-weight="bold">'+xml(d.category.toUpperCase())+'</text>'+title.map((s,i)=>'<text x="56" y="'+(top+i*lineHeight)+'" font-size="'+size+'" font-weight="bold" fill="#ffffff">'+xml(s)+'</text>').join('')+subtitle.map((s,i)=>'<text x="56" y="'+(top+(title.length-1)*lineHeight+55+i*36)+'" font-size="26" fill="#c6d6ee">'+xml(s)+'</text>').join('')+'<text x="56" y="589" font-size="21" fill="#b5c9e8">Research · Engineering · Strategy</text><text x="1144" y="589" text-anchor="end" font-size="21" fill="#b5c9e8">daniele21.github.io</text></g></svg>';
 const image=sharp(Buffer.from(svg));
 if(!visual)return image.png().toBuffer();
 const cover=await sharp('public'+d.cover).resize(420,340,{fit:'contain',background:'#142d56'}).png().toBuffer();
 return image.composite([{input:cover,left:724,top:167}]).png().toBuffer();
}
