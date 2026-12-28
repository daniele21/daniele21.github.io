import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const {suites:{core:{rows,counts}}}=JSON.parse(readFileSync('src/data/mcb-comparison.json','utf8'));
const dir='public/images/updates/size';
mkdirSync(dir,{recursive:true});
const it=n=>n.toFixed(1).replace('.',',');
const ink='#102244',blue='#2255cd',teal='#007368',muted='#465c77',mint='#72e7ce',orange='#ffc296';
const t=(x,y,s,size=26,color=ink,weight=500,anchor='start')=>
 `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${s}</text>`;
const box=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const line=(x,y,a,b,c,w)=>`<path d="M${x} ${y} L${a} ${b}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const svg=(w,h,body,bg='#f0f5ff')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${box(0,0,w,h,bg)}${body}</svg>`;
const save=(name,h,body)=>writeFileSync(dir+'/'+name+'.svg',svg(760,h,body)+'\n');
const models=['qwen3.5-9b-q4km-compare-off','qwen4-35b-a3b-native-static2-low'].map(k=>rows.find(r=>r.key===k).values);
const parts=[t(68,84,'QWEN   /   9B  →  35B',38,'#bdcff2',700),line(68,128,1132,128,'#405474',2)];
['intenti','calcoli'].forEach((key,i)=>{
 const n=counts[i],x=i?672:68,c=i?orange:mint;
 const results=models.map(v=>Math.round(v[i+1][0]*n/100));
 assert.deepEqual(results,i?[21,33]:[108,113]);
 parts.push(t(x,293,'+'+(results[1]-results[0]),124,c,700),t(x,360,i?'calcoli corretti':'intenti corretti',45,'white',700),t(x,487,results.join('  →  ')+' su '+n,40,c,700));
 save(key,435,[
 t(32,57,i?'Dodici problemi risolti in più':'Cinque messaggi in più',36,ink,700),
 t(32,103,i?'Matematica · 40 problemi':'Riconoscimento degli intenti · 154 casi',26,muted),
 t(32,172,'Qwen',24,muted),t(166,172,'Risposte corrette',24,muted),t(726,172,'Tempo mediano',24,muted,500,'end'),
 ...results.map((r,j)=>{
 const y=246+100*j,color=j?teal:blue;
 return t(32,y,j?'35B':'9B',32,ink,700)+box(166,y-23,250,24,'#d6e1f4',8)+box(166,y-23,250*r/n,24,color,8)+t(505,y,r,32,color,700,'end')+t(726,y,(models[j][i+1][1]/1000).toFixed(2).replace('.',',')+' s',31,ink,700,'end');
 })].join(''));
});
parts.push(t(68,616,'Risposte corrette  ·  Core v3  ·  Mac mini M6',36,'#bdcff2'));
await sharp(Buffer.from(svg(1200,675,parts.join(''),'#0d1d39'))).png({palette:true,colours:128}).toFile('public/images/updates/covers/modello-ai-piu-grande.png');
